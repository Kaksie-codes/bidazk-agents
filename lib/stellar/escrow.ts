import "server-only";
import { Keypair, contract, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE, RPC_URL, stellarEnv, unitsToKobo } from "./config";

// Talks to the Bidazk escrow contract (contract/ in this repo). Every rule:
// who may act, in which state, before or after which deadline, is enforced by
// the contract. Nothing here decides; it builds, signs, sends and translates.

/** Mirrors `enum Error` in the contract, as sentences people can act on. */
const RULES: Record<number, string> = {
  1: "The amount must be more than zero.",
  2: "Buyer and shop can't be the same wallet.",
  3: "The referee can't be a buyer or a shop.",
  4: "The delivery window must be between 1 minute and 30 days.",
  5: "The inspection window must be between 1 minute and 14 days.",
  6: "That escrow deal doesn't exist.",
  7: "That step isn't allowed at this stage of the order.",
  8: "The delivery deadline has passed, so delivery can't be marked any more.",
  9: "The delivery deadline hasn't passed yet. The shop may still deliver.",
  10: "The time to report a problem is over.",
  11: "The buyer still has time to check the item.",
  12: "The buyer's share must be between zero and the order total.",
};

export class EscrowRuleError extends Error {
  constructor(public code: number) {
    super(RULES[code] ?? "The escrow contract refused that step.");
  }
}

export type DealStatus = "funded" | "delivered" | "disputed" | "released" | "refunded" | "cancelled" | "resolved";

export type Deal = {
  status: DealStatus;
  amountKobo: number;
  deliveryDeadline: Date;
  deliveredAt: Date | null;
  inspectionEnds: Date | null;
  buyerRefundKobo: number;
};

type RawDeal = {
  amount: bigint;
  status: { tag: string };
  delivery_deadline: bigint;
  inspection_period: bigint;
  delivered_at: bigint;
  buyer_refund: bigint;
};

type Result<T> = { isErr(): boolean; unwrap(): T; unwrapErr(): { message: string } };
type Tx<T> = contract.AssembledTransaction<T>;

/** The contract's methods, generated at runtime from its on-chain spec. */
type EscrowMethods = {
  create(a: {
    buyer: string;
    seller: string;
    item: number;
    amount: bigint;
    delivery_window: bigint;
    inspection_period: bigint;
  }): Promise<Tx<Result<bigint>>>;
  mark_delivered(a: { deal_id: bigint }): Promise<Tx<Result<void>>>;
  confirm(a: { deal_id: bigint }): Promise<Tx<Result<void>>>;
  dispute(a: { deal_id: bigint }): Promise<Tx<Result<void>>>;
  cancel(a: { deal_id: bigint }): Promise<Tx<Result<void>>>;
  claim_release(a: { deal_id: bigint }): Promise<Tx<Result<void>>>;
  claim_refund(a: { deal_id: bigint }): Promise<Tx<Result<void>>>;
  resolve(a: { deal_id: bigint; buyer_share: bigint }): Promise<Tx<Result<void>>>;
  get_deal(a: { deal_id: bigint }): Promise<Tx<Result<RawDeal>>>;
};
type EscrowClient = contract.Client & EscrowMethods;

export type DealAction = "mark_delivered" | "confirm" | "dispute" | "cancel" | "claim_release" | "claim_refund";

let specPromise: Promise<contract.Spec> | null = null;
function spec(): Promise<contract.Spec> {
  specPromise ??= contract.Client.from({
    contractId: stellarEnv().escrowContractId,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
  }).then((c) => c.spec);
  specPromise.catch(() => (specPromise = null));
  return specPromise;
}

/** A client acting as `signer`: the signer is the transaction source, so its
 *  signature also satisfies the contract's require_auth for that address. */
async function client(signer?: Keypair): Promise<EscrowClient> {
  return new contract.Client(await spec(), {
    contractId: stellarEnv().escrowContractId,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
    ...(signer && { publicKey: signer.publicKey(), ...contract.basicNodeSigner(signer, NETWORK_PASSPHRASE) }),
  }) as EscrowClient;
}

/** A broken rule shows up during simulation, before anything is signed, as
 *  "Error(Contract, #<code>)". Turn it into the rule's sentence. */
function ruleFrom(text: string | undefined): EscrowRuleError | null {
  const code = Number(/Error\(Contract, #(\d+)\)/.exec(text ?? "")?.[1] ?? 0);
  return code ? new EscrowRuleError(code) : null;
}

function checkSimulation(tx: Tx<unknown>) {
  const sim = tx.simulation;
  if (sim && rpc.Api.isSimulationError(sim)) {
    throw ruleFrom(sim.error) ?? new Error(`Stellar simulation failed: ${sim.error}`);
  }
}

function unwrap<T>(result: Result<T>): T {
  if (result.isErr()) throw ruleFrom(result.unwrapErr().message) ?? new Error(result.unwrapErr().message);
  return result.unwrap();
}

/** Sends a signed transaction and waits for it. Returns its hash and result. */
async function sendSigned<T>(tx: Tx<Result<T>>): Promise<{ hash: string; value: T }> {
  const hash = Buffer.from(tx.signed!.hash()).toString("hex");
  let sent: contract.SentTransaction<Result<T>>;
  try {
    sent = await tx.send();
  } catch (err) {
    // The ledger can move between simulation and submission (a deadline passes).
    throw ruleFrom(String(err)) ?? err;
  }
  return { hash, value: unwrap(sent.result) };
}

// ---------------------------------------------------------------- create

export type PreparedCreate = { hash: string; send: () => Promise<{ hash: string; dealId: bigint }> };

/**
 * Simulates and signs the buyer's payment into escrow WITHOUT sending it, so
 * the caller can save the hash first. If the process dies after sending, the
 * saved hash tells the next attempt whether the money already moved.
 */
export async function prepareCreate(buyer: Keypair, args: {
  seller: string;
  item: number;
  amountUnits: bigint;
  deliverySecs: number;
  inspectionSecs: number;
}): Promise<PreparedCreate> {
  const c = await client(buyer);
  const tx = await c.create({
    buyer: buyer.publicKey(),
    seller: args.seller,
    item: args.item,
    amount: args.amountUnits,
    delivery_window: BigInt(args.deliverySecs),
    inspection_period: BigInt(args.inspectionSecs),
  });
  checkSimulation(tx);
  await tx.sign();
  const hash = Buffer.from(tx.signed!.hash()).toString("hex");
  return {
    hash,
    send: async () => {
      const { value } = await sendSigned(tx);
      return { hash, dealId: BigInt(value) };
    },
  };
}

/** What became of a create transaction sent earlier: the deal id if it
 *  landed, "failed" if it can never land, "pending" if we can't tell yet. */
export async function createOutcome(hash: string): Promise<{ dealId: bigint } | "failed" | "pending"> {
  const res = await new rpc.Server(RPC_URL).getTransaction(hash);
  if (res.status === rpc.Api.GetTransactionStatus.SUCCESS) {
    const ret = res.returnValue as xdr.ScVal | undefined;
    // Result<u64, Error> comes back as the u64 itself on success.
    return { dealId: BigInt(scValToNative(ret!)) };
  }
  if (res.status === rpc.Api.GetTransactionStatus.FAILED) return "failed";
  return "pending";
}

// ---------------------------------------------------------------- actions

/** A party moves the deal on. Returns the transaction hash. */
export async function act(signer: Keypair, action: DealAction, dealId: bigint): Promise<string> {
  const c = await client(signer);
  const tx = await c[action]({ deal_id: dealId });
  checkSimulation(tx);
  await tx.sign();
  return (await sendSigned(tx)).hash;
}

/** The referee splits a disputed deal: `buyerShareKobo` back to the buyer,
 *  the rest to the shop. The contract allows no other destination. */
export async function resolve(dealId: bigint, buyerShareUnits: bigint): Promise<string> {
  const arbiter = Keypair.fromSecret(stellarEnv().arbiterSecret);
  const c = await client(arbiter);
  const tx = await c.resolve({ deal_id: dealId, buyer_share: buyerShareUnits });
  checkSimulation(tx);
  await tx.sign();
  return (await sendSigned(tx)).hash;
}

/** Reads one deal from the chain (a simulation: free, nothing signed). */
export async function getDeal(dealId: bigint): Promise<Deal> {
  const c = await client();
  const tx = await c.get_deal({ deal_id: dealId });
  checkSimulation(tx);
  const raw = unwrap(tx.result);
  const deliveredAt = Number(raw.delivered_at);
  return {
    status: raw.status.tag.toLowerCase() as DealStatus,
    amountKobo: unitsToKobo(BigInt(raw.amount)),
    deliveryDeadline: new Date(Number(raw.delivery_deadline) * 1000),
    deliveredAt: deliveredAt ? new Date(deliveredAt * 1000) : null,
    inspectionEnds: deliveredAt ? new Date((deliveredAt + Number(raw.inspection_period)) * 1000) : null,
    buyerRefundKobo: unitsToKobo(BigInt(raw.buyer_refund)),
  };
}

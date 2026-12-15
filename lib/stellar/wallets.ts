import "server-only";
import { Asset, BASE_FEE, Horizon, Keypair, Operation, TransactionBuilder, type Transaction } from "@stellar/stellar-sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  FRIENDBOT_URL,
  HORIZON_URL,
  MAX_TOP_UP_KOBO,
  TREASURY_REFILL_BELOW_XLM,
  WALLET_MIN_XLM,
  WALLET_STARTING_XLM,
  NAIRA_ASSET_CODE,
  NETWORK_PASSPHRASE,
  amountToKobo,
  koboToAmount,
  stellarEnv,
} from "./config";
import { open, seal } from "./secret-box";

// Demo wallets. Each buyer account and each shop gets a Stellar account the
// server holds the key for, so nobody needs a wallet app or any crypto.
// Bidazk's treasury creates the account and pays its reserve and fees.
//
// Production replaces this file with passkey wallets on the user's device:
// the escrow contract and everything that calls it stay the same.

export type WalletOwner = { accountId: string } | { shopId: string };

const horizon = () => new Horizon.Server(HORIZON_URL);
export const nairaAsset = () => new Asset(NAIRA_ASSET_CODE, stellarEnv().nairaIssuer);

type WalletRow = { public_key: string; secret_enc: string; funded_at: string | null };

function ownerColumn(owner: WalletOwner): ["account_id" | "shop_id", string] {
  return "accountId" in owner ? ["account_id", owner.accountId] : ["shop_id", owner.shopId];
}

/** The owner's wallet, created and activated on-chain on first use. */
export async function walletFor(owner: WalletOwner): Promise<Keypair> {
  const env = stellarEnv();
  const db = createAdminClient();
  const [col, id] = ownerColumn(owner);

  const find = async () => {
    const { data, error } = await db.from("wallets").select("public_key, secret_enc, funded_at").eq(col, id).maybeSingle<WalletRow>();
    if (error) throw new Error(`load wallet: ${error.message}`);
    return data;
  };

  let row = await find();
  if (!row) {
    const kp = Keypair.random();
    const { error } = await db
      .from("wallets")
      .insert({ [col]: id, public_key: kp.publicKey(), secret_enc: seal(kp.secret(), env.walletKey) });
    // Two requests raced to create it: the other one won, use theirs.
    if (error && error.code !== "23505") throw new Error(`save wallet: ${error.message}`);
    row = await find();
    if (!row) throw new Error("wallet vanished after insert");
  }

  const kp = Keypair.fromSecret(open(row.secret_enc, env.walletKey));
  if (!row.funded_at) {
    await activate(kp);
    await db.from("wallets").update({ funded_at: new Date().toISOString() }).eq("public_key", kp.publicKey());
  }
  return kp;
}

/** The public address only, without activating anything. Null if none yet. */
export async function walletAddress(owner: WalletOwner): Promise<string | null> {
  const [col, id] = ownerColumn(owner);
  const { data } = await createAdminClient().from("wallets").select("public_key").eq(col, id).maybeSingle();
  return data?.public_key ?? null;
}

/** Creates the account from the treasury and adds the test-naira trustline,
 *  in one transaction. Safe to call again if a previous attempt half-failed. */
export async function activate(kp: Keypair) {
  const treasury = Keypair.fromSecret(stellarEnv().treasurySecret);
  const existing = await horizon().loadAccount(kp.publicKey()).catch(() => null);

  if (existing) {
    const trusted = existing.balances.some(
      (b) => "asset_code" in b && b.asset_code === NAIRA_ASSET_CODE && b.asset_issuer === nairaAsset().getIssuer(),
    );
    if (!trusted) {
      await submit(kp.publicKey(), (tx) => tx.addOperation(Operation.changeTrust({ asset: nairaAsset() })), [kp]);
    }
    return;
  }

  await refillTreasury(treasury);
  await submit(
    treasury.publicKey(),
    (tx) =>
      tx
        .addOperation(Operation.createAccount({ destination: kp.publicKey(), startingBalance: WALLET_STARTING_XLM }))
        .addOperation(Operation.changeTrust({ asset: nairaAsset(), source: kp.publicKey() })),
    [treasury, kp],
  );
}

/**
 * Testnet only. The faucet creates new accounts but won't top up an existing
 * one, so when the treasury runs low we make a throwaway account, have the
 * faucet fund it, and merge it into the treasury (+10,000 XLM each time).
 */
async function refillTreasury(treasury: Keypair) {
  const account = await horizon().loadAccount(treasury.publicKey());
  const xlm = Number(account.balances.find((b) => b.asset_type === "native")?.balance ?? 0);
  if (xlm >= TREASURY_REFILL_BELOW_XLM) return;
  const temp = Keypair.random();
  const res = await fetch(`${FRIENDBOT_URL}?addr=${temp.publicKey()}`);
  if (!res.ok) return; // not fatal: the treasury may still have enough for this wallet
  await submit(temp.publicKey(), (tx) => tx.addOperation(Operation.accountMerge({ destination: treasury.publicKey() })), [temp]);
}

/** Tops the wallet up with XLM from the treasury if it's below the fee
 *  headroom a payment needs. Users never see or hold XLM themselves. */
export async function ensureGas(kp: Keypair) {
  const account = await horizon().loadAccount(kp.publicKey());
  const xlm = Number(account.balances.find((b) => b.asset_type === "native")?.balance ?? 0);
  if (xlm >= WALLET_MIN_XLM) return;
  const treasury = Keypair.fromSecret(stellarEnv().treasurySecret);
  await refillTreasury(treasury);
  await submit(
    treasury.publicKey(),
    (tx) => tx.addOperation(Operation.payment({ destination: kp.publicKey(), asset: Asset.native(), amount: WALLET_STARTING_XLM })),
    [treasury],
  );
}

/** Test-naira balance in kobo; 0 if the account doesn't exist yet. */
export async function nairaBalanceKobo(publicKey: string): Promise<number> {
  const account = await horizon().loadAccount(publicKey).catch(() => null);
  const line = account?.balances.find(
    (b) => "asset_code" in b && b.asset_code === NAIRA_ASSET_CODE && b.asset_issuer === nairaAsset().getIssuer(),
  );
  return line ? amountToKobo(line.balance) : 0;
}

/**
 * The demo bank: a "transfer" from the buyer's bank issues the same amount of
 * test naira to their wallet. A real on-ramp (a naira anchor) does this after
 * the bank transfer clears; here the transfer is simulated.
 */
export async function demoBankTransfer(to: string, kobo: number): Promise<string> {
  if (!Number.isInteger(kobo) || kobo <= 0 || kobo > MAX_TOP_UP_KOBO) throw new Error("That amount can't be sent.");
  const issuer = Keypair.fromSecret(stellarEnv().issuerSecret);
  return submit(
    issuer.publicKey(),
    (tx) => tx.addOperation(Operation.payment({ destination: to, asset: nairaAsset(), amount: koboToAmount(kobo) })),
    [issuer],
  );
}

/**
 * Builds, signs and submits a classic transaction. Retries when another
 * request used the same source account's sequence number at the same moment
 * (tx_bad_seq), which happens when two buyers sign up together.
 */
async function submit(source: string, add: (tx: TransactionBuilder) => TransactionBuilder, signers: Keypair[]): Promise<string> {
  const server = horizon();
  for (let attempt = 1; ; attempt++) {
    const account = await server.loadAccount(source);
    const tx: Transaction = add(new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE }))
      .setTimeout(60)
      .build();
    signers.forEach((s) => tx.sign(s));
    try {
      const res = await server.submitTransaction(tx);
      return res.hash;
    } catch (err) {
      const codes = (err as { response?: { data?: { extras?: { result_codes?: { transaction?: string; operations?: string[] } } } } })
        .response?.data?.extras?.result_codes;
      if (codes?.transaction === "tx_bad_seq" && attempt < 4) continue;
      throw new Error(`Stellar rejected the transaction: ${codes ? JSON.stringify(codes) : (err as Error).message}`);
    }
  }
}

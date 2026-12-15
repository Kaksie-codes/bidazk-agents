// One-off testnet setup for the escrow: pnpm stellar:setup
//
// 1. Creates three Bidazk accounts with the testnet faucet: the treasury
//    (creates user wallets and pays their reserve), the test-naira issuer
//    (the demo bank) and the referee (the contract's arbiter).
// 2. Issues tNGN, Bidazk's test naira, and deploys its Stellar Asset Contract.
// 3. Uploads contract/bidazk_escrow.wasm and deploys it with the referee and
//    tNGN fixed in its constructor.
// 4. Writes the ids and keys into .env.local (between marker lines). Secrets
//    are never printed. Add the same lines to Vercel's environment variables.
//
// Refuses to run twice unless you pass --force (a new deploy starts with no
// deals, and old wallets won't trust the new token).
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  Address,
  Asset,
  BASE_FEE,
  Keypair,
  Operation,
  TransactionBuilder,
  rpc,
  scValToNative,
  type xdr,
} from "@stellar/stellar-sdk";
import { EXPLORER_URL, FRIENDBOT_URL, NAIRA_ASSET_CODE, NETWORK_PASSPHRASE, RPC_URL } from "@/lib/stellar/config";

const ENV_FILE = join(process.cwd(), ".env.local");
const WASM = join(process.cwd(), "contract/bidazk_escrow.wasm");
const START = "# --- Stellar escrow (written by pnpm stellar:setup; testnet only) ---";
const END = "# --- end Stellar escrow ---";

const server = new rpc.Server(RPC_URL);

async function friendbot(kp: Keypair, name: string) {
  const res = await fetch(`${FRIENDBOT_URL}?addr=${kp.publicKey()}`);
  if (!res.ok) throw new Error(`faucet refused ${name}: ${res.status} ${await res.text()}`);
  console.log(`  funded ${name.padEnd(9)} ${kp.publicKey()}`);
}

/** Simulates, signs, sends and waits for one Soroban operation. */
async function invoke(source: Keypair, op: xdr.Operation): Promise<xdr.ScVal | undefined> {
  const account = await server.getAccount(source.publicKey());
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(op)
    .setTimeout(120)
    .build();
  const prepared = await server.prepareTransaction(tx);
  prepared.sign(source);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") throw new Error(`send failed: ${JSON.stringify(sent.errorResult)}`);
  for (let i = 0; i < 60; i++) {
    const res = await server.getTransaction(sent.hash);
    if (res.status === rpc.Api.GetTransactionStatus.SUCCESS) return res.returnValue;
    if (res.status === rpc.Api.GetTransactionStatus.FAILED) throw new Error(`transaction ${sent.hash} failed`);
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error(`transaction ${sent.hash} not confirmed after 2 minutes`);
}

async function main() {
  const env = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "";
  if (env.includes(START) && !process.argv.includes("--force")) {
    console.log("Already set up (see .env.local). Pass --force to deploy a fresh contract and token.");
    return;
  }

  console.log("Creating Bidazk testnet accounts…");
  const treasury = Keypair.random();
  const issuer = Keypair.random();
  const arbiter = Keypair.random();
  await friendbot(treasury, "treasury");
  await friendbot(issuer, "issuer");
  await friendbot(arbiter, "referee");

  console.log(`Issuing ${NAIRA_ASSET_CODE} and deploying its token contract…`);
  const asset = new Asset(NAIRA_ASSET_CODE, issuer.publicKey());
  await invoke(issuer, Operation.createStellarAssetContract({ asset }));
  const nairaContractId = asset.contractId(NETWORK_PASSPHRASE);
  console.log(`  ${NAIRA_ASSET_CODE} contract ${nairaContractId}`);

  console.log("Uploading the escrow contract…");
  const wasm = readFileSync(WASM);
  await invoke(treasury, Operation.uploadContractWasm({ wasm }));
  const wasmHash = createHash("sha256").update(wasm).digest();

  console.log("Deploying it with the referee and tNGN fixed…");
  const ret = await invoke(
    treasury,
    Operation.createCustomContract({
      address: new Address(treasury.publicKey()),
      wasmHash,
      salt: randomBytes(32),
      constructorArgs: [new Address(arbiter.publicKey()).toScVal(), new Address(nairaContractId).toScVal()],
    }),
  );
  const escrowContractId = scValToNative(ret!) as string;
  console.log(`  escrow contract ${escrowContractId}`);

  const block = [
    START,
    `ESCROW_CONTRACT_ID=${escrowContractId}`,
    `NAIRA_CONTRACT_ID=${nairaContractId}`,
    `NAIRA_ISSUER_PUBLIC=${issuer.publicKey()}`,
    `NAIRA_ISSUER_SECRET=${issuer.secret()}`,
    `STELLAR_TREASURY_SECRET=${treasury.secret()}`,
    `ESCROW_ARBITER_SECRET=${arbiter.secret()}`,
    `WALLET_ENCRYPTION_KEY=${randomBytes(32).toString("base64")}`,
    END,
  ].join("\n");
  const without = env.includes(START) ? env.slice(0, env.indexOf(START)) + env.slice(env.indexOf(END) + END.length) : env;
  writeFileSync(ENV_FILE, `${without.trimEnd()}\n\n${block}\n`);

  console.log(`\nDone. Ids and keys saved to .env.local (not printed).`);
  console.log(`Contract: ${EXPLORER_URL}/contract/${escrowContractId}`);
  console.log("Restart the dev server so it picks them up. For Vercel, copy the same lines into its env settings.");
  if (process.argv.includes("--force")) console.log("New token: run pnpm seed so every wallet is recreated for it.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});

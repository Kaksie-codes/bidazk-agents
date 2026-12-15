// Stellar testnet setup for the escrow. Everything here is TESTNET: the coins
// have no value and the network is reset now and then (then run
// `pnpm stellar:setup` again).
//
// Ids and secrets come from .env.local, written by `pnpm stellar:setup`.

export const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";
export const RPC_URL = "https://soroban-testnet.stellar.org";
export const HORIZON_URL = "https://horizon-testnet.stellar.org";
export const FRIENDBOT_URL = "https://friendbot.stellar.org";
export const EXPLORER_URL = "https://stellar.expert/explorer/testnet";

/** Test naira: a Stellar asset issued by Bidazk on testnet, 1 tNGN = ₦1.
 *  Production points the same contract at a real naira stablecoin (e.g. NGNC). */
export const NAIRA_ASSET_CODE = "tNGN";

/** Stellar amounts have 7 decimals: 1 tNGN = 10^7 units, so 1 kobo = 10^5. */
export const UNITS_PER_KOBO = BigInt(100_000);

/** XLM each new wallet gets from the treasury. Paying into escrow writes
 *  contract storage kept for 60 days, and the network wants up to ~13 XLM of
 *  fee headroom for that, so 30 covers the reserve and a few deals. */
export const WALLET_STARTING_XLM = "30";

/** Before paying into escrow a wallet is topped up to this much XLM, so the
 *  fee headroom is always there however many deals it has made. */
export const WALLET_MIN_XLM = 20;

/** Below this the treasury refills itself from the testnet faucet. */
export const TREASURY_REFILL_BELOW_XLM = 1_000;

/** Demo windows, short so judges can watch time settle a deal. The contract
 *  allows 60 s to 30 days (delivery) and 60 s to 14 days (inspection). */
export const DELIVERY_WINDOW_SECS = Number(process.env.ESCROW_DELIVERY_SECS ?? 15 * 60);
export const INSPECTION_WINDOW_SECS = Number(process.env.ESCROW_INSPECTION_SECS ?? 3 * 60);

/** Ledger time trails the wall clock by a few seconds; time-gated buttons
 *  unlock this much after the deadline so the contract never refuses them. */
export const LEDGER_SLACK_SECS = 8;

/** Most one demo bank transfer may add, so the faucet can't be drained. */
export const MAX_TOP_UP_KOBO = 10_000_000 * 100;

export function stellarEnv() {
  const need = (name: string) => {
    const v = process.env[name];
    if (!v) throw new Error(`${name} is not set. Run pnpm stellar:setup.`);
    return v;
  };
  return {
    escrowContractId: need("ESCROW_CONTRACT_ID"),
    nairaContractId: need("NAIRA_CONTRACT_ID"),
    nairaIssuer: need("NAIRA_ISSUER_PUBLIC"),
    issuerSecret: need("NAIRA_ISSUER_SECRET"),
    treasurySecret: need("STELLAR_TREASURY_SECRET"),
    arbiterSecret: need("ESCROW_ARBITER_SECRET"),
    walletKey: need("WALLET_ENCRYPTION_KEY"),
  };
}

export function isEscrowConfigured(): boolean {
  return Boolean(process.env.ESCROW_CONTRACT_ID && process.env.WALLET_ENCRYPTION_KEY);
}

export const explorer = {
  tx: (hash: string) => `${EXPLORER_URL}/tx/${hash}`,
  account: (id: string) => `${EXPLORER_URL}/account/${id}`,
  contract: (id: string) => `${EXPLORER_URL}/contract/${id}`,
};

export const koboToUnits = (kobo: number) => BigInt(kobo) * UNITS_PER_KOBO;
export const unitsToKobo = (units: bigint) => Number(units / UNITS_PER_KOBO);

/** "420000.0000000" (Horizon's format) → kobo. */
export function amountToKobo(amount: string): number {
  const [whole, frac = ""] = amount.split(".");
  return Number(whole) * 100 + Number((frac + "00").slice(0, 2));
}

/** kobo → "420000.00", the string Horizon payments take. */
export function koboToAmount(kobo: number): string {
  return `${Math.floor(kobo / 100)}.${String(kobo % 100).padStart(2, "0")}`;
}

// End-to-end check of the escrow on testnet, no database: pnpm escrow:smoke
// Two fresh wallets, a demo bank top-up, pay into escrow, a rule the contract
// must refuse, mark delivered, confirm. About 45 seconds.
import { Keypair } from "@stellar/stellar-sdk";
import { activate, demoBankTransfer, nairaBalanceKobo } from "@/lib/stellar/wallets";
import { act, getDeal, prepareCreate, EscrowRuleError } from "@/lib/stellar/escrow";
import { koboToUnits, explorer } from "@/lib/stellar/config";

async function main() {
  const t = Date.now();
  const lap = (m: string) => console.log(`${((Date.now() - t) / 1000).toFixed(1)}s ${m}`);
  const buyer = Keypair.random();
  const shop = Keypair.random();
  await activate(buyer);
  await activate(shop);
  lap("wallets created");
  await demoBankTransfer(buyer.publicKey(), 42_000_000);
  lap(`bank top-up; buyer has N${(await nairaBalanceKobo(buyer.publicKey())) / 100}`);
  const p = await prepareCreate(buyer, {
    seller: shop.publicKey(),
    item: 1,
    amountUnits: koboToUnits(42_000_000),
    deliverySecs: 900,
    inspectionSecs: 180,
  });
  const { dealId } = await p.send();
  lap(`paid into escrow, deal ${dealId}, ${explorer.tx(p.hash)}`);
  console.log(" buyer now", (await nairaBalanceKobo(buyer.publicKey())) / 100, "deal", await getDeal(dealId));
  try {
    await act(buyer, "dispute", dealId);
  } catch (e) {
    console.log(" rule check:", e instanceof EscrowRuleError ? e.message : e);
  }
  await act(shop, "mark_delivered", dealId);
  lap("shop marked delivered");
  await act(buyer, "confirm", dealId);
  lap("buyer confirmed");
  console.log(" final", (await getDeal(dealId)).status, "shop has N", (await nairaBalanceKobo(shop.publicKey())) / 100);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentAccount, homeFor } from "@/lib/auth/dal";
import { DEMO_PASSWORD } from "@/lib/demo/seed-data";
import SiteHeader from "../site-header";
import SiteFooter from "../site-footer";
import SectionLabel from "../section-label";
import { LoginPanel, type DemoAccount } from "./login-panel";
import ui from "../app-ui.module.css";

export const metadata: Metadata = { title: "Log in to your shop · Bidazk" };

// Shop login, plus one link for the referee who settles disputes. Buyers
// don't need it: "Find a product" makes them a guest account.
export default async function LoginPage() {
  const current = await getCurrentAccount();
  if (current) redirect(homeFor(current.role));

  const { data, error } = await createAdminClient()
    .from("accounts")
    .select("username, role, display_name, shops(name, market, area, products(images, category, stock_qty, created_at))")
    .not("username", "like", "guest-%")
    .order("username")
    .returns<
      {
        username: string;
        role: "buyer" | "seller" | "referee";
        display_name: string;
        shops: {
          name: string;
          market: string;
          area: string;
          products: { images: string[]; category: string; stock_qty: number; created_at: string }[];
        } | null;
      }[]
    >();
  if (error) throw new Error(`Could not load demo accounts: ${error.message}`);

  const accounts: DemoAccount[] = data.map((a) => {
    // A shop's card shows its own goods: newest in-stock items first.
    const stock = [...(a.shops?.products ?? [])].sort(
      (x, y) => Number(y.stock_qty > 0) - Number(x.stock_qty > 0) || y.created_at.localeCompare(x.created_at),
    );
    // Its categories, most stocked first.
    const counts = new Map<string, number>();
    for (const p of stock) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    return {
      username: a.username,
      role: a.role,
      title: a.shops?.name ?? a.display_name,
      owner: a.shops ? a.display_name : a.role === "referee" ? "Settles disputes" : "Demo buyer",
      place: a.shops ? `${a.shops.market} · ${a.shops.area}` : null,
      photos: stock.flatMap((p) => p.images.slice(0, 1)).slice(0, 3),
      items: stock.filter((p) => p.stock_qty > 0).length,
      categories: [...counts.entries()].sort((x, y) => y[1] - x[1]).map(([c]) => c),
    };
  });

  return (
    <>
      <SiteHeader />
      <main className={ui.main}>
        <div className={`${ui.inner} ${ui.head} ${ui.headCenter}`}>
          <SectionLabel icon="shops">For shops</SectionLabel>
          <h1 className={ui.h1}>
            Log in to <em>your shop</em>
          </h1>
          <p className={ui.lede}>
            Pick one of the 12 sample shops in Watt and Marian markets. See the offers its sales agent made, change your
            prices and floor, and switch the agent on or off.
          </p>
        </div>
        <div className={`${ui.inner} ${ui.section}`}>
          <LoginPanel accounts={accounts} password={DEMO_PASSWORD} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

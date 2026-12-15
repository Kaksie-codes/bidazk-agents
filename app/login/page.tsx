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

// Shop login. Buyers don't need it ("Find a product" makes a guest), but the
// two fixed demo buyers are listed too, for recording a walkthrough.
export default async function LoginPage() {
  const current = await getCurrentAccount();
  if (current) redirect(homeFor(current.role));

  const { data, error } = await createAdminClient()
    .from("accounts")
    .select("username, role, display_name, shops(name, market, area)")
    .not("username", "like", "guest-%")
    .order("username")
    .returns<
      {
        username: string;
        role: "buyer" | "seller" | "referee";
        display_name: string;
        shops: { name: string; market: string; area: string } | null;
      }[]
    >();
  if (error) throw new Error(`Could not load demo accounts: ${error.message}`);

  const accounts: DemoAccount[] = data.map((a) => ({
    username: a.username,
    role: a.role,
    title: a.shops?.name ?? a.display_name,
    owner: a.shops ? a.display_name : a.role === "referee" ? "Settles disputes" : "Demo buyer",
    place: a.shops ? `${a.shops.market} · ${a.shops.area}` : null,
  }));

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

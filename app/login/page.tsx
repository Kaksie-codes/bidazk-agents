import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentAccount, homeFor } from "@/lib/auth/dal";
import { DEMO_PASSWORD } from "@/lib/demo/seed-data";
import { LoginPanel, type DemoAccount } from "./login-panel";
import styles from "./login.module.css";

export const metadata: Metadata = { title: "Log in · Bidazk Agents" };

export default async function LoginPage() {
  // Already logged in? Go straight to your area.
  const current = await getCurrentAccount();
  if (current) redirect(homeFor(current.role));

  const { data, error } = await createAdminClient()
    .from("accounts")
    .select("username, role, display_name, shops(name, market)")
    .order("role")
    .order("username")
    .returns<
      { username: string; role: "buyer" | "seller"; display_name: string; shops: { name: string; market: string } | null }[]
    >();
  if (error) throw new Error(`Could not load demo accounts: ${error.message}`);

  const accounts: DemoAccount[] = data.map((a) => ({
    username: a.username,
    role: a.role,
    title: a.shops?.name ?? a.display_name,
    subtitle: a.shops ? `${a.display_name} · ${a.shops.market}` : "Buyer",
  }));

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Bidazk Agents</h1>
        <p>Pick a demo account. No sign-up needed.</p>
        <p className={styles.password}>
          Password for every account: <code>{DEMO_PASSWORD}</code>
        </p>
      </header>
      <LoginPanel accounts={accounts} password={DEMO_PASSWORD} />
    </main>
  );
}

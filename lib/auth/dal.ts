import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { readSessionUsername } from "./session";

// Data access layer for "who is logged in". Every page and action that needs
// the user goes through here, so the auth check lives in one place.

export type Account =
  | { role: "buyer"; id: string; username: string; displayName: string }
  | {
      role: "seller";
      id: string;
      username: string;
      displayName: string;
      shop: { id: string; name: string; market: string };
    }
  | { role: "referee"; id: string; username: string; displayName: string };

type AccountRow = {
  id: string;
  username: string;
  role: "buyer" | "seller" | "referee";
  display_name: string;
  shops: { id: string; name: string; market: string } | null;
};

/** The logged-in account, or null. Cached for the length of one request. */
export const getCurrentAccount = cache(async (): Promise<Account | null> => {
  const username = await readSessionUsername();
  if (!username) return null;

  const { data, error } = await createAdminClient()
    .from("accounts")
    .select("id, username, role, display_name, shops(id, name, market)")
    .eq("username", username)
    .maybeSingle<AccountRow>();
  if (error) throw new Error(`Could not load account: ${error.message}`);
  if (!data) return null;

  // Return only the fields pages need, never the password hash.
  const base = { id: data.id, username: data.username, displayName: data.display_name };
  if (data.role === "seller" && data.shops) return { ...base, role: "seller", shop: data.shops };
  if (data.role === "referee") return { ...base, role: "referee" };
  return { ...base, role: "buyer" };
});

/** Where each role lands after logging in. */
export function homeFor(role: Account["role"]): string {
  return role === "buyer" ? "/buyer" : role === "seller" ? "/seller" : "/referee";
}

export async function requireBuyer() {
  const account = await getCurrentAccount();
  // Buyers don't need a login page: /buyer creates a guest when they ask.
  if (!account) redirect("/buyer");
  if (account.role !== "buyer") redirect(homeFor(account.role));
  return account;
}

export async function requireReferee() {
  const account = await getCurrentAccount();
  if (!account) redirect("/login");
  if (account.role !== "referee") redirect(homeFor(account.role));
  return account;
}

export async function requireSeller() {
  const account = await getCurrentAccount();
  if (!account) redirect("/login");
  if (account.role !== "seller") redirect(homeFor(account.role));
  return account;
}

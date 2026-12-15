import "server-only";
import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashPassword } from "./password";
import { createSession } from "./session";
import { getCurrentAccount, type Account } from "./dal";

// "Find a product" needs no login: the first time a visitor actually asks for
// something, they get their own guest buyer account and a session cookie.
// Created lazily (not on page view), so link prefetches and crawlers never
// create accounts. Each visitor's requests stay private to them.

const WINDOW_MS = 10 * 60_000;
const MAX_PER_IP = 20; // guests per IP per 10 minutes (per server instance)
const recent = new Map<string, number[]>();

export type GuestResult = { ok: true; buyer: Extract<Account, { role: "buyer" }> } | { ok: false; error: string };

/** The logged-in buyer, or a new guest buyer. Shops must log out first. */
export async function getOrCreateBuyer(): Promise<GuestResult> {
  const current = await getCurrentAccount();
  if (current?.role === "buyer") return { ok: true, buyer: current };
  if (current?.role === "seller") return { ok: false, error: "You're logged in as a shop. Log out to shop as a buyer." };
  if (current?.role === "referee") return { ok: false, error: "You're logged in as the referee. Log out to shop as a buyer." };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_PER_IP) return { ok: false, error: "Too many new visitors from your network. Try again in a few minutes." };
  hits.push(now);
  recent.set(ip, hits);

  const username = `guest-${randomBytes(5).toString("hex")}`;
  const { data, error } = await createAdminClient()
    .from("accounts")
    .insert({
      username,
      // Nobody knows this password: guests come back through their cookie only.
      password_hash: hashPassword(randomBytes(24).toString("base64url")),
      role: "buyer",
      display_name: "Guest",
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("guest create failed:", error);
    return { ok: false, error: "Couldn't start your session. Please try again." };
  }

  await createSession(username);
  return { ok: true, buyer: { role: "buyer", id: data.id, username, displayName: "Guest" } };
}

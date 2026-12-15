"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, deleteSession } from "@/lib/auth/session";
import { homeFor } from "@/lib/auth/dal";

export type LoginState = { error: string } | null;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { error: "Enter a username and password." };

  const { data: account, error } = await createAdminClient()
    .from("accounts")
    .select("username, role, password_hash")
    .eq("username", username)
    .maybeSingle<{ username: string; role: "buyer" | "seller" | "referee"; password_hash: string }>();
  if (error) return { error: "Could not reach the database. Try again." };

  // Same message for unknown user and wrong password, so the form doesn't
  // reveal which usernames exist.
  if (!account || !verifyPassword(password, account.password_hash)) {
    return { error: "Wrong username or password." };
  }

  await createSession(account.username);
  redirect(homeFor(account.role));
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}

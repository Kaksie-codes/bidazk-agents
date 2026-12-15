"use server";

import { revalidatePath } from "next/cache";
import { getCurrentAccount } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { resetDemo } from "@/lib/demo/reset";

// "Reset demo": wipes every request and offer and restores the 12 seed shops,
// so judges always start from clean data. Logged-in users only, and at most
// once every 30 s per server instance, so it can't be spammed.
const COOLDOWN_MS = 30_000;
let lastReset = 0;
let running = false;

export async function resetDemoData(): Promise<{ ok: boolean; message: string }> {
  if (!(await getCurrentAccount())) return { ok: false, message: "Log in first." };

  const now = Date.now();
  if (running || now - lastReset < COOLDOWN_MS) {
    return { ok: false, message: "The demo was just reset. Try again in a few seconds." };
  }
  running = true;
  try {
    await resetDemo(createAdminClient());
    lastReset = Date.now();
  } catch (err) {
    console.error("reset failed:", err);
    return { ok: false, message: "Reset failed. Try again." };
  } finally {
    running = false;
  }

  // Your login survives: sessions store the username, and accounts are recreated.
  revalidatePath("/", "layout");
  return { ok: true, message: "Demo reset." };
}

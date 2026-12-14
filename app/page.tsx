import { redirect } from "next/navigation";
import { getCurrentAccount, homeFor } from "@/lib/auth/dal";

// No landing page yet: send people to their area, or to the demo login.
export default async function Home() {
  const account = await getCurrentAccount();
  redirect(account ? homeFor(account.role) : "/login");
}

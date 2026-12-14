// Restores the demo data: pnpm seed
// Needs SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and GEMINI_API_KEY in .env.local.
import { createAdminClient } from "@/lib/supabase/admin";
import { resetDemo } from "@/lib/demo/reset";

resetDemo(createAdminClient())
  .then((n) => console.log(`Seeded ${n.shops} shops, ${n.products} products, ${n.accounts} demo accounts.`))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });

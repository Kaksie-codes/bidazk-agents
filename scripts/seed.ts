// Restores the demo data: pnpm seed
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local; GEMINI_API_KEY
// only if a seed product changed since lib/demo/seed-embeddings.json was built.
import { createAdminClient } from "@/lib/supabase/admin";
import { resetDemo } from "@/lib/demo/reset";

resetDemo(createAdminClient())
  .then((n) => {
    const fresh = n.embedded ? ` (${n.embedded} embedded fresh; run pnpm embeddings to save them)` : "";
    console.log(`Seeded ${n.shops} shops, ${n.products} products, ${n.accounts} demo accounts${fresh}.`);
  })
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });

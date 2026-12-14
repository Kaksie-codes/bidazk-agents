# bidazk-agents: build brief

Hackathon entry by Nsikak Akpan (solo). Public repo: github.com/Kaksie-codes/bidazk-agents.

## Mode for this sprint: Claude takes the wheel
Nsikak asked Claude to write the code for speed (the "take the wheel" exception to his usual coding-buddy mode, this hackathon only). He steers: product calls, pitch, testing. Explain key design choices briefly so he can defend them to judges. Never commit or push without his say-so in that message. No Claude/Anthropic attribution in commits or PRs (Claude is listed in the README under "AI tools used", which the rules require).

## Hackathons this repo serves
1. **Calabar Build Hackathon 2026.** Theme: *Solve local problems with AI.* Sprint Mon 14 Dec (kickoff 4 PM WAT) to Fri 18 Dec; finale Sat 19 Dec. **First submission Wed 16 Dec, top 10 advance** (date from the flyer; confirm in the Participant Guide). Needs a public repo, a **public** 3–5 min YouTube demo video, README listing the team and AI tools. Only sprint work is scored. ₦500k / ₦300k / ₦200k. Details: HACKATHON.md.
2. **Stellar Hacks: Full Orbit** (DoraHacks), submissions 14–29 Dec. Scoring: working product 30, innovation 25, market fit 25, code quality 20. Only work in the window counts. Needs testnet contract IDs or tx hashes and a "How to run" section.

## The product
**"Buyers ask in their own words. Every shop gets a free AI sales agent that bids for them. The money waits in escrow until delivery."** Local problem: Calabar markets (Watt, Marian): walking shop to shop, no idea of a fair price, fear of paying first.

Flow: buyer logs in → asks by **voice note (English/Pidgin), photo or text** → Gemini turns it into a structured request card (item, details, qty, budget, area) → semantic match against all shops' inventory (pgvector, with a reason per match) → **each matched shop's AI agent bids** (price rules decide, never below the merchant's floor; AI writes the message and shows its reasoning) → buyer picks a bid → pays into the existing Stellar escrow.

Design principle, from Bidazk's own docs: **the AI proposes, rules approve.** Price logic is deterministic. AI handles understanding, matching explanations and wording.

## Scope
- **Two roles, fixed demo accounts, no sign-up:** buyer logins and **10 seeded Calabar shops** (~5 items each, 3–4 categories). Credentials shown on the demo page.
- **Seller side:** inventory (add item, edit price and **floor price**), agent settings (auto-bid on/off, target margin), the bids their agent made with its reasoning.
- **"Reset demo" button** that restores the seed data.
- **Cut:** storefront and POS builds (mention as "coming" in the pitch only). A read-only shop page only if ahead on Thursday.

## Stack (decided)
Next.js (App Router, server routes so keys stay server-side) · Supabase Postgres + pgvector (RLS on for every table; the app uses the service-role key only on the server; the browser never touches the DB) · Gemini API free tier (speech, image, text, embeddings) · Stellar SDK + a Soroban escrow contract **written fresh in this repo during the sprint** and deployed as a new testnet contract (don't copy files from `../bidazk-stellar-escrow`; the README claims no earlier work) · deploy on Vercel.

Secrets go in `.env.local` (gitignored). Nsikak pastes them himself; never ask for them in chat. Keep `.env.example` with names only.

## Plan
| Day | Target |
|---|---|
| Mon 14 | Scaffold, Supabase tables (shops, products, requests, bids), seed 10 shops, fixed logins, voice/photo/text → request card |
| Tue 15 | Matching + agents bidding, ranked bids for the buyer, deploy, **first-round submission Tue night** (repo, live link, short public video if required). Supabase maintenance 15:15–16:15: don't test or record then |
| Wed 16 | Seller dashboard, counter-offers |
| Thu 17 | Accepted bid → Stellar escrow, reset button, full public video, README |
| Fri 18 | Final submission by midday |

Stretch: merchant insight ("12 buyers near you asked for this and nobody had it").
Stellar extension after Friday: the merchant's agent gets a smart-account key with delegated auth, limited to bidding within set limits; x402 fee per bid.

## README rules
Everything in this repo is sprint work (no "Earlier work" section), so nothing may be copied in from older repos. Keep "Built during the sprint (14–18 Dec)" honest. Label anything mocked. Commit often: the history is proof of timing.

## Watch the budget
Claude Pro weekly limit resets Mon 21 Dec, 9 AM. If it passes ~60% by Wednesday, drop counter-offers and the shop page first.

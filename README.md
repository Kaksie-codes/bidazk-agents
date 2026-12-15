# Bidazk Agents

**Send a voice note in Pidgin saying what you want to buy. Nearby shops answer with prices in seconds. Your money waits safely until the item arrives.**

Built for the **Calabar Build Hackathon 2026** (theme: *Solve local problems with AI*).

**Live demo: [bidazk-agents.vercel.app](https://bidazk-agents.vercel.app)** · [Try the demo flow](#try-the-demo-flow)

> 🚧 **Work in progress.** The sprint runs 14–18 December 2026. This README is updated as features land. Anything unfinished or mocked is labelled as such.

## The problem

Shopping is built around supply. Shops list what they have, and buyers do all the searching.

- **Buyers search alone.** To buy something specific online, you scroll page after page across several shopping sites, then guess if the price is fair and the seller is real. Much of what Nigerians buy is fairly used (tokunbo phones, laptops, fridges), and most of it never appears online. What you want may be in a shop a few streets away in Calabar, and you'd never know.
- **Small shops are invisible.** Most shops in markets like Watt and Marian have no online presence. Stock and sales live in a notebook, or nowhere, so buyers can't find them and owners can't see what sells.
- **Nobody records what people want.** Marketplaces record what was listed and sold, not what buyers asked for and couldn't find. Manufacturers and importers guess what to bring in.

**Bidazk flips it: demand first.** The buyer says what they want once. Nearby shops come to them with offers, and the money waits in escrow until delivery. Every request becomes data on real demand.

## How it works

1. **Ask your own way.** Voice note in English or Pidgin, a photo, or text. No forms, no categories. AI turns it into a clear request: item, details, quantity, budget, area.
2. **The right shops see it.** The request is matched against every shop's stock by meaning, not exact words ("fridge" finds "refrigerator", "tokunbo iPhone" finds "UK-used iPhone 12"). Each match comes with a one-line reason.
3. **Each shop's sales agent answers.** A shop owner serving a customer can't reply to every buyer on their phone. Their free AI sales agent replies for them, in seconds, with a price and a short message.
4. **Pay safely.** The buyer picks the best offer and pays into escrow. The shop is paid when the buyer confirms delivery. If the item never comes, the buyer gets the money back.

## Why AI, and where it stops

AI does the jobs people find hard: understanding a Pidgin voice note or a blurry photo, finding matches when the words differ, and writing a clear offer.

**The AI proposes, rules approve.** Prices are not decided by AI. Each merchant sets a price and a floor (the lowest they'll accept), and plain code picks the bid inside those limits. The agent can never sell below the floor, and every bid shows its reasoning so the owner can check it.

## Who it helps

| | What they get |
|---|---|
| **Buyers** | Ask once, get offers from nearby shops, fair prices side by side, money protected until delivery |
| **Shops** | Found by buyers who want exactly what they stock, an agent that answers while they're busy, a free start online |
| **Manufacturers and importers** | Data on what people in each area ask for, including what nobody had in stock |

## Getting shops on board

Start with one market (Watt Market), sign shops up in person, and make the sales agent free. A shop adds its stock once; after that the agent works without the owner touching the phone. Money comes later from a small fee on paid orders and from demand reports for manufacturers and importers.

## Demo accounts

No sign-up. The landing page has two ways in:

- **Find a product:** type, speak or snap what you want and you are a buyer straight away. Each visitor gets their own guest buyer, so you only see your own requests.
- **Log in to your shop:** pick one of the 12 shops (phones, laptops, appliances, generators, clothes and shoes; e.g. Etim Phones & Gadgets, Bassey Mobile Hub, Ita Tokunbo Store) and see its agent's offers, orders, settings and stock.
- **Referee:** "Settling a dispute? Log in as the referee", at the bottom of the shop login page, opens the page that settles disputed payments.

The password for every account is `demo1234` (the login cards fill it in).

## Try the demo flow

The whole deal, from asking to getting paid, takes about five minutes. Use two browser windows, because one window holds one login: a normal window for the buyer and a private window for the shop.

**1. Ask (buyer).** Open [Find a product](https://bidazk-agents.vercel.app/buyer) and type, say or snap what you want, for example *"Tokunbo iPhone 12 128GB, my budget is 450k"*. You land on your request page.

**2. Watch the offers come in.** Within about 30 seconds, each shop that stocks a match answers through its sales agent: a price, a photo and a short message. Offers are ranked by budget fit, then price. Tap one to see its photos, details and why it matches. If nothing fits your budget, the page says so and offers to raise it to the closest price.

**3. Counter (optional).** Tap **Counter** on an offer and say what you'd pay. You get one counter per offer, and the shop's agent answers at once by the shop's own rules:
- at or above the shop's lowest allowed price, it agrees to your price;
- a little under it, it offers its lowest price;
- far under it, it declines and the original offer stands.

**4. Watch it from the shop's side.** In the private window, open [Log in to your shop](https://bidazk-agents.vercel.app/login) and pick the shop whose offer you countered. Its dashboard shows the request, its agent's offer with the pricing steps behind it, and your counter with the agent's reply. Keep this window open: it updates by itself within a few seconds as the buyer acts, with a short notice for each new event.

**5. Accept (buyer).** Tap **Accept offer**, then **Accept and continue**. The other offers are declined and you land on the order page.

**6. Pay into escrow (buyer).** Your Bidazk wallet starts empty. Tap the demo bank transfer to add the amount, then **Pay into escrow**. This is a real transaction on Stellar testnet, in tNGN, Bidazk's test naira (1 tNGN = ₦1). It takes about 10 seconds. The money now sits in the escrow contract, not with the shop.

**7. Deliver (shop).** In the shop window, open **Orders**. The paid order is there. Tap **Mark as delivered**. The shop has 15 minutes in the demo; if it misses the deadline, the buyer can take the money back.

**8. Check and release (buyer).** The order page shows "Delivered. Check your item". Either:
- tap **All good: release ₦…**, and the shop is paid; or
- tap **Report a problem**, and the money stays locked for the referee.

If the buyer does nothing for 3 minutes (the demo's inspection window), the shop can collect.

**9. Settle a dispute (referee).** If you reported a problem, log in as the referee and use **Settle dispute** to split the money between buyer and shop. The contract only lets it go to that order's buyer and shop.

**Also try:**
- **Store links.** Every shop has a public storefront, for example [/store/ita-tokunbo](https://bidazk-agents.vercel.app/store/ita-tokunbo). Buyers order at list price straight into escrow. Shops share the link from their dashboard.
- **Shop settings.** Switch the agent off and on, change its maximum discount, and edit prices, floors and stock.

**Reset demo** (in the page header, or the shop's profile menu) puts all 12 shops back to their products only, with no requests, offers or orders.

The shops, owners and prices are made up for the demo. Product photos are openly licensed (Wikimedia Commons and Flickr) and credited in [public/demo/items/CREDITS.md](public/demo/items/CREDITS.md). To swap them, drop files into `photos-inbox/<key>/` and run `pnpm photos` (see [photos-inbox/README.md](photos-inbox/README.md)). **Reset demo** (account menu) clears all requests and offers and restores the 12 shops (guest buyers are cleared too).

## Built during the sprint (14–18 Dec 2026)

The demo app is written during the sprint; the commit history shows when each part landed. The marketing pages (landing, For buyers, For shops, For brands, Why Bidazk, FAQ) reuse the Bidazk website design built before the sprint.

- **Ask your own way:** voice note (English or Pidgin), photo, or text becomes a structured request card (Gemini). The buyer checks and edits it before sending.
- **Matching by meaning:** requests are matched to stock with Gemini embeddings and pgvector, then one AI check drops wrong items (a fan is not a generator, size 46 is not in a 40–45 range) and writes the reason. Every item carries its details (sizes, colours, storage, capacity…), which feed both steps.
- **Shop agents bid:** plain, tested price rules set every offer between list price and the merchant's floor. The AI writes the message but never the price; the database rejects any bid below the floor.
- **Offers for the buyer:** ranked by budget fit and price; accepting one is atomic, so two clicks can't accept two offers. If nothing fits the budget, the page says so and offers one tap to raise it; a higher budget keeps the offers, since it never raises a price.
- **Counter-offers:** one per offer, answered at once by the shop's agent with fixed, tested rules inside the shop's limits. The database still checks the new price against the floor.
- **Escrow on Stellar:** a Soroban escrow contract holds the payment in tNGN (test naira) from payment until the buyer releases it. It covers delivery and inspection deadlines, refunds, cancelling before delivery, and a referee who can only split a disputed payment between that order's buyer and shop. Each user gets a custodial testnet wallet; its key is stored encrypted.
- **Order page:** a five-step tracker (accepted, paid, delivered, checked, paid out), with every Stellar transaction listed.
- **Store links:** a public storefront per shop, with in-stock items and photos, ordering straight into escrow at list price.
- **Seller dashboard:** sidebar tabs for an overview, agent on/off and max discount, every offer the agent made with its pricing steps and any counter, paid orders to deliver, stock editing (price, floor, quantity), a photo gallery per item (up to 6 photos in Supabase Storage; add, remove, pick the cover), and adding items with photos and category-specific details.
- **Demo logins and reset:** guest buyers created on first use, shop logins with hashed passwords and a signed session cookie; one-click reset.
- **Live shop dashboard:** an open dashboard updates itself within a few seconds when a buyer counters, accepts, pays, confirms or reports a problem, with a short notice for each event.

## What's next (not in this sprint)

- The sales agent inside WhatsApp and Telegram chats, answering buyers and closing deals where shops already talk to customers
- Stock and sales tracking, with barcode scanning, to replace the notebook
- Shop ratings, from completed escrow orders only

## Team

- **Nsikak Akpan**: solo builder ([GitHub](https://github.com/Kaksie-codes))

## AI tools used

- **Google Gemini API:** inside the app, for understanding voice, photo and text requests, embeddings for matching, and agent messages.
- **Claude (Anthropic):** development assistant, used to write code.

## Tech stack

Next.js · Supabase (Postgres + pgvector) · Gemini API · Stellar (Soroban) testnet for the escrow contract, holding payment in a stablecoin

## How to run

Needs Node.js 22+, pnpm, a free [Supabase](https://supabase.com) project and a free [Gemini API key](https://aistudio.google.com).

1. **Database.** In the Supabase SQL Editor, run the files in `supabase/migrations/` in order (`0001` → `0006`).
2. **Environment.** Copy `.env.example` to `.env.local` and fill in:

   | Variable | Where it comes from |
   |---|---|
   | `SUPABASE_URL` | Supabase → Project Settings → Data API |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → secret key (`sb_secret_…`) |
   | `GEMINI_API_KEY` | Google AI Studio |
   | `SESSION_SECRET` | Any random 32+ character string (command in `.env.example`) |

   The escrow variables (`ESCROW_CONTRACT_ID`, `NAIRA_…`, `STELLAR_TREASURY_SECRET`, `ESCROW_ARBITER_SECRET`, `WALLET_ENCRYPTION_KEY`) are written for you by `pnpm stellar:setup` in step 3. Without them the app runs, but the order page doesn't show the payment step.

3. **Install, seed, run.**

   ```bash
   pnpm install
   pnpm seed            # loads the 12 shops, 62 products and demo accounts
   pnpm stellar:setup   # once: testnet accounts, tNGN, and the escrow contract
   pnpm dev    # http://localhost:3000
   ```

Other commands: `pnpm test` (price, counter-offer and other rule tests), `pnpm escrow:smoke` (one full escrow deal on testnet), `pnpm lint`, `pnpm typecheck`, `pnpm build`.

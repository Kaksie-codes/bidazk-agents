# Bidazk Agents

**Send a voice note in Pidgin saying what you want to buy. Nearby shops answer with prices in seconds. Your money waits safely until the item arrives.**

Built for the **Calabar Build Hackathon 2026** (theme: *Solve local problems with AI*).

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

Fixed demo logins (no sign-up) for buyers and for 10 sample Calabar shops. *Coming during the sprint.*

## Built during the sprint (14–18 Dec 2026)

All code in this repo is written during the sprint. *This list is updated as features land.*

## What's next (not in this sprint)

- A free online storefront for every shop
- Stock and sales tracking, with barcode scanning, to replace the notebook
- Counter-offers between buyer and agent (in the sprint only if time allows)

## Team

- **Nsikak Akpan**: solo builder ([GitHub](https://github.com/Kaksie-codes))

## AI tools used

- **Google Gemini API:** inside the app, for understanding voice, photo and text requests, embeddings for matching, and agent messages.
- **Claude (Anthropic):** development assistant, used to write code.

## Tech stack

Next.js · Supabase (Postgres + pgvector) · Gemini API · Stellar (Soroban) testnet for the escrow contract, holding payment in a stablecoin

## How to run

*Coming during the sprint.*

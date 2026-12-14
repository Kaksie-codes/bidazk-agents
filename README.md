# Bidazk Agents

**Buyers ask in their own words. Every shop gets a free AI sales agent that bids for them. The money waits in escrow until delivery.**

Built for the **Calabar Build Hackathon 2026** (theme: *Solve local problems with AI*).

> 🚧 **Work in progress.** The sprint runs 14–18 December 2026. This README is updated as features land. Anything unfinished or mocked is labelled as such.

## The problem

In Calabar markets like Watt and Marian, buying something specific means walking from shop to shop, asking around, and guessing whether the price is fair. Paying a seller you don't know, before the item arrives, is a risk. Shops lose sales because the buyers who want what they stock never find them.

## The idea

1. **Ask your own way.** A buyer describes what they want by voice note (English or Pidgin), photo or text. AI turns it into a clear request: item, details, quantity, budget, area.
2. **AI finds the shops that have it.** The request is matched against every shop's inventory by meaning, not exact words, and each match carries a short reason.
3. **Each shop's AI agent bids.** Merchants set a price and a floor (the lowest they'll accept). Their agent bids, answers counter-offers, and never goes below the floor. Its reasoning is shown.
4. **Escrow.** The buyer accepts a bid and pays into an escrow contract on Stellar, held in a stablecoin until delivery.

## Demo accounts

Fixed demo logins (no sign-up) for buyers and for 10 sample Calabar shops. *Coming during the sprint.*

## Built during the sprint (14–18 Dec 2026)

*Updated as features land.*

## Earlier work (before the sprint)

- **Escrow contract:** the Soroban escrow used for payment was built in November 2026 in [bidazk-stellar-escrow](https://github.com/Kaksie-codes/bidazk-stellar-escrow) (34 tests, deployed on Stellar testnet). It's reused here and isn't part of the sprint work.
- **Design notes:** the AI agent and matching design comes from Bidazk's private architecture documents (August 2026). No code existed before the sprint.

## Team

- **Nsikak Akpan**: solo builder ([GitHub](https://github.com/Kaksie-codes))

## AI tools used

- **Google Gemini API:** inside the app, for understanding voice, photo and text requests, embeddings for matching, and agent messages.
- **Claude (Anthropic):** development assistant, used to write code.

## Tech stack

Next.js · Supabase (Postgres + pgvector) · Gemini API · Stellar (Soroban) testnet

## How to run

*Coming during the sprint.*

-- Escrow on Stellar: wallets, orders and a referee account.
--
-- The Soroban contract is the source of truth for money. `orders` only mirrors
-- each deal's state so pages load fast; every action re-reads the deal from the
-- chain after it lands, so a stale row can't be used to move money.

-- ---------------------------------------------------------------- referee
-- A demo login for the Bidazk referee, who settles disputed orders.
alter table accounts drop constraint accounts_role_check;
alter table accounts add constraint accounts_role_check check (role in ('buyer', 'seller', 'referee'));

-- ---------------------------------------------------------------- wallets
-- One Stellar wallet per buyer account and per shop, created on first use.
-- Demo only: the server holds the key (AES-256-GCM encrypted with a key that
-- lives in env, never in the database). Production: passkey wallets on the
-- user's device, so Bidazk never holds a key.
create table wallets (
  id          uuid primary key default gen_random_uuid(),
  account_id  uuid unique references accounts(id) on delete cascade,
  shop_id     uuid unique references shops(id) on delete cascade,
  public_key  text not null unique,
  secret_enc  text not null,
  -- Set once the account exists on-chain with a test-naira trustline.
  funded_at   timestamptz,
  created_at  timestamptz not null default now(),
  check ((account_id is null) <> (shop_id is null))
);

-- ---------------------------------------------------------------- orders
-- An accepted offer the buyer paid into escrow. One per bid.
create table orders (
  id                 uuid primary key default gen_random_uuid(),
  bid_id             uuid not null unique references bids(id) on delete cascade,
  request_id         uuid not null references requests(id) on delete cascade,
  buyer_id           uuid not null references accounts(id) on delete cascade,
  shop_id            uuid not null references shops(id) on delete cascade,
  amount_kobo        bigint not null check (amount_kobo > 0),
  -- 'paying' while the create transaction is in flight. Its hash is saved
  -- BEFORE it is sent, so a crash or a second click can't pay twice: the
  -- next attempt checks that hash on-chain first.
  status             text not null default 'paying'
                     check (status in ('paying', 'funded', 'delivered', 'disputed',
                                       'released', 'refunded', 'cancelled', 'resolved')),
  pay_tx             text,
  deal_id            bigint unique,
  delivery_deadline  timestamptz,
  delivered_at       timestamptz,
  inspection_ends    timestamptz,
  buyer_refund_kobo  bigint not null default 0,
  -- What happened, with the Stellar transaction for each step: [{action, tx, at}]
  events             jsonb not null default '[]'::jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (status = 'paying' or deal_id is not null)
);

create index orders_buyer_idx on orders (buyer_id, created_at desc);
create index orders_shop_idx on orders (shop_id, created_at desc);

alter table wallets enable row level security;
alter table orders enable row level security;

grant select, insert, update, delete on wallets, orders to service_role;

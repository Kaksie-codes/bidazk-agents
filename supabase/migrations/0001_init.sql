-- Bidazk Agents: initial schema.
-- Run once in the Supabase SQL Editor (or with the Supabase CLI).
--
-- Security model: row-level security is ON for every table and there are NO
-- policies, so the public keys (anon / publishable) can read and write nothing.
-- Only the Next.js server, using the secret key, touches the database.
--
-- Money is stored in kobo (1 naira = 100 kobo) as bigint, never as floats.

create extension if not exists vector;

-- ---------------------------------------------------------------- shops
create table shops (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  name             text not null,
  owner_name       text not null,
  market           text not null,          -- e.g. 'Watt Market'
  area             text not null,          -- neighbourhood in Calabar
  description      text not null,
  -- Agent settings, edited by the merchant.
  agent_enabled    boolean not null default true,
  target_margin_pct numeric(5,2) not null default 10
                   check (target_margin_pct >= 0 and target_margin_pct <= 100),
  created_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------- demo accounts
-- Fixed demo logins (no sign-up). Credentials are shown on the demo page,
-- but passwords are still stored hashed (scrypt), never in plain text.
create table accounts (
  id             uuid primary key default gen_random_uuid(),
  username       text not null unique,
  password_hash  text not null,
  role           text not null check (role in ('buyer', 'seller')),
  display_name   text not null,
  shop_id        uuid references shops(id) on delete cascade,
  created_at     timestamptz not null default now(),
  -- A seller account belongs to exactly one shop; a buyer to none.
  check ((role = 'seller') = (shop_id is not null))
);

-- ---------------------------------------------------------------- products
create table products (
  id               uuid primary key default gen_random_uuid(),
  shop_id          uuid not null references shops(id) on delete cascade,
  name             text not null,
  description      text not null,
  category         text not null,
  condition        text not null check (condition in ('new', 'fairly_used')),
  price_kobo       bigint not null check (price_kobo > 0),
  -- The lowest price the merchant accepts. The agent can never bid below it.
  floor_price_kobo bigint not null check (floor_price_kobo > 0),
  stock_qty        integer not null default 1 check (stock_qty >= 0),
  -- Gemini embedding of name + description, for matching by meaning.
  embedding        vector(768),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (floor_price_kobo <= price_kobo)
);

create index products_shop_id_idx on products (shop_id);
-- Approximate nearest-neighbour index for cosine similarity search.
create index products_embedding_idx on products
  using hnsw (embedding vector_cosine_ops);

-- ---------------------------------------------------------------- requests
-- What a buyer asked for, after AI turned it into a structured card.
create table requests (
  id           uuid primary key default gen_random_uuid(),
  buyer_id     uuid not null references accounts(id) on delete cascade,
  input_kind   text not null check (input_kind in ('voice', 'photo', 'text')),
  raw_input    text,                 -- transcript or typed text
  item         text not null,
  details      text,
  quantity     integer not null default 1 check (quantity > 0),
  budget_kobo  bigint check (budget_kobo > 0),
  area         text,
  embedding    vector(768),
  status       text not null default 'open'
               check (status in ('open', 'accepted', 'closed')),
  created_at   timestamptz not null default now()
);

create index requests_buyer_id_idx on requests (buyer_id, created_at desc);

-- ---------------------------------------------------------------- bids
-- One offer from one shop's agent for one request.
create table bids (
  id            uuid primary key default gen_random_uuid(),
  request_id    uuid not null references requests(id) on delete cascade,
  shop_id       uuid not null references shops(id) on delete cascade,
  product_id    uuid not null references products(id) on delete cascade,
  price_kobo    bigint not null check (price_kobo > 0),
  message       text not null,          -- written by AI, shown to the buyer
  match_reason  text not null,          -- why this product fits the request
  reasoning     jsonb not null,         -- the rule steps that set the price
  similarity    real not null,
  status        text not null default 'offered'
                check (status in ('offered', 'accepted', 'declined')),
  created_at    timestamptz not null default now(),
  unique (request_id, shop_id)          -- one bid per shop per request
);

create index bids_request_id_idx on bids (request_id);
create index bids_shop_id_idx on bids (shop_id, created_at desc);

-- "AI proposes, rules approve", enforced a second time in the database:
-- a bid can never be below the product's floor price, whatever the app does.
create function enforce_bid_floor() returns trigger
language plpgsql as $$
declare
  floor_kobo bigint;
  product_shop uuid;
begin
  select floor_price_kobo, shop_id into floor_kobo, product_shop
  from products where id = new.product_id;

  if product_shop is distinct from new.shop_id then
    raise exception 'bid product % does not belong to shop %', new.product_id, new.shop_id;
  end if;
  if new.price_kobo < floor_kobo then
    raise exception 'bid price % is below the floor price %', new.price_kobo, floor_kobo;
  end if;
  return new;
end;
$$;

create trigger bids_enforce_floor
  before insert or update of price_kobo, product_id on bids
  for each row execute function enforce_bid_floor();

-- ---------------------------------------------------------------- matching
-- Products closest in meaning to a request embedding, best first.
-- Only in-stock products from shops whose agent is switched on.
create function match_products(
  query_embedding vector(768),
  match_count     integer default 20,
  min_similarity  real default 0.5
)
returns table (
  product_id  uuid,
  shop_id     uuid,
  similarity  real
)
language sql stable as $$
  select p.id, p.shop_id, (1 - (p.embedding <=> query_embedding))::real as similarity
  from products p
  join shops s on s.id = p.shop_id
  where p.embedding is not null
    and p.stock_qty > 0
    and s.agent_enabled
    and 1 - (p.embedding <=> query_embedding) >= min_similarity
  order by p.embedding <=> query_embedding
  limit match_count;
$$;

-- ---------------------------------------------------------------- lock it down
alter table shops    enable row level security;
alter table accounts enable row level security;
alter table products enable row level security;
alter table requests enable row level security;
alter table bids     enable row level security;

-- Functions are callable by public roles by default; only the server may call them.
revoke execute on function match_products(vector, integer, real) from public, anon, authenticated;
revoke execute on function enforce_bid_floor() from public, anon, authenticated;

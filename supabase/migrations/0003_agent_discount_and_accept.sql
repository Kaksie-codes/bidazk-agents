-- 1. The agent setting is a discount cap, not a margin (we don't store cost
--    prices, so margin can't be computed). Rename it to say what it does.
alter table shops rename column target_margin_pct to max_discount_pct;
alter table shops rename constraint shops_target_margin_pct_check to shops_max_discount_pct_check;

-- 2. Accept one bid, atomically. Locks the request row so two clicks (or two
--    tabs) can't accept two different offers. Returns false if the request is
--    not this buyer's, is no longer open, or the bid doesn't belong to it.
create function accept_bid(p_bid_id uuid, p_buyer_id uuid)
returns boolean
language plpgsql as $$
declare
  v_request_id uuid;
begin
  select b.request_id into v_request_id
  from bids b
  where b.id = p_bid_id and b.status = 'offered';
  if v_request_id is null then
    return false;
  end if;

  perform 1 from requests
  where id = v_request_id and buyer_id = p_buyer_id and status = 'open'
  for update;
  if not found then
    return false;
  end if;

  update bids set status = 'accepted' where id = p_bid_id;
  update bids set status = 'declined' where request_id = v_request_id and id <> p_bid_id;
  update requests set status = 'accepted' where id = v_request_id;
  return true;
end;
$$;

revoke execute on function accept_bid(uuid, uuid) from public, anon, authenticated;
grant execute on function accept_bid(uuid, uuid) to service_role;

-- Newer Supabase projects don't grant the API roles access to tables created
-- in SQL. Grant the server (service_role, used with the secret key) exactly
-- what it needs. anon and authenticated get nothing.

grant usage on schema public to service_role;

grant select, insert, update, delete
  on shops, accounts, products, requests, bids
  to service_role;

grant execute on function match_products(vector, integer, real) to service_role;

-- Datenbank für „Pizza bei Mike“. Einmal komplett im SQL Editor ausführen.
-- Mehrfach ausführbar.
-- Danach den eigenen Benutzer anlegen (Authentication > Users) und als Admin eintragen:
--   insert into pizza_admins select id from auth.users where email = 'DEINE@MAIL.AT';

create table if not exists pizza_admins (id uuid primary key references auth.users on delete cascade);
alter table pizza_admins enable row level security;
revoke all on pizza_admins from anon, authenticated;

create or replace function pizza_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pizza_admins where id = (select auth.uid()));
$$;
revoke all on function pizza_admin() from public, anon;
grant execute on function pizza_admin() to authenticated;

create table if not exists pizza_orders (
  id         uuid primary key default gen_random_uuid(),
  batch      uuid not null,
  event      date not null,
  who        text not null check (char_length(who) between 1 and 40),
  tops       text[] not null default '{}',
  note       text not null default '' check (char_length(note) <= 200),
  done       boolean not null default false,
  pos        int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists pizza_orders_event on pizza_orders (event, created_at);
create index if not exists pizza_orders_batch on pizza_orders (batch);

alter table pizza_orders enable row level security;
drop policy if exists admin_all on pizza_orders;
create policy admin_all on pizza_orders for all to authenticated using (pizza_admin()) with check (pizza_admin());
revoke all on pizza_orders from anon, authenticated;
grant select, insert, update, delete on pizza_orders to authenticated;

-- Bestellung speichern. Gleiche Bestellnummer = alte Bestellung wird ersetzt.
create or replace function pizza_order(p_batch uuid, p_event date, p_pizzas jsonb) returns int
language plpgsql volatile security definer set search_path = public as $$
declare p jsonb; n int := 0; t text[];
begin
  if p_batch is null or p_event is null or p_event < current_date - 1 or p_event > current_date + 90 then
    raise exception 'PIZZA_CLOSED';
  end if;
  if p_pizzas is null or jsonb_typeof(p_pizzas) <> 'array' or jsonb_array_length(p_pizzas) not between 1 and 12 then
    raise exception 'PIZZA_BAD';
  end if;
  perform pg_advisory_xact_lock(hashtext('pizza_orders'));
  if exists (select 1 from pizza_orders where batch = p_batch and done) then raise exception 'PIZZA_DONE'; end if;
  delete from pizza_orders where batch = p_batch;
  -- Schutz gegen Unfug: höchstens 150 Pizzen pro Abend
  if (select count(*) from pizza_orders where event = p_event) + jsonb_array_length(p_pizzas) > 150 then
    raise exception 'PIZZA_FULL';
  end if;
  for p in select * from jsonb_array_elements(p_pizzas) loop
    if jsonb_typeof(p) <> 'object' or jsonb_typeof(coalesce(p->'tops', '[]')) <> 'array' then raise exception 'PIZZA_BAD'; end if;
    select coalesce(array_agg(distinct x), '{}') into t from jsonb_array_elements_text(coalesce(p->'tops', '[]')) x where x ~ '^[a-z]{2,20}$';
    if cardinality(t) > 30 or btrim(coalesce(p->>'who', '')) = '' then raise exception 'PIZZA_BAD'; end if;
    insert into pizza_orders (batch, event, who, tops, note, pos)
    values (p_batch, p_event, left(btrim(p->>'who'), 40), t, left(btrim(coalesce(p->>'note', '')), 200), n);
    n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function pizza_order(uuid, date, jsonb) from public;
grant execute on function pizza_order(uuid, date, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------- Kaffee
create table if not exists kaffee_orders (
  id         uuid primary key default gen_random_uuid(),
  batch      uuid not null,
  event      date not null,
  who        text not null check (char_length(who) between 1 and 40),
  drink      text not null check (drink ~ '^[a-z]{2,24}$'),
  note       text not null default '' check (char_length(note) <= 200),
  done       boolean not null default false,
  pos        int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists kaffee_orders_event on kaffee_orders (event, created_at);
create index if not exists kaffee_orders_batch on kaffee_orders (batch);
alter table kaffee_orders enable row level security;
drop policy if exists admin_all on kaffee_orders;
create policy admin_all on kaffee_orders for all to authenticated using (pizza_admin()) with check (pizza_admin());
revoke all on kaffee_orders from anon, authenticated;
grant select, insert, update, delete on kaffee_orders to authenticated;

create or replace function kaffee_order(p_batch uuid, p_event date, p_kaffees jsonb) returns int
language plpgsql volatile security definer set search_path = public as $$
declare p jsonb; n int := 0;
begin
  if p_batch is null or p_event is null or p_event < current_date - 1 or p_event > current_date + 90 then raise exception 'KAFFEE_CLOSED'; end if;
  if p_kaffees is null or jsonb_typeof(p_kaffees) <> 'array' or jsonb_array_length(p_kaffees) not between 1 and 12 then raise exception 'KAFFEE_BAD'; end if;
  perform pg_advisory_xact_lock(hashtext('kaffee_orders'));
  if exists (select 1 from kaffee_orders where batch = p_batch and done) then raise exception 'KAFFEE_DONE'; end if;
  delete from kaffee_orders where batch = p_batch;
  if (select count(*) from kaffee_orders where event = p_event) + jsonb_array_length(p_kaffees) > 150 then raise exception 'KAFFEE_FULL'; end if;
  for p in select * from jsonb_array_elements(p_kaffees) loop
    if jsonb_typeof(p) <> 'object' or btrim(coalesce(p->>'who', '')) = '' or coalesce(p->>'drink', '') !~ '^[a-z]{2,24}$' then raise exception 'KAFFEE_BAD'; end if;
    insert into kaffee_orders (batch, event, who, drink, note, pos)
    values (p_batch, p_event, left(btrim(p->>'who'), 40), p->>'drink', left(btrim(coalesce(p->>'note', '')), 200), n);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function kaffee_order(uuid, date, jsonb) from public;
grant execute on function kaffee_order(uuid, date, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';

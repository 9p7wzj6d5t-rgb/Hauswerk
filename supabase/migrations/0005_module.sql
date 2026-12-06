-- Module je Liegenschaft. NULL = alles frei (private Vermieter, Eigenheim, Testzeit).
-- Für Verwaltungen setzt der Betreiber die gebuchten Module; Basis ist immer dabei.
-- Schlüssel wie in der Preisliste: uebergabe, hausmeister, hausalltag, zaehler, nebenkosten, finanzen, solar
alter table properties add column if not exists modules text[];

create or replace view property_shared with (security_invoker = false) as
  select p.id, p.kind, p.name, p.street, p.postcode, p.city, p.shared, p.modules
  from properties p where is_staff(p.id) or lives_in_property(p.id);

-- Betreiber (Jan): darf Module und Abos aller Kunden setzen
create table if not exists operators (user_id uuid primary key references auth.users on delete cascade);
alter table operators enable row level security;
create policy op_self on operators for select using (user_id = auth.uid());
grant select on operators to authenticated;
create or replace function is_operator() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from operators where user_id = auth.uid()); $$;

create or replace function guard_plan() returns trigger language plpgsql as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and not is_operator()
     and (new.plan is distinct from old.plan or new.plan_until is distinct from old.plan_until or new.plan_units is distinct from old.plan_units
          or new.modules is distinct from old.modules
          or new.stripe_customer is distinct from old.stripe_customer or new.stripe_subscription is distinct from old.stripe_subscription) then
    raise exception 'Abo-Daten können nur vom Server geändert werden';
  end if;
  return new;
end $$;

create or replace function op_list() returns table(id uuid, kind text, name text, city text, units bigint, members bigint, plan text, plan_until date, plan_units int, modules text[], created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_operator() then raise exception 'Nur für Betreiber'; end if;
  return query select p.id, p.kind, p.name, p.city,
    (select count(*) from units u where u.property_id = p.id), (select count(*) from memberships m where m.property_id = p.id),
    p.plan, p.plan_until, p.plan_units, p.modules, p.created_at
    from properties p order by p.created_at desc;
end $$;

create or replace function op_set(p uuid, p_modules text[], p_plan text, p_until date, p_units int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_operator() then raise exception 'Nur für Betreiber'; end if;
  if p_plan not in ('free', 'paid') then raise exception 'Ungültiger Tarif'; end if;
  if p_modules is not null and not (p_modules <@ array['uebergabe','hausmeister','hausalltag','zaehler','nebenkosten','finanzen','solar']) then
    raise exception 'Unbekanntes Modul';
  end if;
  update properties set modules = p_modules, plan = p_plan, plan_until = p_until, plan_units = greatest(coalesce(p_units, 0), 0) where id = p;
end $$;
grant execute on function op_list() to authenticated;
grant execute on function op_set(uuid, text[], text, date, int) to authenticated;

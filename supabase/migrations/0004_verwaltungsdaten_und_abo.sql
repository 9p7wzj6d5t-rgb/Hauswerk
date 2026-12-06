-- 1) Vertrauliche Verwaltungsdaten (Finanzen, Nebenkosten, Solar-Zugang) nur für Eigentümer und Verwaltung,
--    nicht für den Hausmeister, der properties.settings lesen darf.
create table if not exists property_admin (
  property_id uuid primary key references properties on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table property_admin enable row level security;
create policy padm_read on property_admin for select using (is_admin(property_id));
create policy padm_insert on property_admin for insert with check (is_admin(property_id));
create policy padm_update on property_admin for update using (is_admin(property_id)) with check (is_admin(property_id));
grant select, insert, update on property_admin to authenticated;

-- 2) Abo: bezahlte Wohnungen und Testzeitraum. Die erste Wohnung ist immer frei.
alter table properties add column if not exists plan_units int not null default 0;
create or replace function plan_allows_units(p uuid) returns int
language sql stable security definer set search_path = public as $$
  select case
    when pr.kind = 'eigenheim' then 1000000
    when pr.created_at > now() - interval '30 days' then 1000000          -- 30 Tage alles frei testen
    when pr.plan = 'paid' and (pr.plan_until is null or pr.plan_until >= current_date) then 1 + greatest(pr.plan_units, 0)
    else 1 end
  from properties pr where pr.id = p; $$;
create or replace function guard_unit_limit() returns trigger language plpgsql as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and (select count(*) from units where property_id = new.property_id) >= plan_allows_units(new.property_id) then
    raise exception 'HW_PLAN_LIMIT: Für weitere Wohnungen ist ein Abo nötig';
  end if;
  return new;
end $$;
drop trigger if exists t_unit_limit on units;
create trigger t_unit_limit before insert on units for each row execute function guard_unit_limit();

-- plan_units darf nur der Server setzen
create or replace function guard_plan() returns trigger language plpgsql as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and (new.plan is distinct from old.plan or new.plan_until is distinct from old.plan_until or new.plan_units is distinct from old.plan_units
          or new.stripe_customer is distinct from old.stripe_customer or new.stripe_subscription is distinct from old.stripe_subscription) then
    raise exception 'Abo-Daten können nur vom Server geändert werden';
  end if;
  return new;
end $$;

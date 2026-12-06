-- Hauswerk: Datenbank (Supabase / Postgres). Region: eu-central-1 (Frankfurt).
-- Aufbau: Liegenschaften (properties) mit Mitgliedern (Eigentümer, Verwaltung, Hausmeister),
-- Wohnungen (units), Mietverhältnissen (tenancies) und allen übrigen Einträgen in "items".
-- Die Rechte (Row Level Security) sorgen dafür, dass Mieter nur ihre Wohnung und ihre Mietzeit sehen.

create extension if not exists pgcrypto;

create type member_role as enum ('owner', 'manager', 'janitor');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  created_at timestamptz not null default now()
);

create table properties (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('eigenheim', 'vermietung')),
  name text not null,
  street text not null default '',
  postcode text not null default '',
  city text not null default '',
  settings jsonb not null default '{}',  -- nur Eigentümer, Verwaltung, Hausmeister
  shared jsonb not null default '{}',    -- auch für Mieter: Hausinfos, Müll, Notdienste
  plan text not null default 'free',
  plan_until date,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table memberships (
  property_id uuid not null references properties on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role member_role not null,
  name text not null default '',
  created_at timestamptz not null default now(),
  primary key (property_id, user_id)
);
create index on memberships (user_id);

create table units (
  id text primary key,
  property_id uuid not null references properties on delete cascade,
  hnr text not null default '',
  data jsonb not null default '{}',       -- Lage, Fläche, Zähler, Sicherungen, Ausstattung, Dokumente
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default now()
);
create index on units (property_id);

create table tenancies (
  id text primary key,
  property_id uuid not null references properties on delete cascade,
  unit_id text not null references units on delete cascade,
  user_id uuid references auth.users on delete set null,
  name text not null,
  email text,
  phone text,
  code text unique,                       -- Einladungscode, nach Annahme bleibt er zur Anzeige
  active boolean not null default true,
  starts_on date,
  ends_on date,
  data jsonb not null default '{}',       -- Mietvertrag (Kaltmiete, NK, Kaution, Frist …)
  updated_at timestamptz not null default now()
);
create index on tenancies (unit_id);
create index on tenancies (user_id);

create table items (
  id text primary key,
  property_id uuid not null references properties on delete cascade,
  kind text not null check (kind in ('notice','message','damage','task','report','unit_log','protocol','document','cleaning')),
  unit_id text references units on delete cascade,
  tenancy_id text references tenancies on delete set null,
  hnr text,
  to_janitor boolean not null default false,
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on items (property_id, kind);
create index on items (unit_id);

create table invites (
  code text primary key,
  property_id uuid not null references properties on delete cascade,
  role member_role not null,              -- für Mieter gibt es den Code in tenancies.code
  name text not null default '',
  created_by uuid references auth.users on delete set null,
  expires_at timestamptz not null default now() + interval '60 days',
  used_by uuid references auth.users on delete set null,
  used_at timestamptz
);

-- ---------- Hilfsfunktionen für die Rechte ----------
create function has_role(p uuid, roles member_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships m
    where m.property_id = p and m.user_id = auth.uid() and m.role = any(roles));
$$;
create function is_admin(p uuid) returns boolean language sql stable as $$
  select has_role(p, array['owner','manager']::member_role[]); $$;
create function is_staff(p uuid) returns boolean language sql stable as $$
  select has_role(p, array['owner','manager','janitor']::member_role[]); $$;

create function my_tenancy_for_unit(u text) returns text
language sql stable security definer set search_path = public as $$
  select t.id from tenancies t where t.unit_id = u and t.user_id = auth.uid() and t.active limit 1; $$;
create function lives_in(u text) returns boolean language sql stable as $$
  select my_tenancy_for_unit(u) is not null; $$;
create function lives_in_property(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tenancies t where t.property_id = p and t.user_id = auth.uid() and t.active); $$;
create function my_hnrs(p uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(u.hnr), '{}') from tenancies t join units u on u.id = t.unit_id
  where t.property_id = p and t.user_id = auth.uid() and t.active; $$;
create function my_units(p uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(t.unit_id), '{}') from tenancies t
  where t.property_id = p and t.user_id = auth.uid() and t.active; $$;

-- ---------- Row Level Security ----------
alter table profiles enable row level security;
create policy profiles_self on profiles for all using (id = auth.uid()) with check (id = auth.uid());

alter table properties enable row level security;
create policy prop_staff_read on properties for select using (is_staff(id));
create policy prop_admin_write on properties for update using (is_admin(id)) with check (is_admin(id));
create policy prop_admin_delete on properties for delete using (has_role(id, array['owner','manager']::member_role[]));
-- Mieter lesen nur die Spalte "shared" über die Sicht unten.

create view property_shared with (security_invoker = false) as
  select p.id, p.kind, p.name, p.street, p.postcode, p.city, p.shared
  from properties p where is_staff(p.id) or lives_in_property(p.id);
grant select on property_shared to authenticated;

alter table memberships enable row level security;
create policy mem_read on memberships for select using (user_id = auth.uid() or is_admin(property_id));
create policy mem_admin on memberships for delete using (is_admin(property_id) and user_id <> auth.uid());

alter table units enable row level security;
create policy units_staff_read on units for select using (is_staff(property_id) or lives_in(id));
create policy units_admin_ins on units for insert with check (is_admin(property_id));
create policy units_admin_upd on units for update using (is_admin(property_id)) with check (is_admin(property_id));
create policy units_admin_del on units for delete using (is_admin(property_id));

alter table tenancies enable row level security;
create policy ten_staff_read on tenancies for select using (is_staff(property_id) or user_id = auth.uid());
create policy ten_admin_ins on tenancies for insert with check (is_admin(property_id));
create policy ten_admin_upd on tenancies for update using (is_admin(property_id)) with check (is_admin(property_id));
create policy ten_admin_del on tenancies for delete using (is_admin(property_id));

alter table items enable row level security;
-- Verwaltung und Eigentümer: alles
create policy items_admin on items for all using (is_admin(property_id)) with check (is_admin(property_id));
-- Hausmeister: Aushänge, Schäden, eigene Aufgaben, Berichte, Reinigung
create policy items_janitor_read on items for select using (
  has_role(property_id, array['janitor']::member_role[])
  and (kind in ('notice','damage','report','cleaning') or (kind = 'task' and to_janitor)));
create policy items_janitor_ins on items for insert with check (
  has_role(property_id, array['janitor']::member_role[]) and kind in ('report','damage','task'));
create policy items_janitor_upd on items for update using (
  has_role(property_id, array['janitor']::member_role[]) and (kind in ('damage','report') or (kind = 'task' and to_janitor)))
  with check (has_role(property_id, array['janitor']::member_role[]));
-- Mieter: nur eigene Wohnung und eigene Mietzeit
create policy items_tenant_read on items for select using (
  lives_in_property(property_id) and (
       (kind = 'notice' and unit_id is null and (hnr is null or hnr = '' or hnr = any(my_hnrs(property_id))))
    or (kind = 'cleaning')
    or (kind = 'report' and (data->>'share' = any(my_units(property_id))
                             or substr(data->>'share', 3) = any(my_hnrs(property_id)) and left(data->>'share', 2) = 'h:'))
    or (kind in ('damage','task') and unit_id = any(my_units(property_id)))
    or (kind in ('message','protocol','document','unit_log') and unit_id = any(my_units(property_id))
        and (tenancy_id is null and kind in ('document','unit_log') or tenancy_id = my_tenancy_for_unit(unit_id)))
  ));
create policy items_tenant_ins on items for insert with check (
  lives_in_property(property_id) and (
       (kind in ('damage','task') and unit_id = any(my_units(property_id)))
    or (kind = 'cleaning')
    or (kind = 'message' and tenancy_id = my_tenancy_for_unit(unit_id))));
create policy items_tenant_upd on items for update using (
  lives_in_property(property_id) and (
       kind = 'cleaning'
    or (kind = 'task' and unit_id = any(my_units(property_id)))
    or (kind = 'message' and tenancy_id = my_tenancy_for_unit(unit_id))))
  with check (lives_in_property(property_id));

alter table invites enable row level security;
create policy inv_admin on invites for all using (is_admin(property_id)) with check (is_admin(property_id));

-- ---------- Funktionen (RPC) ----------

-- Neues Konto: Liegenschaft anlegen, Ersteller wird Eigentümer bzw. Verwaltung
create function create_property(p_kind text, p_name text, p_street text, p_postcode text, p_city text,
                                p_settings jsonb, p_shared jsonb, p_member_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  insert into properties (kind, name, street, postcode, city, settings, shared, created_by)
  values (p_kind, p_name, p_street, p_postcode, p_city, coalesce(p_settings,'{}'), coalesce(p_shared,'{}'), auth.uid())
  returning id into pid;
  insert into memberships (property_id, user_id, role, name) values (pid, auth.uid(), (case when p_kind = 'eigenheim' then 'owner' else 'manager' end)::member_role, coalesce(p_member_name,''));
  insert into profiles (id, name) values (auth.uid(), coalesce(p_member_name,'')) on conflict (id) do update set name = excluded.name;
  return pid;
end $$;

-- Einladungscode einlösen (Mieter oder Hausmeister)
create function accept_code(p_code text, p_name text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare t tenancies; i invites; c text := upper(trim(p_code));
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  select * into t from tenancies where upper(code) = c and active;
  if found then
    if t.user_id is not null and t.user_id <> auth.uid() then raise exception 'Code bereits verwendet'; end if;
    update tenancies set user_id = auth.uid(), updated_at = now() where id = t.id;
    insert into profiles (id, name) values (auth.uid(), t.name) on conflict (id) do nothing;
    return jsonb_build_object('role','tenant','property_id',t.property_id,'tenancy_id',t.id);
  end if;
  select * into i from invites where upper(code) = c and used_at is null and expires_at > now();
  if found then
    insert into memberships (property_id, user_id, role, name) values (i.property_id, auth.uid(), i.role, coalesce(nullif(p_name,''), i.name))
      on conflict (property_id, user_id) do update set role = excluded.role;
    update invites set used_by = auth.uid(), used_at = now() where code = i.code;
    insert into profiles (id, name) values (auth.uid(), coalesce(nullif(p_name,''), i.name)) on conflict (id) do nothing;
    return jsonb_build_object('role', i.role::text, 'property_id', i.property_id);
  end if;
  raise exception 'Code ungültig oder abgelaufen';
end $$;

-- Zählerstand durch Mieter (schreibt in die Wohnungsdaten, sonst kein Schreibrecht)
create function add_reading(p_unit text, p_meter text, p_date date, p_value numeric, p_by text)
returns void language plpgsql security definer set search_path = public as $$
declare d jsonb; idx int;
begin
  if not (lives_in(p_unit) or is_staff((select property_id from units where id = p_unit))) then
    raise exception 'kein Zugriff'; end if;
  select data into d from units where id = p_unit for update;
  select i - 1 into idx from jsonb_array_elements(d->'meters') with ordinality as e(m, i) where m->>'id' = p_meter;
  if idx is null then raise exception 'Zähler nicht gefunden'; end if;
  d := jsonb_set(d, array['meters', idx::text, 'readings'],
        coalesce(d->'meters'->idx->'readings','[]'::jsonb) || jsonb_build_array(jsonb_build_object('d',p_date,'v',p_value,'by',p_by)));
  update units set data = d, updated_at = now() where id = p_unit;
end $$;

-- Konto löschen (DSGVO Art. 17): entfernt Mitgliedschaften und Login; Liegenschaften ohne Verwaltung werden gelöscht
create function delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from properties p where p.created_by = auth.uid()
    and not exists (select 1 from memberships m where m.property_id = p.id and m.user_id <> auth.uid() and m.role in ('owner','manager'));
  update tenancies set user_id = null where user_id = auth.uid();
  delete from memberships where user_id = auth.uid();
  delete from profiles where id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;

-- Datenexport (DSGVO Art. 15/20): alles, was der Nutzer sehen darf
create function export_my_data() returns jsonb language sql stable as $$
  select jsonb_build_object(
    'profile', (select to_jsonb(p) from profiles p where id = auth.uid()),
    'memberships', (select coalesce(jsonb_agg(m),'[]') from memberships m where user_id = auth.uid()),
    'tenancies', (select coalesce(jsonb_agg(t),'[]') from tenancies t where user_id = auth.uid()),
    'items', (select coalesce(jsonb_agg(i),'[]') from items i));
$$;

-- updated_at automatisch
create function touch() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger t_prop before update on properties for each row execute function touch();
create trigger t_units before update on units for each row execute function touch();
create trigger t_ten before update on tenancies for each row execute function touch();
create trigger t_items before update on items for each row execute function touch();

-- Mieter dürfen bei Aufgaben nur das Ergebnis setzen, nicht Titel, Frist oder Wohnung ändern
create function guard_task_update() returns trigger language plpgsql as $$
begin
  if not is_admin(old.property_id) and old.kind = 'task' then
    if new.unit_id is distinct from old.unit_id or new.property_id <> old.property_id
       or (new.data - 'status' - 'result' - 'seen' - 'shared') is distinct from (old.data - 'status' - 'result' - 'seen' - 'shared') then
      raise exception 'Nur das Ergebnis einer Aufgabe darf gemeldet werden';
    end if;
  end if;
  return new;
end $$;
create trigger t_guard_task before update on items for each row execute function guard_task_update();

-- ---------- Dateien (Fotos, Unterschriften, Pläne) ----------
insert into storage.buckets (id, name, public) values ('files', 'files', false) on conflict do nothing;
-- Pfad: <property_id>/<zufällige id>.jpg
create policy files_read on storage.objects for select using (
  bucket_id = 'files' and (is_staff((storage.foldername(name))[1]::uuid) or lives_in_property((storage.foldername(name))[1]::uuid)));
create policy files_write on storage.objects for insert with check (
  bucket_id = 'files' and (is_staff((storage.foldername(name))[1]::uuid) or lives_in_property((storage.foldername(name))[1]::uuid)));
create policy files_delete on storage.objects for delete using (
  bucket_id = 'files' and is_admin((storage.foldername(name))[1]::uuid));

-- Echtzeit-Aktualisierung für Nachrichten, Schäden und Aufgaben
alter publication supabase_realtime add table items;

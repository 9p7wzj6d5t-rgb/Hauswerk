-- Eigentümer einer WEG: eigener Zugang, sieht nur eigene Einheiten, eigene Unterlagen und Aushänge,
-- darf Schäden melden. Keine Mieterdaten, keine Finanzen anderer Eigentümer.
alter type member_role add value if not exists 'eigentuemer';
alter table memberships add column if not exists unit_ids text[] not null default '{}';
alter table invites add column if not exists unit_ids text[] not null default '{}';

create or replace function is_eig(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships m where m.property_id = p and m.user_id = auth.uid() and m.role::text = 'eigentuemer'); $$;
create or replace function my_owned_units(p uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct u), '{}') from memberships m, unnest(m.unit_ids) u
  where m.property_id = p and m.user_id = auth.uid() and m.role::text = 'eigentuemer'; $$;

alter table items drop constraint if exists items_kind_check;
alter table items add constraint items_kind_check check (kind in ('notice','message','damage','task','report','unit_log','protocol','document','cleaning','weg_doc'));

create policy items_eig_read on items for select using (
  is_eig(property_id) and (
       (kind = 'weg_doc' and (unit_id is null or unit_id = any(my_owned_units(property_id))))
    or (kind = 'notice' and unit_id is null)
    or (kind = 'damage' and (unit_id is null or unit_id = any(my_owned_units(property_id))))));
create policy items_eig_ins on items for insert with check (
  is_eig(property_id) and kind = 'damage' and (unit_id is null or unit_id = any(my_owned_units(property_id))));
create policy units_eig_read on units for select using (is_eig(property_id) and id = any(my_owned_units(property_id)));

create or replace view property_shared with (security_invoker = false) as
  select p.id, p.kind, p.name, p.street, p.postcode, p.city, p.shared, p.modules
  from properties p where is_staff(p.id) or lives_in_property(p.id) or is_eig(p.id);

create or replace function accept_code(p_code text, p_name text default '')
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
    insert into memberships (property_id, user_id, role, name, unit_ids) values (i.property_id, auth.uid(), i.role, coalesce(nullif(p_name,''), i.name), i.unit_ids)
      on conflict (property_id, user_id) do update set role = excluded.role,
        unit_ids = array(select distinct x from unnest(memberships.unit_ids || excluded.unit_ids) x);
    update invites set used_by = auth.uid(), used_at = now() where code = i.code;
    insert into profiles (id, name) values (auth.uid(), coalesce(nullif(p_name,''), i.name)) on conflict (id) do nothing;
    return jsonb_build_object('role', i.role::text, 'property_id', i.property_id);
  end if;
  raise exception 'Code ungültig oder abgelaufen';
end $$;

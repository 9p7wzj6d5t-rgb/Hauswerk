-- Rechte-Prüfung 06.12.2026: Lücken geschlossen

-- 1) Dateien: Hausmeister nur Hausdaten, Haus und Wohnungen, nie Mietverhältnis-Dateien (Verträge, Abrechnungen, Mahnungen).
--    Eigentümer einer WEG: Hausdaten und eigene Wohnungen.
create or replace function file_access(p_name text, p_write boolean) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare parts text[] := string_to_array(p_name, '/'); pid uuid; scope text;
begin
  if array_length(parts, 1) < 3 then return false; end if;
  begin pid := parts[1]::uuid; exception when others then return false; end;
  scope := parts[2];
  if is_admin(pid) then return true; end if;
  if scope = 'a' or scope like 't-%' and is_staff(pid) then return false; end if;
  if is_staff(pid) then return scope in ('s', 'h') or scope like 'u-%'; end if;
  if is_eig(pid) then return scope = 'h' or (scope like 'u-%' and substr(scope, 3) = any(my_owned_units(pid))); end if;
  if scope = 'h' then return not p_write and lives_in_property(pid); end if;
  if scope like 'u-%' then return substr(scope, 3) = any(my_units(pid)); end if;
  if scope like 't-%' then
    return exists (select 1 from tenancies t where t.id = substr(scope, 3) and t.property_id = pid and t.user_id = auth.uid());
  end if;
  return false;
end $$;

-- 2) Mieter-Nachrichten: Mieter schreiben nur als Mieter und ändern fremde Nachrichten nicht (nur "gelesen").
create or replace function guard_message() returns trigger language plpgsql as $$
begin
  if new.kind <> 'message' or is_admin(new.property_id) then return new; end if;
  if tg_op = 'INSERT' then
    if new.data->>'from' is distinct from 'tenant' and not exists (select 1 from items i where i.id = new.id) then
      raise exception 'HW_MSG: Mieter schreiben nur in eigenem Namen';
    end if;
    return new;
  end if;
  if new.data->>'text' is distinct from old.data->>'text' or new.data->>'from' is distinct from old.data->>'from'
     or new.data->>'at' is distinct from old.data->>'at' or new.unit_id is distinct from old.unit_id or new.tenancy_id is distinct from old.tenancy_id then
    raise exception 'HW_MSG: Nachrichten können nicht geändert werden';
  end if;
  return new;
end $$;
create trigger t_guard_message_ins before insert on items for each row execute function guard_message();
create trigger t_guard_message_upd before update on items for each row execute function guard_message();

-- 3) Hausmeister legt Aufgaben nur für sich selbst an, nicht für Mieter.
drop policy if exists items_janitor_ins on items;
create policy items_janitor_ins on items for insert with check (
  has_role(property_id, array['janitor']::member_role[]) and (kind in ('report','damage') or (kind = 'task' and to_janitor)));

-- 4) Zugangscodes: lang genug und Versuche begrenzt (10 Fehlversuche pro Stunde und Konto).
alter table invites add constraint invites_code_len check (length(code) >= 12) not valid;
alter table tenancies add constraint tenancies_code_len check (code is null or length(code) >= 12) not valid;
create table code_tries (user_id uuid not null, at timestamptz not null default now());
create index on code_tries (user_id, at);
alter table code_tries enable row level security; -- kein Zugriff von außen, nur über accept_code

create or replace function accept_code(p_code text, p_name text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare t tenancies; i invites; c text := upper(trim(p_code));
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  if (select count(*) from code_tries where user_id = auth.uid() and at > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('error', 'zu viele Versuche');
  end if;
  select * into t from tenancies where upper(code) = c and active;
  if found then
    if t.user_id is not null and t.user_id <> auth.uid() then
      insert into code_tries(user_id) values (auth.uid());
      return jsonb_build_object('error', 'Code bereits verwendet');
    end if;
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
  insert into code_tries(user_id) values (auth.uid());
  return jsonb_build_object('error', 'ungültig');
end $$;

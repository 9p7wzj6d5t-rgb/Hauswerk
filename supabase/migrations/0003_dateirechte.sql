-- Dateirechte je Bereich statt je Liegenschaft.
-- Pfad: <liegenschaft>/<bereich>/<datei>
--   a          nur Eigentümer und Verwaltung (Belege, Finanzen, Nebenkosten)
--   s          Verwaltung und Hausmeister (Einstellungen)
--   h          alle im Haus (Aushänge, Hausinfos)
--   u-<unit>   Verwaltung, Hausmeister und wer in der Wohnung wohnt
--   t-<mietz>  Verwaltung, Hausmeister und der Mieter dieser Mietzeit
create or replace function file_access(p_name text, p_write boolean) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare parts text[] := string_to_array(p_name, '/'); pid uuid; scope text;
begin
  if array_length(parts, 1) < 3 then return false; end if;
  begin pid := parts[1]::uuid; exception when others then return false; end;
  scope := parts[2];
  if is_admin(pid) then return true; end if;
  if scope = 'a' then return false; end if;
  -- s: Einstellungen, nur Hausmeister und Verwaltung
  if is_staff(pid) then return true; end if;
  if scope = 'h' then return not p_write and lives_in_property(pid); end if;
  if scope like 'u-%' then return substr(scope, 3) = any(my_units(pid)); end if;
  if scope like 't-%' then
    return exists (select 1 from tenancies t where t.id = substr(scope, 3) and t.property_id = pid and t.user_id = auth.uid());
  end if;
  return false;
end $$;

drop policy if exists files_read on storage.objects;
drop policy if exists files_write on storage.objects;
drop policy if exists files_delete on storage.objects;
create policy files_read on storage.objects for select using (bucket_id = 'files' and file_access(name, false));
create policy files_write on storage.objects for insert with check (bucket_id = 'files' and file_access(name, true));
create policy files_delete on storage.objects for delete using (bucket_id = 'files' and is_admin((string_to_array(name, '/'))[1]::uuid));

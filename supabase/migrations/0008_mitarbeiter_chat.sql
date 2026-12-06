-- Chat zwischen Verwaltung und jedem einzelnen Mitarbeiter (Hausmeister).
-- Ein Gespräch gehört genau einem Mitarbeiter: data->>'staff' ist seine Nutzer-ID.
-- Verwaltung (owner/manager) liest alles über items_admin. Ein Hausmeister liest und schreibt nur sein eigenes Gespräch,
-- nie das eines anderen Mitarbeiters und nie Mieter-Nachrichten.
alter table items drop constraint if exists items_kind_check;
alter table items add constraint items_kind_check check (kind in ('notice','message','damage','task','report','unit_log','protocol','document','cleaning','weg_doc','staff_msg'));

create policy items_staffmsg_read on items for select using (
  kind = 'staff_msg' and has_role(property_id, array['janitor']::member_role[]) and data->>'staff' = auth.uid()::text);
create policy items_staffmsg_ins on items for insert with check (
  kind = 'staff_msg' and has_role(property_id, array['janitor']::member_role[]) and data->>'staff' = auth.uid()::text);
-- nur zum Markieren als gelesen; Text und Absender bleiben (Trigger unten)
create policy items_staffmsg_upd on items for update using (
  kind = 'staff_msg' and has_role(property_id, array['janitor']::member_role[]) and data->>'staff' = auth.uid()::text)
  with check (kind = 'staff_msg' and data->>'staff' = auth.uid()::text);

-- Absender muss bei neuen Nachrichten der Mitarbeiter selbst sein. Bestehende Zeilen kommen beim Speichern
-- als upsert erneut an; die prüft der Update-Teil unten.
create function guard_staff_msg_ins() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'staff_msg' and not is_admin(new.property_id) and new.data->>'by' is distinct from auth.uid()::text
     and not exists (select 1 from items i where i.id = new.id) then
    raise exception 'HW_STAFF_MSG: Absender stimmt nicht';
  end if;
  return new;
end $$;
create trigger t_guard_staff_msg_ins before insert on items for each row execute function guard_staff_msg_ins();

create function guard_staff_msg() returns trigger language plpgsql as $$
begin
  if old.kind = 'staff_msg' and not is_admin(old.property_id) then
    if new.data->>'text' is distinct from old.data->>'text' or new.data->>'by' is distinct from old.data->>'by'
       or new.data->>'staff' is distinct from old.data->>'staff' or new.kind <> old.kind then
      raise exception 'HW_STAFF_MSG: Nachrichten können nicht geändert werden';
    end if;
  end if;
  return new;
end $$;
create trigger t_guard_staff_msg before update on items for each row execute function guard_staff_msg();

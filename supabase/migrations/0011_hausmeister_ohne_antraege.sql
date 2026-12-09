-- Hausmeister sieht keine Anträge der Mieter (Bescheinigungen, Balkonkraftwerk).
-- Sie liegen technisch bei den Meldungen (kind 'damage'), enthalten aber persönliche Angaben
-- (zum Beispiel "für das Jobcenter") und gehen nur Mieter und Verwaltung etwas an.
drop policy if exists items_janitor_read on items;
create policy items_janitor_read on items for select using (
  has_role(property_id, array['janitor']::member_role[])
  and (kind in ('notice','report','cleaning')
       or (kind = 'damage' and coalesce(data->>'kind','') not in ('cert','bkw'))
       or (kind = 'task' and to_janitor)));
drop policy if exists items_janitor_upd on items;
create policy items_janitor_upd on items for update using (
  has_role(property_id, array['janitor']::member_role[])
  and ((kind = 'damage' and coalesce(data->>'kind','') not in ('cert','bkw')) or kind = 'report' or (kind = 'task' and to_janitor)))
  with check (has_role(property_id, array['janitor']::member_role[]) and coalesce(data->>'kind','') not in ('cert','bkw'));

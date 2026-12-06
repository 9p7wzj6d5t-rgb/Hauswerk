-- Hausmeister sieht von Mietverhältnissen nur Name, Telefon und Zeitraum:
-- keine Miete, keine Kaution, keine E-Mail und vor allem keinen Zugangscode des Mieters.
drop policy if exists ten_staff_read on tenancies;
create policy ten_admin_read on tenancies for select using (is_admin(property_id) or user_id = auth.uid());

create or replace view tenancy_staff with (security_invoker = false) as
  select t.id, t.property_id, t.unit_id, t.name, t.phone, t.active, t.starts_on, t.ends_on,
         (t.user_id is not null) as linked,
         jsonb_build_object('ghost', coalesce(t.data->'ghost', 'false'::jsonb), 'deleted', coalesce(t.data->'deleted', 'false'::jsonb), 'out', coalesce(t.data->'out', '""'::jsonb)) as data
  from tenancies t where is_staff(t.property_id);
grant select on tenancy_staff to authenticated;

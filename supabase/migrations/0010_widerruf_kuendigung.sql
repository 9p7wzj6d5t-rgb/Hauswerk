-- Widerrufsbutton (§ 356a BGB, ab 19.06.2026) und Kündigungsbutton (§ 312k BGB) ohne Anmeldung.
-- Eingänge speichert nur die Funktion; lesen darf sie nur der Betreiber.
create table contract_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('widerruf','kuendigung')),
  name text not null, email text not null, contract text not null default '', note text not null default '',
  when_wanted text, user_id uuid, created_at timestamptz not null default now(), confirmed_at timestamptz, done_at timestamptz
);
alter table contract_requests enable row level security;
create policy cr_operator on contract_requests for select using (is_operator());

create or replace function contract_request(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r contract_requests;
begin
  if coalesce(p->>'kind','') not in ('widerruf','kuendigung') or length(trim(coalesce(p->>'name',''))) = 0
     or coalesce(p->>'email','') !~ '.+@.+\..+' then raise exception 'unvollständig'; end if;
  -- einfache Bremse gegen Massen-Einsendungen
  if (select count(*) from contract_requests where email = p->>'email' and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'zu viele Anfragen'; end if;
  insert into contract_requests(kind, name, email, contract, note, when_wanted, user_id)
    values (p->>'kind', left(p->>'name', 200), left(p->>'email', 200), left(coalesce(p->>'contract',''), 300), left(coalesce(p->>'note',''), 2000), left(p->>'when_wanted', 40), auth.uid())
    returning * into r;
  return jsonb_build_object('id', r.id, 'at', r.created_at);
end $$;
grant execute on function contract_request(jsonb) to anon, authenticated;

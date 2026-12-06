-- Abo über Stripe: Zuordnung von Kunde und Abo zur Liegenschaft
alter table properties add column if not exists stripe_customer text;
alter table properties add column if not exists stripe_subscription text;
create index if not exists properties_stripe_sub on properties (stripe_subscription);
-- Nur der Server (Webhook mit Service-Schlüssel) ändert plan, plan_until und die Stripe-Felder.
create or replace function guard_plan() returns trigger language plpgsql as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and (new.plan is distinct from old.plan or new.plan_until is distinct from old.plan_until
          or new.stripe_customer is distinct from old.stripe_customer or new.stripe_subscription is distinct from old.stripe_subscription) then
    raise exception 'Abo-Daten können nur vom Server geändert werden';
  end if;
  return new;
end $$;
create trigger t_guard_plan before update on properties for each row execute function guard_plan();

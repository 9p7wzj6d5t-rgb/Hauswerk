// Supabase Edge Function: nimmt Zahlungsereignisse von Stripe entgegen und schaltet das Abo frei.
// Einrichten: supabase functions deploy stripe-webhook --no-verify-jwt
// Geheimnisse: supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_... STRIPE_SECRET_KEY=sk_live_...
import Stripe from "npm:stripe@17";
import { createClient } from "npm:@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, { httpClient: Stripe.createFetchHttpClient() });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

Deno.serve(async (req) => {
  const sig = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(await req.text(), sig, Deno.env.get("STRIPE_WEBHOOK_SECRET")!, undefined, Stripe.createSubtleCryptoProvider());
  } catch (e) {
    return new Response("Signatur ungültig", { status: 400 });
  }
  const until = (ts?: number | null) => (ts ? new Date(ts * 1000).toISOString().slice(0, 10) : null);
  // Bezahlte Wohnungen = Menge im Abo; Module aus den Metadaten des Preises (z. B. modules = "uebergabe,hausmeister"), sonst alle
  const extra = (sub: Stripe.Subscription) => {
    // Mehrere Posten möglich (z. B. Basis + WEG-Modul): Module zusammenführen, Wohnungen = größte Menge
    const items = sub.items.data;
    const mods = [...new Set(items.flatMap((it) => String(it?.price?.metadata?.modules ?? "").split(",").map((x) => x.trim()).filter(Boolean)))];
    const all = items.some((it) => !String(it?.price?.metadata?.modules ?? "").trim());
    return { plan_units: Math.max(0, ...items.map((it) => it?.quantity ?? 0)), ...(all ? { modules: null } : mods.length ? { modules: mods } : {}) };
  };
  if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session;
    const pid = s.client_reference_id;
    if (pid && s.subscription) {
      const sub = await stripe.subscriptions.retrieve(String(s.subscription));
      await db.from("properties").update({ plan: "paid", plan_until: until(sub.items.data[0]?.current_period_end), stripe_customer: String(s.customer), stripe_subscription: sub.id, ...extra(sub) }).eq("id", pid);
    }
  }
  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const sub = event.data.object as Stripe.Subscription;
    const active = event.type === "customer.subscription.updated" && ["active", "trialing", "past_due"].includes(sub.status);
    await db.from("properties").update({ plan: active ? "paid" : "free", plan_until: until(sub.items.data[0]?.current_period_end), ...extra(sub) }).eq("stripe_subscription", sub.id);
  }
  return new Response("ok");
});

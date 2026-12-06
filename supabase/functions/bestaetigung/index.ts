// Supabase Edge Function: schickt die gesetzlich nötige Eingangsbestätigung für Kündigung (§ 312k Abs. 4 BGB)
// und Widerruf (§ 356a BGB) per E-Mail, sobald ein Eintrag in contract_requests angelegt wurde.
// Aufruf: vertrag.html nach erfolgreichem Absenden mit { id }. Jede Bestätigung geht höchstens einmal raus
// (confirmed_at), nur für Einträge der letzten 30 Minuten; ohne die ID (UUID) lässt sich nichts auslösen.
// Einrichten: supabase secrets set RESEND_API_KEY=… MAIL_FROM="Hauswerk <bestaetigung@deine-domain.de>" OPERATOR_MAIL=…
//             supabase functions deploy bestaetigung --no-verify-jwt
// Ohne RESEND_API_KEY wird nichts gesendet (Antwort sent:false); dann muss der Betreiber die Bestätigung selbst schicken.
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
const berlin = (iso: string) => new Date(iso).toLocaleString("de-DE", { timeZone: "Europe/Berlin", dateStyle: "medium", timeStyle: "short" });

export function mailFor(r: { kind: string; name: string; contract: string; note: string; when_wanted: string | null; created_at: string }, app = "Hauswerk") {
  const k = r.kind === "widerruf";
  const subject = k ? `Eingangsbestätigung Ihres Widerrufs (${app})` : `Eingangsbestätigung Ihrer Kündigung (${app})`;
  const lines = [
    `Guten Tag ${r.name},`,
    "",
    k ? "wir haben Ihren Widerruf erhalten." : "wir haben Ihre Kündigung erhalten.",
    `Eingang: ${berlin(r.created_at)} Uhr`,
    r.contract ? `Vertrag: ${r.contract}` : "",
    k ? "" : `Art: ${r.when_wanted === "ausserordentlich" ? "außerordentliche Kündigung" : "Kündigung zum nächstmöglichen Zeitpunkt"}`,
    r.note ? `Ihre Nachricht: ${r.note}` : "",
    "",
    k ? "Bereits gezahlte Beträge erstatten wir innerhalb von 14 Tagen über das ursprüngliche Zahlungsmittel."
      : "Wir bestätigen Ihnen das genaue Vertragsende gesondert, falls es vom gewünschten Zeitpunkt abweicht. Im Voraus bezahlte Beträge für die Zeit danach erstatten wir anteilig.",
    "",
    "Diese E-Mail dient als Bestätigung in Textform. Bitte bewahren Sie sie auf.",
    "",
    `Ihr ${app}-Team`,
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "");
  const text = lines.join("\n");
  const html = `<div style="font:15px/1.6 -apple-system,Segoe UI,sans-serif;color:#111">${lines.map((l) => (l ? `<p style="margin:0 0 6px">${esc(l)}</p>` : "<br>")).join("")}</div>`;
  return { subject, text, html };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const { id } = await req.json();
    if (!/^[0-9a-f-]{36}$/i.test(String(id))) return json({ error: "ungültig" }, 400);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: r } = await db.from("contract_requests").select("*").eq("id", id).maybeSingle();
    if (!r) return json({ error: "nicht gefunden" }, 404);
    if (r.confirmed_at) return json({ sent: true, already: true });
    if (Date.now() - Date.parse(r.created_at) > 30 * 60 * 1000) return json({ error: "zu alt" }, 410);
    const key = Deno.env.get("RESEND_API_KEY"), from = Deno.env.get("MAIL_FROM"), app = Deno.env.get("APP_NAME") || "Hauswerk";
    if (!key || !from) return json({ sent: false });
    const m = mailFor(r, app);
    const op = Deno.env.get("OPERATOR_MAIL");
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [r.email], ...(op ? { bcc: [op] } : {}), subject: m.subject, text: m.text, html: m.html }),
    });
    if (!res.ok) return json({ sent: false, error: `Mail-Dienst antwortet mit ${res.status}` }, 502);
    await db.from("contract_requests").update({ confirmed_at: new Date().toISOString() }).eq("id", id).is("confirmed_at", null);
    return json({ sent: true });
  } catch (_e) {
    return json({ error: "Fehler" }, 500);
  }
});

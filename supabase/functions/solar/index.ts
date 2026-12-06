// Supabase Edge Function: holt Monatswerte einer Solaranlage beim Hersteller (zurzeit SolarEdge).
// Nötig, weil die Hersteller-Schnittstellen keine Aufrufe direkt aus dem Browser erlauben.
// Einrichten: supabase functions deploy solar   (Anmeldung des Nutzers wird geprüft)
// Es werden nur feste Hersteller-Adressen aufgerufen; der Schlüssel wird nicht gespeichert oder protokolliert.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const { vendor, site, key, year } = await req.json();
    if (vendor !== "solaredge") return json({ error: "Hersteller wird noch nicht unterstützt." }, 400);
    if (!/^\d{1,12}$/.test(String(site)) || !/^[A-Za-z0-9]{8,64}$/.test(String(key)) || !/^20\d\d$/.test(String(year))) return json({ error: "Anlagen-ID oder Schlüssel ungültig." }, 400);
    const u = new URL(`https://monitoringapi.solaredge.com/site/${site}/energyDetails`);
    u.searchParams.set("meters", "PRODUCTION,CONSUMPTION,FEEDIN,PURCHASED,SELFCONSUMPTION");
    u.searchParams.set("timeUnit", "MONTH");
    u.searchParams.set("startTime", `${year}-01-01 00:00:00`);
    u.searchParams.set("endTime", `${year}-12-31 23:59:59`);
    u.searchParams.set("api_key", String(key));
    const r = await fetch(u);
    if (r.status === 403) return json({ error: "SolarEdge lehnt den Schlüssel ab." }, 400);
    if (r.status === 429) return json({ error: "Zu viele Abrufe heute (SolarEdge erlaubt 300 am Tag)." }, 429);
    if (!r.ok) return json({ error: `SolarEdge antwortet mit ${r.status}.` }, 502);
    const d = await r.json();
    const map: Record<string, string> = { Production: "prod", Consumption: "cons", FeedIn: "feed", Purchased: "buy", SelfConsumption: "self" };
    const f = d?.energyDetails?.unit === "kWh" ? 1 : d?.energyDetails?.unit === "MWh" ? 1000 : 0.001;
    const months: Record<string, Record<string, number>> = {};
    for (const m of d?.energyDetails?.meters ?? []) {
      const k = map[m.type]; if (!k) continue;
      for (const v of m.values ?? []) { if (v.value == null) continue; const ym = String(v.date).slice(0, 7); (months[ym] ??= {})[k] = Number(v.value) * f; }
    }
    return json({ months });
  } catch (e) { return json({ error: String((e as Error).message || e) }, 500); }
});

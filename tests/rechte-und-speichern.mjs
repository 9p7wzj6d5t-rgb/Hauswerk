// End-to-End-Test: backend.js gegen echtes Postgres mit den Supabase-Rechten (RLS).
// Ein kleiner Nachbau des Supabase-Clients führt jede Anfrage als Rolle "authenticated" mit der Nutzer-ID aus.
import pg from "pg";
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1184, (v) => new Date(v).toISOString());
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
globalThis.location = { origin: "http://localhost", pathname: "/" };
const BE = await import(new URL(process.argv[2] || '../src/backend.js', import.meta.url).href);
const pool = new pg.Pool({ host: "127.0.0.1", user: "postgres", password: "test", database: "hw" });
let UID = null;
async function q(sql, params) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("set local role authenticated");
    await c.query("select set_config('request.jwt.claim.sub', $1, true)", [UID || ""]);
    const r = await c.query(sql, params);
    await c.query("commit");
    return { data: r.rows, error: null };
  } catch (e) { await c.query("rollback"); return { data: null, error: { message: e.message } }; } finally { c.release(); }
}
const ident = (s) => '"' + s.replace(/"/g, "") + '"';
const JSONCOLS = new Set(["data", "settings", "shared"]);
const val = (k, v) => (JSONCOLS.has(k) ? JSON.stringify(v) : v);
function from(table) {
  const st = { op: "select", where: [], order: [], single: false, body: null };
  const api = {
    select() { return api; }, eq(c, v) { st.where.push([c, "=", v]); return api; }, in(c, v) { st.where.push([c, "in", v]); return api; },
    order(c) { st.order.push(c); return api; }, single() { st.single = true; return api; },
    update(o) { st.op = "update"; st.body = o; return api; }, upsert(rows) { st.op = "upsert"; st.body = rows; return api; },
    insert(o) { st.op = "insert"; st.body = o; return api; }, delete() { st.op = "delete"; return api; },
    then(res, rej) { return run().then(res, rej); },
  };
  async function run() {
    const params = []; const P = (v) => { params.push(v); return "$" + params.length; };
    const W = () => (st.where.length ? " where " + st.where.map(([c, op, v]) => (op === "in" ? `${ident(c)} = any(${P(v)})` : `${ident(c)} = ${P(v)}`)).join(" and ") : "");
    let sql;
    if (st.op === "select") sql = `select * from ${ident(table)}${W()}${st.order.length ? " order by " + st.order.map(ident).join(",") : ""}`;
    if (st.op === "delete") sql = `delete from ${ident(table)}${W()}`;
    if (st.op === "update") { const ks = Object.keys(st.body).filter((k) => st.body[k] !== undefined); sql = `update ${ident(table)} set ${ks.map((k) => `${ident(k)} = ${P(val(k, st.body[k]))}`).join(",")}${W()}`; }
    if (st.op === "insert" || st.op === "upsert") {
      const rows = Array.isArray(st.body) ? st.body : [st.body];
      if (!rows.length) return { data: [], error: null };
      const ks = Object.keys(rows[0]);
      sql = `insert into ${ident(table)} (${ks.map(ident).join(",")}) values ${rows.map((r) => "(" + ks.map((k) => P(val(k, r[k]))).join(",") + ")").join(",")}`;
      const pk = ks.includes("id") ? "id" : ks[0];
      if (st.op === "upsert") sql += ` on conflict (${ident(pk)}) do update set ${ks.filter((k) => k !== pk).map((k) => `${ident(k)} = excluded.${ident(k)}`).join(",")}`;
    }
    const r = await q(sql, params);
    if (r.error) { if (process.env.DBG) console.log('SQLFEHLER', table, st.op, JSON.stringify(st.body).slice(0,1500)); return r; }
    if (st.single) return r.data.length === 1 ? { data: r.data[0], error: null } : { data: null, error: { message: "not single: " + r.data.length } };
    return r;
  }
  return api;
}
async function rpc(name, args) {
  const ks = Object.keys(args || {});
  const r = await q(`select ${ident(name)}(${ks.map((k, i) => `${k} => $${i + 1}`).join(",")}) as r`, ks.map((k) => (typeof args[k] === "object" && args[k] !== null ? JSON.stringify(args[k]) : args[k])));
  return r.error ? r : { data: r.data[0].r, error: null };
}
const users = { L: "11111111-1111-1111-1111-111111111111", T: "22222222-2222-2222-2222-222222222222", J: "44444444-4444-4444-4444-444444444444" };
const client = {
  from, rpc,
  auth: { async getSession() { return { data: { session: UID ? { user: { id: UID, email: "x@y.de", user_metadata: { name: "Test" } } } : null } }; }, async signOut() {} },
  storage: { from: () => ({
    async upload(path) { const r = await q("insert into storage.objects(bucket_id, name) values ('files', $1)", [path]); return { error: r.error }; },
    async createSignedUrls(ps) { const r = await q("select name from storage.objects where bucket_id = 'files' and name = any($1)", [ps]); const ok = new Set((r.data || []).map((x) => x.name)); return { data: ps.map((p) => ({ path: p, signedUrl: ok.has(p) ? "https://signed/" + p : null, error: ok.has(p) ? null : "not found" })) }; },
    async list(prefix) { const r = await q("select name from storage.objects where bucket_id = 'files' and name like $1", [prefix + "%"]); return { data: (r.data || []).map((x) => ({ name: x.name })), error: r.error }; } }) },
  channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {},
};
BE._useClient(client);
const ok = (c, m) => { console.log((c ? "OK   " : "FEHL ") + m); if (!c) process.exitCode = 1; };
let lastErr = null; BE.onError((e) => { lastErr = e; console.log("SPEICHERFEHLER:", e.message); });

// 1) Vermieter richtet Haus ein
UID = users.L; await BE.currentUser();
const mkUnit = (id, h, l) => ({ id, hnr: h, name: `Nr. ${h}, ${l}`, size: 60, rooms: 2, floor: "Erdgeschoss", tenant: null, lease: null, meters: [], circuits: [], devices: [], docs: [], tenancies: [] });
let S = { v: 7, house: { name: "Testanlage", street: "Lindenstraße", postcode: "12345", town: "Musterstadt", city: "12345 Musterstadt" }, units: [mkUnit("a1", "2", "EG links"), mkUnit("a2", "2", "EG rechts"), mkUnit("a3", "4", "EG")], tenants: [], houseMeters: [], notices: [], messages: [], damages: [], assign: [], reports: [], unitLog: [], protocols: [],
  cleaning: { areas: ["Treppenhaus"], rhythm: 1, overrides: {}, done: {}, swaps: [] }, waste: BE.defaults.waste(), crafts: [{ id: "c1", trade: "Elektro", company: "Elektro X", phone: "1", emergency: "2" }], market: [], emerg: BE.defaults.emerg(), janitor: { name: "Becker", company: "", phone: "" }, home: BE.defaults.home({}), session: { role: "landlord", live: true } };
S.emerg.tenantCraft = { c1: true };
await BE.createProperty("vermietung", { name: "Testanlage", street: "Lindenstraße", postcode: "12345", city: "Musterstadt", memberName: "HV" }, S);
ok(!lastErr, "Haus angelegt");
let r = await BE.load(); S = r.S;
ok(S.units.length === 3 && S.role === "landlord" && S.house.street === "Lindenstraße", "Vermieter lädt 3 Wohnungen, Straße stimmt");
// Mieter anlegen wie in der App
const u = S.units.find((x) => x.id === "a1");
const t = { id: "ten1", name: "Familie Schmidt", email: "s@x.de", phone: "", unit: "a1", code: "HW-TEST-0001", active: true };
S.tenants.push(t); u.tenant = t.id; u.lease = { cold: 600, nk: 150, deposit: 1800, start: "2025-01-01", notice: "3 Monate", type: "Standard" };
u.tenancies.push({ tenant: t.id, name: t.name, from: "2025-01-01", to: "" });
u.tenancies.unshift({ tenant: null, name: "Herr Vogel", from: "2019-01-01", to: "2024-12-31", lease: { cold: 500, nk: 120 } });
u.meters.push({ id: "mm1", type: "Strom", no: "Z1", unit: "kWh", price: 0.34, readings: [{ d: "2026-01-01", v: 100, by: "Erst" }] });
u.docs.push({ t: "Mietvertrag", d: "2025-01-01", scope: "tenancy", file: "data:text/plain;base64,SGFsbG8=" });
u.docs.push({ t: "Hausordnung", d: "2025-01-01", scope: "unit" });
S.unitLog.push({ id: "log1", unit: "a1", date: "2024-12-31", kind: "Übergabe", title: "Auszug Herr Vogel", text: "", by: "Vermieter" });
S.unitLog.push({ id: "log2", unit: "a1", date: "2025-03-01", kind: "Reparatur", title: "Heizkörper", text: "", by: "Firma" });
S.notices.push({ id: "no1", title: "Wasser aus", body: "Mo", date: "", hnr: "", at: Date.now() });
S.notices.push({ id: "no2", title: "Nur Nr. 4", body: "x", date: "", hnr: "4", at: Date.now() });
S.messages.push({ id: "ms1", unit: "a1", from: "landlord", text: "Willkommen", at: Date.now(), unreadT: true });
S.assign.push({ id: "as1", title: "Rauchmelder testen", unit: "a1", due: "2026-12-20", repeat: 12, proof: true, items: ["a", "b"], status: "offen", note: "", at: Date.now() });
S.assign.push({ id: "as2", title: "Heizraum", to: "janitor", unit: null, due: "2026-12-20", repeat: 1, items: ["x"], status: "offen", at: Date.now() });
S.damages.push({ id: "dm2", unit: "a2", title: "Fremder Schaden", desc: "", area: "Bad", urgency: "normal", status: "gemeldet", at: Date.now(), craft: "", log: [] });
await BE.save(S);
ok(!lastErr, "Mieter, Zähler, Dokumente, Aushänge, Aufgaben gespeichert");
r = await BE.load(); S = r.S;
const u1 = S.units.find((x) => x.id === "a1");
ok(S.tenants.length === 1 && u1.tenant === "ten1" && u1.lease.cold === 600, "Mieter und Miete nach Neuladen da");
ok(u1.tenancies.length === 2 && u1.tenancies.some((x) => x.name === "Herr Vogel" && !x.tenant), "Vormieter bleibt in der Akte");
ok(u1.docs.length === 2 && u1.docs.find((d) => d.t === "Mietvertrag").file.startsWith("https://signed/"), "Datei hochgeladen und als Link geladen");
ok(S.cleaning.roster && S.cleaning.roster["2"].length === 1, "Putzplan-Liste für Mieter erzeugt");

// 2) Mieter löst Code ein
UID = users.T; await BE.currentUser();
await BE.acceptCode("hw-test-0001", "Schmidt");
r = await BE.load(); let T = r.S;
ok(T.role === "tenant" && T.tenantView === "ten1", "Mieter angemeldet, richtige Mietpartei");
const tu = T.units.find((x) => x.id === "a1");
ok(tu && !tu.pseudo && tu.meters.length === 1, "Mieter sieht eigene Wohnung mit Zähler");
ok(T.units.filter((x) => !x.pseudo).length === 1, "Mieter sieht keine fremden Wohnungsdaten");
ok(T.notices.length === 1 && T.notices[0].id === "no1", "Mieter sieht nur Aushänge seines Hauses");
ok(T.unitLog.map((x) => x.id).join() === "log2", "Mieter sieht nicht den Auszug des Vormieters");
ok(T.damages.length === 0 && T.messages.length === 1 && T.assign.length === 1, "Mieter sieht nur eigene Schäden, Nachrichten, Aufgaben");
ok(tu.docs.length === 2, "Mieter sieht Mietvertrag und Hausordnung");
ok(T.crafts.length === 1 && T.emerg.general.length === 3, "Mieter sieht freigegebene Notdienste");
// Mieter schreibt
T.messages.push({ id: "ms2", unit: "a1", from: "tenant", text: "Hahn tropft", at: Date.now(), unread: true });
T.messages[0].unreadT = false;
T.damages.unshift({ id: "dm1", unit: "a1", title: "Hahn tropft", desc: "", area: "Bad", urgency: "normal", status: "gemeldet", at: Date.now(), craft: "", photo: "data:image/jpeg;base64,/9j/AA==", log: [{ s: "gemeldet", at: Date.now() }] });
tu.meters[0].readings.push({ d: "2026-12-06", v: 250, by: "Schmidt (von Hand)" });
T.cleaning.done["2026-12-07|0|2"] = true;
const a = T.assign[0]; a.status = "erledigt"; a.result = { at: Date.now(), checks: { 0: "ok", 1: "ok" }, text: "", photo: "" };
T.assign.push({ ...a, id: "as1b", due: "2027-12-20", status: "offen", result: null, prev: "as1" });
lastErr = null; await BE.save(T);
ok(!lastErr, "Mieter speichert Nachricht, Schaden mit Foto, Zählerstand, Putzdienst, Aufgabe");

// 3) Vermieter sieht die Änderungen
UID = users.L; await BE.currentUser();
r = await BE.load(); S = r.S;
ok(S.messages.length === 2 && S.damages.some((d) => d.id === "dm1" && d.photo.startsWith("https://signed/")), "Vermieter sieht Nachricht und Schaden mit Foto");
ok(S.units.find((x) => x.id === "a1").meters[0].readings.length === 2, "Vermieter sieht neuen Zählerstand");
ok(S.cleaning.done["2026-12-07|0|2"] === true, "Putzdienst erledigt kommt an");
ok(S.assign.find((x) => x.id === "as1").status === "erledigt" && S.assign.some((x) => x.id === "as1b"), "Aufgabe erledigt und Folgeaufgabe angelegt");

// 4) Hausmeister
const inv = await BE.createInvite("janitor", "Becker");
UID = users.J; await BE.currentUser();
await BE.acceptCode(inv, "Becker");
r = await BE.load(); const J = r.S;
ok(J.role === "janitor" && J.assign.length === 1 && J.assign[0].id === "as2", "Hausmeister sieht nur seine Aufgabe");
J.reports.unshift({ id: "rp1", at: Date.now(), kind: "Rundgang", title: "Rundgang", text: "ok", min: 30, material: "", photo: "" });
J.assign[0].status = "erledigt"; J.assign[0].result = { at: Date.now(), checks: { 0: "ok" }, min: 20 };
lastErr = null; await BE.save(J); ok(!lastErr, "Hausmeister speichert Bericht und erledigte Aufgabe");

// 5) Vermieter löscht und ändert
UID = users.L; await BE.currentUser();
r = await BE.load(); S = r.S;
ok(S.reports.length === 1, "Vermieter sieht Hausmeister-Bericht");
S.notices = S.notices.filter((n) => n.id !== "no2");
S.units = S.units.filter((x) => x.id !== "a3");
S.house.name = "Neuer Name";
lastErr = null; await BE.save(S);
r = await BE.load(); S = r.S;
ok(!lastErr && S.notices.length === 1 && S.units.length === 2 && S.house.name === "Neuer Name", "Löschen und Umbenennen gespeichert");
// zweites Speichern ohne Änderung schreibt nichts
lastErr = null; await BE.save(S); ok(!lastErr, "Speichern ohne Änderung ohne Fehler");

// 6) Finanzen und Nebenkosten bleiben beim Vermieter
S.fin = { tx: [{ id: "f1", d: "2025-01-03", amt: 780, name: "Schmidt", type: "rent", tax: "inc_rent" }, { id: "f2", d: "2025-02-01", amt: -80, name: "Beleg", type: "cost", kind: "Sonstiges", tax: "wk_other", file: "data:image/png;base64,iVBORw0KGgo=" }], rules: {}, cfg: { skr: "03", afa: { 2025: 1200 } } };
S.nk = { periods: { "2025|2": { from: "2025-01-01", to: "2025-12-31", costs: [{ kind: "Grundsteuer", amount: 900, key: "area" }], persons: {}, varShare: 70, sent: {} } } };
lastErr = null; await BE.save(S); r = await BE.load(); S = r.S;
ok(!lastErr && S.fin.tx.length === 2 && S.fin.tx[1].file.startsWith("https://signed/") && S.fin.cfg.afa["2025"] === 1200 && S.nk.periods["2025|2"].costs.length === 1, "Vermieter speichert Finanzen und Nebenkosten");
UID = users.T; await BE.currentUser();
const leak = await q("select settings from properties");
ok(!JSON.stringify(leak.data || []).includes("Schmidt") && !JSON.stringify(leak.data || []).includes("Grundsteuer"), "Mieter sieht keine Finanzen und keine Nebenkosten-Rohdaten");
const leak2 = await q("select * from property_shared");
const files = (await q("select name from storage.objects")).data || [];
ok(files.length > 0 && files.every((f) => !f.name.includes("/a/")), "Mieter sieht keine Belege oder Dateien der Verwaltung (" + files.length + " Dateien sichtbar)");
const fake = await q("insert into storage.objects(bucket_id, name) values ('files', $1)", [files[0]?.name.split("/")[0] + "/a/hack.png"]);
ok(!!fake.error, "Mieter kann nicht in den Verwaltungsbereich hochladen");
ok(!JSON.stringify(leak2.data || []).includes("inc_rent"), "Auch die geteilte Hausansicht enthält keine Finanzen");

// 7) Hausmeister sieht keine Verwaltungsdaten
UID = users.J; await BE.currentUser();
const jAdm = await q("select data from property_admin");
const jSet = await q("select settings::text as s from properties");
ok((jAdm.data || []).length === 0 && !(jSet.data || []).some((r) => r.s.includes("inc_rent")), "Hausmeister sieht keine Finanzen und Nebenkosten");
const jTen = await q("select data::text as d, code from tenancies");
ok((jTen.data || []).length === 0, "Hausmeister liest die Mietverhältnisse nicht direkt (keine Miete, keine Zugangscodes)");
const jView = await q("select * from tenancy_staff");
ok((jView.data || []).length >= 1 && !("code" in jView.data[0]) && !JSON.stringify(jView.data).includes("cold"), "Hausmeister sieht nur Name, Telefon und Zeitraum");
r = await BE.load();
ok(r.S.role === "janitor" && r.S.tenants.length >= 1 && r.S.tenants.every((x) => !x.code && !x.email) && r.S.units.every((u) => !u.lease), "Hausmeister-App lädt Mieter ohne Miete, Code und E-Mail");

// 8) Abo-Grenze: nach der Testzeit nur 1 Wohnung ohne Abo
const pidRow = (await pool.query("select id from properties limit 1")).rows[0];
await pool.query("update properties set created_at = now() - interval '40 days' where id = $1", [pidRow.id]);
UID = users.L; await BE.currentUser();
r = await BE.load(); S = r.S;
const cnt = S.units.length;
S.units.push({ id: "a9", hnr: "1", name: "Nr. 1, Neu", size: 50, rooms: 2, floor: "", tenant: null, lease: null, meters: [], circuits: [], devices: [], docs: [], tenancies: [] });
lastErr = null; await BE.save(S);
ok(cnt >= 1 && !!lastErr && String(lastErr.message || lastErr).includes("HW_PLAN_LIMIT"), "Ohne Abo keine weitere Wohnung nach der Testzeit");
const pi = await BE.planInfo();
ok(pi && pi.allows === 1, "App kennt die Grenze (1 Wohnung)");
const hack = await q("update properties set plan = 'paid', plan_units = 99, modules = null where id = $1", [pidRow.id]);
ok(!!hack.error, "Vermieter kann sein Abo nicht selbst freischalten");

// 9) Betreiber schaltet Abo und Module frei
await pool.query("insert into operators(user_id) values ($1) on conflict do nothing", [users.L]);
const set = await q("select op_set($1, array['uebergabe','zaehler'], 'paid', null, 5)", [pidRow.id]);
await pool.query("delete from operators where user_id = $1", [users.L]);
ok(!set.error, "Betreiber setzt Tarif und Module");
r = await BE.load(); S = r.S;
ok(Array.isArray(S.modules) && S.modules.join() === "uebergabe,zaehler", "App sieht gebuchte Module");
S.units = S.units.filter((u) => u.id !== "a9"); S.units.push({ id: "a9", hnr: "1", name: "Nr. 1, Neu", size: 50, rooms: 2, floor: "", tenant: null, lease: null, meters: [], circuits: [], devices: [], docs: [], tenancies: [] });
lastErr = null; await BE.save(S);
ok(!lastErr, "Mit Abo weitere Wohnung möglich");
const noop = await q("select op_list()");
ok(!!noop.error, "Normale Nutzer sehen die Kundenliste nicht");
UID = users.T; await BE.currentUser();
r = await BE.load(); 
ok(Array.isArray(r.S.modules) && r.S.modules.includes("zaehler"), "Mieter-App kennt die Module");
// 10) Mieter: Balkonkraftwerk-Antrag und Erinnerung; Vermieter: Genehmigung und Kaution
T = r.S;
T.damages.unshift({ id: "bkw1", kind: "bkw", unit: "a1", title: "Antrag Balkonkraftwerk", desc: "800 W, 900 Wp", area: "Balkon", urgency: "normal", status: "gemeldet", at: Date.now(), craft: "", photo: "", log: [{ s: "gemeldet", at: Date.now() }], bkw: { w: 800, wp: 900, mount: "Am Geländer innen", dev: "", plug: "Schuko-Steckdose", ins: true, note: "" } });
T.messages.push({ id: "ms9", unit: "a1", from: "tenant", text: "Erinnerung zu meiner Meldung „Hahn tropft“ vom 06.12.2026", at: Date.now(), unread: true });
lastErr = null; await BE.save(T);
ok(!lastErr, "Mieter stellt Antrag Balkonkraftwerk und erinnert an Meldung");
UID = users.L; await BE.currentUser();
r = await BE.load(); S = r.S;
const bk = S.damages.find((d) => d.id === "bkw1");
ok(bk && bk.kind === "bkw" && bk.bkw.wp === 900, "Vermieter sieht Antrag mit Gerätedaten");
bk.bkw.decision = { ok: true, d: "2026-12-06", why: "", cond: ["Rückbau beim Auszug"] }; bk.status = "erledigt";
const ua = S.units.find((x) => x.id === "a1"); const vi = ua.tenancies.findIndex((x) => x.name === "Herr Vogel");
ua.tenancies[vi].kaution = { dep: 1830, int: 0, nk: 0, ded: "Wand; 180", d: "2026-12-06" };
lastErr = null; await BE.save(S); ok(!lastErr, "Genehmigung und Kautionsabrechnung gespeichert");
r = await BE.load(); S = r.S;
ok(S.damages.find((d) => d.id === "bkw1").bkw.decision.ok === true, "Genehmigung bleibt nach Neuladen");
ok(S.units.find((x) => x.id === "a1").tenancies.find((x) => x.name === "Herr Vogel").kaution?.dep === 1830, "Kautionsabrechnung bleibt nach Neuladen");
UID = users.T; await BE.currentUser();
r = await BE.load();
ok(r.S.damages.find((d) => d.id === "bkw1")?.bkw?.decision?.ok === true, "Mieter sieht die Genehmigung");
UID = users.J; await BE.currentUser();
r = await BE.load();
ok(!r.S.damages.some((d) => d.id === "bkw1") && r.S.damages.length >= 1, "Hausmeister sieht keine Anträge der Mieter, aber Schäden");
const jUpd = await pool.query("select count(*)::int n from items where id = 'bkw1'"); // Gegenprobe: Antrag liegt in der Datenbank
ok(jUpd.rows[0].n === 1, "Antrag ist gespeichert, nur für den Hausmeister unsichtbar");
// 11) Zweite Person in der Verwaltung einladen
UID = users.L; await BE.currentUser(); await BE.load();
const mcode = await BE.createInvite("manager", "Frau Kranz");
await pool.query("insert into auth.users(id,email) values ('55555555-5555-5555-5555-555555555555','m@x.de') on conflict do nothing");
UID = "55555555-5555-5555-5555-555555555555"; await BE.currentUser();
await BE.acceptCode(mcode, "Frau Kranz");
r = await BE.load();
ok(r.S.role === "landlord" && r.S.units.length >= 3, "Eingeladene Verwaltung sieht alles wie der Vermieter");
const mem = await BE.listMembers();
ok(mem.some((m) => m.role === "manager" && m.name === "Frau Kranz"), "Zugangsliste zeigt die neue Verwaltung");
// 12) Eigentümer einer WEG: eigener Zugang, nur eigene Unterlagen
UID = users.L; await BE.currentUser(); r = await BE.load(); S = r.S;
S.wegDocs = [
  { id: "weg:t:plan:2026:a1", kind: "plan", y: "2026", unit: "a1", t: "Wirtschaftsplan 2026", d: "2026-12-06", html: "<p>a1</p>", info: { month: 120 } },
  { id: "weg:t:plan:2026:a2", kind: "plan", y: "2026", unit: "a2", t: "Wirtschaftsplan 2026", d: "2026-12-06", html: "<p>a2</p>", info: { month: 99 } },
  { id: "weg:t:res:alle", kind: "res", y: "alle", unit: null, t: "Beschluss-Sammlung", d: "2026-12-06", html: "<p>res</p>", info: { rows: [] } },
];
S.weg = { on: true, owners: { a1: { name: "Eheleute Muster", mea: 400 } } };
lastErr = null; await BE.save(S); ok(!lastErr, "Verwaltung sendet Unterlagen an Eigentümer");
const ecode = await BE.createInvite("eigentuemer", "Eheleute Muster", ["a1"]);
await pool.query("insert into auth.users(id,email) values ('66666666-6666-6666-6666-666666666666','e@x.de') on conflict do nothing");
UID = "66666666-6666-6666-6666-666666666666"; await BE.currentUser();
await BE.acceptCode(ecode, "Eheleute Muster");
r = await BE.load(); const E = r.S;
ok(E.role === "eigner" && E.ownedUnits.join() === "a1", "Eigentümer angemeldet, gehört Wohnung a1");
ok(E.wegDocs.length === 2 && E.wegDocs.some((d) => d.unit === "a1") && !E.wegDocs.some((d) => d.unit === "a2"), "Eigentümer sieht nur eigene Unterlagen und die Beschluss-Sammlung");
ok(E.units.filter((u) => !u.pseudo).map((u) => u.id).join() === "a1" && E.tenants.length === 0, "Eigentümer sieht keine fremden Wohnungen und keine Mieter");
ok(!E.weg?.owners?.a1 && !E.fin?.tx?.length, "Eigentümer sieht keine Verwaltungsdaten (Anteile, Finanzen)");
const eTen = await q("select * from tenancies"); const eMsg = await q("select * from items where kind = 'message'");
ok((eTen.data || []).length === 0 && (eMsg.data || []).length === 0, "Eigentümer liest keine Mietverhältnisse und keine Mieter-Nachrichten");
E.damages.unshift({ id: "edm1", kind: "weg", byOwner: true, unit: null, title: "Haustür klemmt", desc: "", area: "Treppenhaus", urgency: "normal", status: "gemeldet", at: Date.now(), craft: "", photo: "", log: [{ s: "gemeldet", at: Date.now() }] });
lastErr = null; await BE.save(E); ok(!lastErr, "Eigentümer meldet Schaden am Gemeinschaftseigentum");
const fakeDoc = await q("insert into items(id, property_id, kind, data) values ('x1', $1, 'weg_doc', '{}')", [pidRow.id]);
ok(!!fakeDoc.error, "Eigentümer kann keine Unterlagen anlegen");
UID = users.L; await BE.currentUser(); r = await BE.load();
ok(r.S.damages.some((d) => d.id === "edm1"), "Verwaltung sieht die Meldung des Eigentümers");
// 13) Chat mit Mitarbeitern: jeder Hausmeister sieht nur sein eigenes Gespräch
UID = users.L; await BE.currentUser(); r = await BE.load(); S = r.S;
S.staffMsgs = [...(S.staffMsgs || []), { id: "sm1", staff: users.J, by: users.L, byName: "Verwaltung", text: "Bitte Heizung prüfen", at: Date.now(), unread: true }];
lastErr = null; await BE.save(S); ok(!lastErr, "Verwaltung schreibt dem Hausmeister");
const inv2 = await BE.createInvite("janitor", "Zweiter");
await pool.query("insert into auth.users(id,email) values ('77777777-7777-7777-7777-777777777777','j2@x.de') on conflict do nothing");
UID = "77777777-7777-7777-7777-777777777777"; await BE.currentUser(); await BE.acceptCode(inv2, "Zweiter");
r = await BE.load(); ok(r.S.role === "janitor" && r.S.staffMsgs.length === 0, "Zweiter Hausmeister sieht das Gespräch des ersten nicht");
const fakeSm = await q("insert into items(id, property_id, kind, data) values ('sm-x', $1, 'staff_msg', $2)", [pidRow.id, JSON.stringify({ staff: users.J, by: "77777777-7777-7777-7777-777777777777", text: "x" })]);
ok(!!fakeSm.error, "Hausmeister kann nicht in ein fremdes Gespräch schreiben");
UID = users.J; await BE.currentUser(); r = await BE.load(); const J2 = r.S;
ok(J2.staffMsgs.length === 1 && J2.staffMsgs[0].text === "Bitte Heizung prüfen", "Hausmeister sieht sein Gespräch mit der Verwaltung");
ok(J2.messages.length === 0, "Hausmeister sieht keine Mieter-Nachrichten");
J2.staffMsgs[0].unread = false; J2.staffMsgs.push({ id: "sm2", staff: users.J, by: users.J, byName: "Becker", text: "Erledigt", at: Date.now(), unread: true });
lastErr = null; await BE.save(J2); ok(!lastErr, "Hausmeister antwortet und markiert als gelesen");
const smEdit = await q("update items set data = jsonb_set(data, '{text}', '\"geändert\"') where id = 'sm1'");
const smNow = await pool.query("select data->>'text' as t from items where id = 'sm1'");
ok(!!smEdit.error && smNow.rows[0].t === "Bitte Heizung prüfen", "Hausmeister kann Nachrichten der Verwaltung nicht ändern");
const forged = await q("insert into items(id, property_id, kind, data) values ('sm-f', $1, 'staff_msg', $2)", [pidRow.id, JSON.stringify({ staff: users.J, by: users.L, text: "gefälscht" })]);
ok(!!forged.error, "Hausmeister kann keine Nachricht im Namen der Verwaltung schreiben");
UID = users.L; await BE.currentUser(); r = await BE.load();
ok(r.S.staffMsgs.length === 2 && r.S.staffMsgs.some((m) => m.id === "sm2" && m.unread), "Verwaltung sieht die Antwort");
// 14) Rechte-Prüfung: Dateien, gefälschte Nachrichten, Aufgaben vom Hausmeister, Zugangscodes
const pid14 = pidRow.id;
const fa = async (path) => (await q("select file_access($1, false) as ok", [path])).data?.[0]?.ok;
UID = users.J; await BE.currentUser();
ok((await fa(`${pid14}/u-a1/x.jpg`)) === true && (await fa(`${pid14}/h/x.jpg`)) === true, "Hausmeister öffnet Fotos von Haus und Wohnungen");
ok((await fa(`${pid14}/t-ten1/vertrag.pdf`)) === false && (await fa(`${pid14}/a/beleg.pdf`)) === false, "Hausmeister öffnet keine Mietverträge, Abrechnungen und Belege");
const jTask = await q("insert into items(id, property_id, kind, unit_id, to_janitor, data) values ('jt1', $1, 'task', 'a1', false, '{}')", [pid14]);
ok(!!jTask.error, "Hausmeister kann Mietern keine Aufgaben geben");
UID = users.T; await BE.currentUser();
const tOk = await q("insert into items(id, property_id, kind, unit_id, tenancy_id, data) values ('mt1', $1, 'message', 'a1', 'ten1', $2)", [pid14, JSON.stringify({ from: "tenant", text: "Hallo", at: 1 })]);
ok(!tOk.error, "Mieter schreibt eine Nachricht");
const tFake = await q("insert into items(id, property_id, kind, unit_id, tenancy_id, data) values ('mt2', $1, 'message', 'a1', 'ten1', $2)", [pid14, JSON.stringify({ from: "landlord", text: "Miete erlassen", at: 2 })]);
ok(!!tFake.error, "Mieter kann keine Nachricht im Namen des Vermieters schreiben");
const lm = (await pool.query("select id from items where kind = 'message' and tenancy_id = 'ten1' and data->>'from' = 'landlord' limit 1")).rows[0];
if (lm) { const tEd = await q("update items set data = jsonb_set(data, '{text}', '\"geändert\"') where id = $1", [lm.id]); ok(!!tEd.error, "Mieter kann Nachrichten des Vermieters nicht ändern"); }
UID = users.L; await BE.currentUser();
const shortInv = await q("insert into invites(code, property_id, role) values ('HM-ABCDE', $1, 'manager')", [pid14]);
ok(!!shortInv.error, "Zu kurze Einladungscodes werden abgelehnt");
const goodCode = await BE.createInvite("janitor", "Dritter");
await pool.query("insert into auth.users(id,email) values ('88888888-8888-8888-8888-888888888888','x@x.de') on conflict do nothing");
UID = "88888888-8888-8888-8888-888888888888"; await BE.currentUser();
for (let i = 0; i < 10; i++) { try { await BE.acceptCode("HM-FALSCH-" + i + "XXXX", "x"); } catch (e) {} }
let blocked = ""; try { await BE.acceptCode(goodCode, "x"); } catch (e) { blocked = e.message; }
ok(/Zu viele Versuche/.test(blocked), "Nach 10 falschen Codes ist eine Stunde Pause (kein Durchprobieren)");
await pool.end();

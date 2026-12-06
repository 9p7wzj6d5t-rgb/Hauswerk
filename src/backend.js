// Hauswerk: Verbindung zwischen der Oberfläche (ein Zustandsobjekt S) und Supabase.
// Die Oberfläche arbeitet wie im Prototyp mit S. Nach jeder Änderung vergleicht dieses Modul S
// mit dem zuletzt gespeicherten Stand und schreibt nur die geänderten Zeilen in die Datenbank.
import { createClient } from "@supabase/supabase-js";

const ENV = import.meta.env || {};
const URL_ = ENV.VITE_SUPABASE_URL || "";
const KEY_ = ENV.VITE_SUPABASE_ANON_KEY || "";
export let configured = !!(URL_ && KEY_);
export let sb = configured ? createClient(URL_, KEY_, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
// Nur für Tests: eigenen Client einsetzen
export function _useClient(c) { sb = c; configured = true; }

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const clone = (x) => JSON.parse(JSON.stringify(x ?? null));

// ---------- Zustand dieses Moduls ----------
const ctx = {
  mode: "none",          // "live" | "demo" | "none"
  user: null,            // Supabase-Nutzer
  pid: null,             // aktive Liegenschaft
  kind: null,            // eigenheim | vermietung
  memberRole: null,      // owner | manager | janitor | tenant
  tenancyId: null,
  sent: new Map(),       // Schlüssel -> zuletzt gespeichertes JSON
  fileOut: new Map(),    // Anzeige-URL -> Speicherpfad
  fileUp: new Map(),     // data:-URL -> Speicherpfad (schon hochgeladen)
  pending: Promise.resolve(),
  dirty: false,
  onRemote: null,
  onError: null,
  channel: null,
  lastLocalWrite: 0,
};
export const info = () => ({ mode: ctx.mode, pid: ctx.pid, kind: ctx.kind, role: ctx.memberRole, email: ctx.user?.email || "", uid: ctx.user?.id || "" });
const isAdmin = () => ctx.memberRole === "owner" || ctx.memberRole === "manager";

// ---------- Anmeldung ----------
export async function currentUser() {
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  ctx.user = data.session?.user || null;
  return ctx.user;
}
export async function signUp(email, pw, name) {
  const { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { name }, emailRedirectTo: location.origin + location.pathname } });
  if (error) throw error;
  ctx.user = data.session?.user || null;
  return { confirm: !data.session };
}
export async function signIn(email, pw) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password: pw });
  if (error) throw error;
  ctx.user = data.user;
  return data.user;
}
export async function oauth(provider) {
  const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname } });
  if (error) throw error;
}
export async function resetPassword(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + "#neues-passwort" });
  if (error) throw error;
}
export async function setNewPassword(pw) {
  const { error } = await sb.auth.updateUser({ password: pw });
  if (error) throw error;
}
export async function signOut() {
  if (ctx.channel) { sb.removeChannel(ctx.channel); ctx.channel = null; }
  if (sb) await sb.auth.signOut();
  Object.assign(ctx, { mode: "none", user: null, pid: null, kind: null, memberRole: null, tenancyId: null });
  ctx.sent.clear(); ctx.fileOut.clear(); ctx.fileUp.clear();
}
export async function acceptCode(code, name) {
  const { data, error } = await sb.rpc("accept_code", { p_code: code, p_name: name || "" });
  if (error) throw new Error(error.message.includes("ungültig") ? "Dieser Code ist nicht gültig oder abgelaufen." : error.message);
  if (data && data.error) throw new Error(data.error === "zu viele Versuche" ? "Zu viele Versuche. Bitte in einer Stunde noch einmal." : data.error === "Code bereits verwendet" ? "Dieser Code wurde schon verwendet." : "Dieser Code ist nicht gültig oder abgelaufen.");
  localStorage.setItem("hw.pid", data.property_id);
  return data;
}
export async function deleteAccount() {
  const { error } = await sb.rpc("delete_my_account");
  if (error) throw error;
  await signOut();
}
export async function exportData() {
  const { data, error } = await sb.rpc("export_my_data");
  if (error) throw error;
  return data;
}

// ---------- Liegenschaften ----------
export async function myPlaces() {
  const uid = ctx.user.id;
  const [m, t] = await Promise.all([
    sb.from("memberships").select("property_id, role, name, unit_ids").eq("user_id", uid),
    sb.from("tenancies").select("id, property_id, unit_id, name").eq("user_id", uid).eq("active", true),
  ]);
  if (m.error) throw m.error; if (t.error) throw t.error;
  const ids = [...new Set([...m.data.map((x) => x.property_id), ...t.data.map((x) => x.property_id)])];
  const props = ids.length ? (await sb.from("property_shared").select("id, kind, name, street, city").in("id", ids)).data || [] : [];
  return [
    ...m.data.map((x) => ({ pid: x.property_id, role: x.role, units: x.unit_ids || [], name: props.find((p) => p.id === x.property_id)?.name || "", kind: props.find((p) => p.id === x.property_id)?.kind })),
    ...t.data.map((x) => ({ pid: x.property_id, role: "tenant", tenancy: x.id, name: props.find((p) => p.id === x.property_id)?.name || "", kind: props.find((p) => p.id === x.property_id)?.kind })),
  ];
}
export async function createProperty(kind, f, S) {
  // f: {name, street, postcode, city, memberName}
  const ser = serialize(S, { kind });
  const { data: pid, error } = await sb.rpc("create_property", {
    p_kind: kind, p_name: f.name, p_street: f.street, p_postcode: f.postcode, p_city: f.city,
    p_settings: ser.settings, p_shared: ser.shared, p_member_name: f.memberName || "",
  });
  if (error) throw error;
  localStorage.setItem("hw.pid", pid);
  ctx.pid = pid; ctx.kind = kind; ctx.memberRole = kind === "eigenheim" ? "owner" : "manager"; ctx.mode = "live";
  ctx.sent.clear();
  ctx.sent.set("property", JSON.stringify({ settings: ser.settings, shared: ser.shared }));
  await push(S);
  return pid;
}
export async function createInvite(role, name, unitIds) {
  const AL = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; const a = new Uint32Array(10); crypto.getRandomValues(a);
  const r = [...a].map((x) => AL[x % AL.length]).join(""); const code = `HM-${r.slice(0, 5)}-${r.slice(5)}`;
  const { error } = await sb.from("invites").insert({ code, property_id: ctx.pid, role, name: name || "", created_by: ctx.user.id, ...(unitIds && unitIds.length ? { unit_ids: unitIds } : {}) });
  if (error) throw error;
  return code;
}
export async function listMembers() {
  const { data, error } = await sb.from("memberships").select("user_id, role, name, created_at").eq("property_id", ctx.pid);
  if (error) throw error;
  return data;
}
export async function removeMember(userId) {
  const { error } = await sb.from("memberships").delete().eq("property_id", ctx.pid).eq("user_id", userId);
  if (error) throw error;
}
export async function planInfo() {
  if (!isAdmin()) return null;
  const { data } = await sb.from("properties").select("plan, plan_until, plan_units, created_at, kind").eq("id", ctx.pid).single();
  return data ? { ...data, allows: allowsUnits(data) } : data;
}

// Wie viele Wohnungen das Abo erlaubt (gleiche Regel wie der Datenbank-Trigger plan_allows_units)
export function allowsUnits(p) {
  if (!p) return Infinity;
  if (p.kind === "eigenheim") return Infinity;
  if (p.created_at && Date.now() - new Date(p.created_at).getTime() < 30 * 864e5) return Infinity;
  if (p.plan === "paid" && (!p.plan_until || p.plan_until >= new Date().toISOString().slice(0, 10))) return 1 + Math.max(0, p.plan_units || 0);
  return 1;
}
// Eigenheim Plus: bezahlt oder in den ersten 30 Tagen
export function plusActive(p) {
  if (!p) return false;
  if (p.created_at && Date.now() - new Date(p.created_at).getTime() < 30 * 864e5) return true;
  return p.plan === "paid" && (!p.plan_until || p.plan_until >= new Date().toISOString().slice(0, 10));
}
export function trialEnds(p) { return p?.created_at ? new Date(new Date(p.created_at).getTime() + 30 * 864e5).toISOString().slice(0, 10) : null; }

// ---------- Betreiber: Kunden, Abos und Module ----------
export async function isOperator() {
  if (!configured || ctx.mode !== "live" || !ctx.user) return false;
  const { data } = await sb.from("operators").select("user_id").eq("user_id", ctx.user.id);
  return !!(data && data.length);
}
export async function opList() { const { data, error } = await sb.rpc("op_list"); if (error) throw error; return data || []; }
export async function opSet(p, modules, plan, until, units) {
  const { error } = await sb.rpc("op_set", { p, p_modules: modules, p_plan: plan, p_until: until || null, p_units: units || 0 });
  if (error) throw error;
}

// ---------- Laden ----------
export async function load(pid) {
  const places = await myPlaces();
  if (!places.length) return null;
  const want = pid || localStorage.getItem("hw.pid");
  const place = places.find((p) => p.pid === want) || places[0];
  ctx.pid = place.pid; ctx.memberRole = place.role; ctx.tenancyId = place.tenancy || null; ctx.kind = place.kind; ctx.mode = "live";
  localStorage.setItem("hw.pid", ctx.pid);

  const eig = place.role === "eigentuemer";
  const staff = place.role !== "tenant" && !eig;
  const adminRole = place.role === "owner" || place.role === "manager";
  const [prop, shared, units, tens, items, padm] = await Promise.all([
    staff ? sb.from("properties").select("*").eq("id", ctx.pid).single() : Promise.resolve({ data: null }),
    sb.from("property_shared").select("*").eq("id", ctx.pid).single(),
    sb.from("units").select("*").eq("property_id", ctx.pid).order("created_at").order("id"),
    eig ? Promise.resolve({ data: [] }) : sb.from(place.role === "janitor" ? "tenancy_staff" : "tenancies").select("*").eq("property_id", ctx.pid),
    sb.from("items").select("*").eq("property_id", ctx.pid).order("created_at"),
    adminRole ? sb.from("property_admin").select("data").eq("property_id", ctx.pid) : Promise.resolve({ data: [] }),
  ]);
  if (padm.error) throw padm.error;
  for (const r of [shared, units, tens, items]) if (r.error) throw r.error;
  if (prop.error) throw prop.error;

  const rows = { prop: prop.data, shared: shared.data, units: units.data, tens: tens.data, items: items.data, adm: (padm.data && padm.data[0] && padm.data[0].data) || {} };
  await signFiles(rows);
  const S = build(rows, place);
  // Stand merken, damit nur echte Änderungen gespeichert werden
  ctx.sent.clear();
  remember(serialize(S, { kind: ctx.kind }));
  subscribe();
  return { S, places };
}

function build({ prop, shared, units, tens, items, adm }, place) {
  const set = { ...(prop ? prop.settings || {} : {}), ...(adm || {}) };
  const sh = shared.shared || {};
  const src = prop ? set : sh;
  const it = (k) => items.filter((x) => x.kind === k).map((x) => ({ ...x.data, id: x.id }));
  const S = {
    v: 7,
    modules: shared.modules ?? null,
    plus: plusActive(prop),
    house: { ...(src.house || {}), name: shared.name, street: shared.street, postcode: shared.postcode, town: shared.city, city: [shared.postcode, shared.city].filter(Boolean).join(" ") },
    units: [], tenants: [],
    houseMeters: src.houseMeters || [],
    notices: it("notice"), messages: it("message"), damages: it("damage"), wegDocs: it("weg_doc"), staffMsgs: it("staff_msg"),
    assign: it("task"), reports: it("report"), unitLog: it("unit_log"), protocols: it("protocol"),
    cleaning: it("cleaning")[0] || { areas: ["Treppenhaus"], rhythm: 1, winter: false, overrides: {}, done: {}, swaps: [] },
    waste: src.waste || defaults.waste(),
    crafts: src.crafts || [],
    market: src.market || [],
    emerg: src.emerg || defaults.emerg(),
    janitor: src.janitor || { name: "", company: "", phone: "" },
    home: src.home || defaults.home(shared),
    nk: set.nk || { periods: {} },
    heatInfoSent: set.heatInfoSent || {},
    weg: set.weg || {},
    solar: set.solar || { plants: [], cfg: { feedCt: 7.9, priceCt: 35 } },
    fin: set.fin || { tx: [], rules: {}, cfg: { skr: "03", afa: {} } },
  };
  const docsByUnit = {};
  items.filter((x) => x.kind === "document").forEach((x) => { (docsByUnit[x.unit_id] = docsByUnit[x.unit_id] || []).push({ ...x.data, id: x.id, scope: "tenancy" }); });
  for (const u of units) {
    const ts = tens.filter((t) => t.unit_id === u.id).sort((a, b) => String(a.starts_on || "").localeCompare(String(b.starts_on || "")));
    const act = ts.find((t) => t.active && !t.data?.ghost);
    const unit = {
      meters: [], circuits: [], devices: [], docs: [], rooms: 0, size: 0, floor: "",
      ...u.data, id: u.id, hnr: u.hnr,
      tenant: act ? act.id : null,
      lease: act ? act.data?.lease || null : null,
      tenancies: ts.map((t) => ({ tenant: t.data?.ghost ? null : t.id, id: t.id, name: t.name, from: t.starts_on || "", to: t.ends_on || "", lease: t.active ? undefined : t.data?.lease || null, deleted: !!t.data?.deleted, kaution: t.data?.kaution || undefined })),
    };
    unit.docs = [...(unit.docs || []), ...(docsByUnit[u.id] || [])];
    S.units.push(unit);
    ts.filter((t) => !t.data?.ghost).forEach((t) => S.tenants.push({ id: t.id, name: t.name, email: t.email || "", phone: t.phone || "", unit: t.unit_id, code: t.code || "", active: t.active, out: t.data?.out || "", linked: t.linked ?? !!t.user_id }));
  }
  if (place.role === "tenant" && S.cleaning.roster) {
    for (const [h, list] of Object.entries(S.cleaning.roster)) for (const r of list) {
      if (S.units.some((u) => u.id === r.id)) continue;
      const tid = "nb-" + r.id;
      S.units.push({ id: r.id, hnr: h, name: r.label, pseudo: true, tenant: tid, lease: null, meters: [], circuits: [], devices: [], docs: [], tenancies: [] });
      S.tenants.push({ id: tid, name: r.name, unit: r.id, active: true, pseudo: true, code: "" });
    }
  }
  if (S.cleaning.roster) { const order = Object.values(S.cleaning.roster).flat().map((r) => r.id); S.units.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)); }
  const name = ctx.user?.user_metadata?.name || ctx.user?.email?.split("@")[0] || "";
  const eig = place.role === "eigentuemer";
  const role = place.role === "tenant" ? "tenant" : place.role === "janitor" ? "janitor" : eig ? "eigner" : ctx.kind === "eigenheim" ? "owner" : "landlord";
  if (eig) S.ownedUnits = place.units || [];
  S.role = role;
  S.tenantView = place.tenancy || S.tenants.find((t) => t.active)?.id || null;
  S.session = { role, name: role === "tenant" ? S.tenants.find((t) => t.id === place.tenancy)?.name || name : role === "janitor" ? S.janitor.name || name : name, email: ctx.user?.email || "", tenantId: place.tenancy || null, at: Date.now(), live: true };
  return S;
}

// ---------- Speichern ----------
const SETTINGS_KEYS = ["house", "waste", "crafts", "emerg", "janitor", "houseMeters", "market", "home"];
// Nur Eigentümer und Verwaltung (eigene Tabelle property_admin, nicht für den Hausmeister)
const ADMIN_KEYS = ["nk", "fin", "solar", "heatInfoSent", "weg"];
function sharedOf(S) {
  const E = S.emerg || {};
  const tc = E.tenantCraft || {};
  return {
    house: S.house, waste: S.waste, janitor: S.janitor,
    crafts: (S.crafts || []).filter((c) => tc[c.id]),
    emerg: { general: E.general || [], utilities: (E.utilities || []).filter((u) => u.tenant), steps: E.steps || [], tenantCraft: tc, avail: Object.fromEntries(Object.entries(E.avail || {}).filter(([k]) => tc[k])), changes: [], market: [], last: E.last || 0, verified: E.verified || 0 },
  };
}
function tenancyAtDate(S, unitId, date) {
  const u = S.units.find((x) => x.id === unitId);
  const t = (u?.tenancies || []).find((t) => date >= (t.from || "") && (!t.to || date <= t.to));
  return t ? t.tenant || t.id || null : null;
}
function serialize(S, { kind }) {
  const settings = Object.fromEntries(SETTINGS_KEYS.map((k) => [k, S[k] ?? null]));
  const adminData = Object.fromEntries(ADMIN_KEYS.map((k) => [k, S[k] ?? null]));
  const shared = sharedOf(S);
  const units = [], tenancies = [], items = [];
  if (kind !== "eigenheim") {
    for (const u of S.units) {
      if (u.pseudo) continue;
      const { id, hnr, tenant, lease, tenancies: tcs, ...rest } = u;
      rest.docs = (rest.docs || []).filter((d) => d.scope !== "tenancy");
      rest.docs.forEach((d) => { if (!d.id) d.id = uuid(); });
      units.push({ id, property_id: ctx.pid, hnr: hnr || "", data: rest });
      for (const tc of tcs || []) {
        if (!tc.tenant && !tc.id) tc.id = uuid();
        const tid = tc.tenant || tc.id;
        const t = tc.tenant ? S.tenants.find((x) => x.id === tc.tenant) : null;
        const active = !!(t && t.active && tenant === t.id);
        tenancies.push({
          id: tid, property_id: ctx.pid, unit_id: id, name: tc.name || t?.name || "",
          email: t?.email || null, phone: t?.phone || null, code: t?.code || null, active,
          starts_on: tc.from || null, ends_on: tc.to || null,
          data: { lease: active ? lease || null : tc.lease || null, out: t?.out || "", ghost: !tc.tenant, deleted: !!tc.deleted, kaution: tc.kaution || null },
        });
      }
      for (const d of u.docs || []) if (d.scope === "tenancy") {
        if (!d.id) d.id = uuid();
        const { id: did, scope, ...dd } = d;
        items.push({ id: did, kind: "document", unit_id: id, tenancy_id: tenancyAtDate(S, id, d.d || ""), hnr: null, to_janitor: false, data: dd });
      }
    }
    const add = (kindName, list, f) => (list || []).forEach((o) => { if (!o.id) o.id = uuid(); const { id, ...data } = o; items.push({ id, kind: kindName, hnr: null, tenancy_id: null, to_janitor: false, unit_id: null, ...f(o), data }); });
    add("notice", S.notices, (n) => ({ hnr: n.hnr || null }));
    add("message", S.messages, (m) => ({ unit_id: m.unit, tenancy_id: tenancyAtDate(S, m.unit, iso(new Date(m.at))) }));
    add("damage", S.damages, (d) => ({ unit_id: d.unit || null }));
    add("weg_doc", S.wegDocs, (d) => ({ unit_id: d.unit || null }));
    add("staff_msg", S.staffMsgs, () => ({}));
    add("task", S.assign, (a) => ({ unit_id: a.unit || null, to_janitor: a.to === "janitor" }));
    add("report", S.reports, () => ({}));
    add("unit_log", S.unitLog, (e) => {
      let tid = null;
      if (e.kind === "Übergabe") { const u = S.units.find((x) => x.id === e.unit); const t = (u?.tenancies || []).find((t) => t.name && e.title.endsWith(t.name)); tid = t ? t.tenant || t.id : tenancyAtDate(S, e.unit, e.date); }
      return { unit_id: e.unit, tenancy_id: tid };
    });
    add("protocol", S.protocols, (p) => ({ unit_id: p.unit, tenancy_id: tenancyAtDate(S, p.unit, p.date) }));
    if (S.cleaning && isAdmin()) S.cleaning.roster = Object.fromEntries([...new Set(S.units.filter((u) => !u.pseudo).map((u) => u.hnr))].map((h) => [h, S.units.filter((u) => !u.pseudo && u.hnr === h && u.tenant && S.tenants.find((t) => t.id === u.tenant)?.active).map((u) => ({ id: u.id, label: u.name, name: S.tenants.find((t) => t.id === u.tenant)?.name || "" }))]));
    if (S.cleaning) items.push({ id: ctx.pid + ":cleaning", kind: "cleaning", unit_id: null, tenancy_id: null, hnr: null, to_janitor: false, data: S.cleaning });
  }
  return { settings, adminData, shared, units, tenancies, items };
}
function remember(ser) {
  ctx.sent.set("property", JSON.stringify({ settings: ser.settings, shared: ser.shared }));
  ctx.sent.set("admin", JSON.stringify(ser.adminData));
  ser.units.forEach((r) => ctx.sent.set("u:" + r.id, JSON.stringify(r)));
  ser.tenancies.forEach((r) => ctx.sent.set("t:" + r.id, JSON.stringify(r)));
  ser.items.forEach((r) => ctx.sent.set("i:" + r.id, JSON.stringify(r)));
}

// Dateien: data:-URLs werden in den privaten Speicher hochgeladen, in der Datenbank steht nur der Pfad.
async function outFiles(obj, scope = "a") {
  if (Array.isArray(obj) && typeof scope === "function") return Promise.all(obj.map((r) => outFiles(r, scope(r))));
  const jobs = [];
  const walk = (o) => {
    if (!o || typeof o !== "object") return;
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === "string") {
        if (v.startsWith("data:")) jobs.push([o, k, v]);
        else if (ctx.fileOut.has(v)) o[k] = "sbfile:" + ctx.fileOut.get(v);
      } else walk(v);
    }
  };
  walk(obj);
  for (const [o, k, v] of jobs) {
    const ck = scope + "|" + v;
    let path = ctx.fileUp.get(ck);
    if (!path) {
      const blob = await (await fetch(v)).blob();
      const ext = (blob.type.split("/")[1] || "bin").replace("jpeg", "jpg").replace(/[^a-z0-9]/g, "");
      path = `${ctx.pid}/${scope}/${uuid()}.${ext}`;
      const { error } = await sb.storage.from("files").upload(path, blob, { contentType: blob.type, upsert: false });
      if (error) throw error;
      ctx.fileUp.set(ck, path);
      ctx.fileOut.set(v, path);
    }
    o[k] = "sbfile:" + path;
  }
  return obj;
}
async function signFiles(rows) {
  const found = [];
  const walk = (o) => { if (!o || typeof o !== "object") return; for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === "string" && v.startsWith("sbfile:")) found.push([o, k, v.slice(7)]); else walk(v); } };
  walk(rows);
  if (!found.length) return;
  const paths = [...new Set(found.map((f) => f[2]))];
  const urls = {};
  for (let i = 0; i < paths.length; i += 100) {
    const { data } = await sb.storage.from("files").createSignedUrls(paths.slice(i, i + 100), 60 * 60 * 24 * 7);
    (data || []).forEach((d) => { if (d.signedUrl) urls[d.path] = d.signedUrl; });
  }
  for (const [o, k, p] of found) { const u = urls[p]; if (u) { o[k] = u; ctx.fileOut.set(u, p); } else o[k] = ""; }
}

const KIND_OK = {
  tenant: ["message", "damage", "task", "cleaning"],
  janitor: ["damage", "task", "report", "staff_msg"],
  eigentuemer: ["damage"],
};
async function push(S) {
  const ser = serialize(S, { kind: ctx.kind });
  const admin = isAdmin();
  const prevReadings = {};
  // Liegenschaft
  const propJson = JSON.stringify({ settings: ser.settings, shared: ser.shared });
  if (admin && ctx.sent.get("property") !== propJson) {
    const settings = await outFiles(clone(ser.settings), "s"); const shared = await outFiles(clone(ser.shared), "h");
    const h = S.house || {};
    const { error } = await sb.from("properties").update({ settings, shared, name: h.name || undefined, street: h.street ?? undefined, postcode: h.postcode ?? undefined, city: h.town ?? undefined }).eq("id", ctx.pid);
    if (error) throw error;
    ctx.sent.set("property", propJson);
  }
  const admJson = JSON.stringify(ser.adminData);
  if (admin && ctx.sent.get("admin") !== admJson) {
    const data = await outFiles(clone(ser.adminData), "a");
    const { error } = await sb.from("property_admin").upsert([{ property_id: ctx.pid, data }]);
    if (error) throw error;
    ctx.sent.set("admin", admJson);
  }
  // Wohnungen
  const unitRows = [];
  for (const r of ser.units) {
    const j = JSON.stringify(r);
    if (ctx.sent.get("u:" + r.id) === j) continue;
    if (admin) unitRows.push(r);
    else {
      // Mieter und Hausmeister: nur neue Zählerstände über die Funktion add_reading
      const old = ctx.sent.get("u:" + r.id) ? JSON.parse(ctx.sent.get("u:" + r.id)) : null;
      for (const m of r.data.meters || []) {
        const om = old?.data?.meters?.find((x) => x.id === m.id);
        const n0 = om ? (om.readings || []).length : (m.readings || []).length;
        for (const rd of (m.readings || []).slice(n0)) {
          const { error } = await sb.rpc("add_reading", { p_unit: r.id, p_meter: m.id, p_date: rd.d, p_value: rd.v, p_by: rd.by || "" });
          if (error) throw error;
        }
      }
      ctx.sent.set("u:" + r.id, j);
    }
  }
  if (unitRows.length) {
    const rows = await outFiles(clone(unitRows), (r) => "u-" + r.id);
    const { error } = await sb.from("units").upsert(rows);
    if (error) throw error;
    unitRows.forEach((r) => ctx.sent.set("u:" + r.id, JSON.stringify(r)));
  }
  // Mietverhältnisse
  if (admin) {
    const tRows = ser.tenancies.filter((r) => ctx.sent.get("t:" + r.id) !== JSON.stringify(r));
    if (tRows.length) {
      const { error } = await sb.from("tenancies").upsert(tRows);
      if (error) throw error;
      tRows.forEach((r) => ctx.sent.set("t:" + r.id, JSON.stringify(r)));
    }
  }
  // Einträge
  const iRows = ser.items.filter((r) => ctx.sent.get("i:" + r.id) !== JSON.stringify(r) && (admin || (KIND_OK[ctx.memberRole] || []).includes(r.kind)));
  if (iRows.length) {
    const rows = await outFiles(clone(iRows), (r) => (r.tenancy_id ? "t-" + r.tenancy_id : r.unit_id ? "u-" + r.unit_id : "h")).then((rs) => rs.map((r) => ({ ...r, property_id: ctx.pid })));
    for (let i = 0; i < rows.length; i += 200) {
      const { error } = await sb.from("items").upsert(rows.slice(i, i + 200));
      if (error) throw error;
    }
    iRows.forEach((r) => ctx.sent.set("i:" + r.id, JSON.stringify(r)));
  }
  // Gelöschtes entfernen (nur Verwaltung und Eigentümer)
  if (admin) {
    const now = new Set([...ser.units.map((r) => "u:" + r.id), ...ser.tenancies.map((r) => "t:" + r.id), ...ser.items.map((r) => "i:" + r.id), "property"]);
    const gone = [...ctx.sent.keys()].filter((k) => !now.has(k));
    const by = { i: [], t: [], u: [] };
    gone.forEach((k) => by[k[0]]?.push(k.slice(2)));
    if (by.i.length) { const { error } = await sb.from("items").delete().in("id", by.i); if (error) throw error; }
    if (by.t.length) { const { error } = await sb.from("tenancies").delete().in("id", by.t); if (error) throw error; }
    if (by.u.length) { const { error } = await sb.from("units").delete().in("id", by.u); if (error) throw error; }
    gone.forEach((k) => ctx.sent.delete(k));
  }
  ctx.lastLocalWrite = Date.now();
}

// Speichern nach jeder Änderung; Aufrufe werden nacheinander ausgeführt
export function save(S) {
  if (ctx.mode === "demo") { try { localStorage.setItem("hauswerk.demo.v1", JSON.stringify(S)); } catch (e) {} return Promise.resolve(); }
  if (ctx.mode !== "live" || !ctx.pid) return Promise.resolve();
  ctx.dirty = true;
  ctx.pending = ctx.pending.then(() => push(S)).then(() => { ctx.dirty = false; }).catch((e) => { console.error(e); ctx.onError && ctx.onError(e); });
  return ctx.pending;
}
export const saving = () => ctx.dirty;

// Änderungen anderer Nutzer in Echtzeit
function subscribe() {
  if (ctx.channel) sb.removeChannel(ctx.channel);
  let t = null;
  const kick = () => { clearTimeout(t); t = setTimeout(() => { if (!ctx.dirty && Date.now() - ctx.lastLocalWrite > 1500 && ctx.onRemote) ctx.onRemote(); }, 800); };
  ctx.channel = sb.channel("hw-" + ctx.pid)
    .on("postgres_changes", { event: "*", schema: "public", table: "items", filter: "property_id=eq." + ctx.pid }, kick)
    .subscribe();
}
export function onRemote(fn) { ctx.onRemote = fn; }
export function onError(fn) { ctx.onError = fn; }

// ---------- Demo ohne Konto ----------
export function startDemo() { ctx.mode = "demo"; }
export function loadDemo() { try { return JSON.parse(localStorage.getItem("hauswerk.demo.v1") || "null"); } catch (e) { return null; } }
export function clearDemo() { localStorage.removeItem("hauswerk.demo.v1"); ctx.mode = "none"; }

// ---------- Vorgaben für neue Konten ----------
export const defaults = {
  waste: () => ({ bins: [
    { type: "Restmüll", size: "", loc: "", color: "#4b5563" }, { type: "Biomüll", size: "", loc: "", color: "#7c5a2b" },
    { type: "Papiertonne", size: "", loc: "", color: "#2563eb" }, { type: "Gelbe Tonne", size: "", loc: "", color: "#eab308" }],
    dates: [], rules: [], source: null, duty: true }),
  emerg: () => ({ last: Date.now(), changes: [], verified: 0,
    general: [{ label: "Feuerwehr und Rettungsdienst", phone: "112" }, { label: "Polizei", phone: "110" }, { label: "Ärztlicher Bereitschaftsdienst", phone: "116 117" }],
    utilities: [], avail: {}, tenantCraft: {}, market: [],
    steps: [
      { t: "Wasserrohrbruch", d: "Hauptabsperrung Wasser schließen (meist im Keller neben dem Wasserzähler), dann Sanitär-Notdienst rufen. Liegt der Schaden vor dem Wasserzähler: Störungsnummer Wasser.", trade: "Wasser und Sanitär", util: "Wasser" },
      { t: "Gasgeruch", d: "Kein Licht schalten, Fenster öffnen, Haus verlassen, draußen die Gas-Störungsnummer oder 112 anrufen.", util: "Gas" },
      { t: "Stromausfall in einer Wohnung", d: "Sicherungen und FI-Schalter im Wohnungsverteiler prüfen. Ist das ganze Haus betroffen: Störung Strom anrufen.", util: "Strom" },
      { t: "Heizung ausgefallen", d: "Druck an der Heizung prüfen (meist 1 bis 2 bar), Störung quittieren. Sonst Heizungs-Notdienst.", trade: "Gas und Heizung" },
      { t: "Ausgesperrt", d: "Schlüsseldienst aus der Liste anrufen, keine Firmen aus Suchmaschinen-Werbung.", trade: "Schlüssel und Türen" }] }),
  home: (p) => ({ name: p?.name || "Mein Zuhause", city: [p?.postcode, p?.city].filter(Boolean).join(" "), built: "", size: "",
    tasks: [
      ["Dachrinne reinigen", "Außen", 6], ["Heizung warten lassen", "Heizung", 12], ["Rauchmelder testen", "Sicherheit", 12],
      ["FI-Schalter Prüftaste drücken", "Elektrik", 6], ["Rückstauklappe Keller prüfen", "Abwasser", 6],
      ["Außenwasserhahn winterfest machen", "Außen", 12], ["Schornsteinfeger Messung", "Heizung", 12]].map(([title, cat, months]) => ({ id: uuid(), title, cat, months, last: "", craft: "" })),
    circuits: [], plans: [], meters: [], contracts: [],
    waste: defaults.waste() }),
};
export { uuid };

// Solar: Monatswerte beim Hersteller über die Edge Function "solar" abrufen
export async function solarFetch(args) {
  if (!configured || !sb?.functions || ctx.mode !== "live") throw new Error("Der automatische Abruf geht nur in der Online-Version, nicht in der Vorschau.");
  const { data, error } = await sb.functions.invoke("solar", { body: args });
  if (error) { let m = error.message; try { m = (await error.context.json()).error || m; } catch {} throw new Error(m); }
  if (data?.error) throw new Error(data.error);
  return data.months || {};
}

// ---------- Widerruf und Kündigung (§ 356a, § 312k BGB): ohne Anmeldung möglich ----------
export async function contractRequest(kind, f) {
  const at = new Date();
  const row = { kind, name: String(f.name || "").trim(), email: String(f.email || "").trim(), contract: String(f.contract || "").trim(), note: String(f.note || "").trim(), when_wanted: f.when || null };
  if (!row.name || !/.+@.+\..+/.test(row.email)) throw new Error("Bitte Name und E-Mail-Adresse angeben.");
  if (configured) {
    const { data, error } = await sb.rpc("contract_request", { p: row });
    if (error) throw new Error("Senden hat nicht geklappt. Bitte noch einmal versuchen.");
    // Eingangsbestätigung per E-Mail (§ 312k Abs. 4 BGB); scheitert sie, bleibt die Bestätigung auf dem Bildschirm
    let mailed = false;
    try { const r = await sb.functions.invoke("bestaetigung", { body: { id: data.id } }); mailed = !!r.data?.sent; } catch {}
    return { ...row, id: data.id, at: data.at, mailed };
  }
  return { ...row, id: "vorschau", at: at.toISOString() };
}

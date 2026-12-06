// Bescheinigungen: Mieter fordert an, Vermieter erstellt; Mietschuldenfreiheit nur ohne Rückstand
import { chromium } from "playwright-core";
const url = process.argv[2] || "http://localhost:4173/";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.addInitScript(() => { window.open = () => null; });
const H = (f, a) => p.evaluate(f, a);
async function role(r) { await H(() => { const S = window.__hw.S; S.session = null; window.__hw.save(); }); await p.goto(url + "?hwtest"); await p.waitForTimeout(300); await p.$eval(`[data-ademo="${r}"]`, (e) => e.click()); await p.waitForTimeout(300); }
await p.goto(url); await H(() => localStorage.clear()); await p.goto(url + "?hwtest"); await p.waitForTimeout(400);
await p.$eval('[data-ademo="t1"]', (e) => e.click()); await p.waitForTimeout(300);
const fail = (m) => errs.push(m);
// Mieter fordert zwei Bescheinigungen an (Demo-Daten bleiben, indem wir die Rolle im selben Zustand wechseln)
async function req(type, purpose) { await H(() => (location.hash = "#t-flat")); await p.waitForTimeout(200); await p.click("#certbtn"); await p.waitForTimeout(150); await p.selectOption("#f-cert [name=type]", type); await p.fill("#f-cert [name=purpose]", purpose); await p.click("#f-cert button[type=submit]"); await p.waitForTimeout(200); }
await req("miete", "Wohngeldantrag"); await req("frei", "Neue Wohnung");
const tReq = await H(() => window.__hw.S.damages.filter((d) => d.kind === "cert").length); if (tReq !== 2) fail("Anfragen nicht angelegt: " + tReq);
// Rolle wechseln ohne Demo neu zu laden: Sitzung umstellen
await H(() => { const S = window.__hw.S; S.role = "landlord"; S.session = { ...S.session, role: "landlord", name: "Hausverwaltung (Demo)" }; window.__hw.save(); });
await p.goto(url + "?hwtest"); await p.waitForTimeout(400); await H(() => (location.hash = "#v-dmg")); await p.waitForTimeout(300);
const txt = await p.$eval("#view", (v) => v.innerText);
if (!/Offene Mieten/.test(txt)) fail("Warnung bei Rückstand fehlt");
const send = await p.$$("[data-certsend]"); if (send.length !== 1) fail("Erwartet genau 1 Senden-Knopf (Mietbescheinigung), gefunden " + send.length);
await p.click("[data-certview]"); await p.waitForTimeout(250);
const prev = await p.frameLocator(".docov iframe").locator("body").innerText(); if (!/Mietbescheinigung[\s\S]*Gesamtmiete[\s\S]*900,00/.test(prev)) fail("Vorschau falsch: " + prev.slice(0, 200));
await p.click("[data-dclose]");
await p.click("[data-certsend]"); await p.waitForTimeout(250);
await p.click("[data-certno]"); await p.waitForTimeout(250);
const st = await H(() => { const S = window.__hw.S; const u = S.units.find((x) => x.id === "egl"); return { docs: u.docs.filter((d) => /Mietbescheinigung/.test(d.t)).length, open: S.damages.filter((d) => d.kind === "cert" && d.status !== "erledigt").length, msg: S.messages.some((m) => /Mietschuldenfreiheit/.test(m.text)) }; });
console.log(JSON.stringify(st)); if (st.docs !== 1 || st.open !== 0 || !st.msg) fail("Ergebnis falsch");
console.log(errs.length ? "CERT FEHLER " + errs.join(" | ") : "CERT OK");
await b.close(); process.exit(errs.length ? 1 : 0);

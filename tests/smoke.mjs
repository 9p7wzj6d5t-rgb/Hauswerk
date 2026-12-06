import { chromium } from "playwright-core";
const url = process.argv[2];
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const errs = [];
const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
p.on("pageerror", (e) => errs.push("pageerror: " + e.message));
p.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text()); });
await p.goto(url); await p.waitForTimeout(800);
const demos = ["owner", "landlord", "janitor", "t1", "t3"];
for (const d of demos) {
  await p.evaluate(() => { localStorage.clear(); });
  await p.goto(url); await p.waitForTimeout(500);
  await p.$eval(`[data-ademo="${d}"]`, (e) => e.click()); await p.waitForTimeout(300);
  const routes = await p.$$eval("#nav a", (as) => as.map((a) => a.getAttribute("href")));
  for (const r of routes) {
    await p.evaluate((h) => (location.hash = h), r); await p.waitForTimeout(150);
    const h2 = await p.$eval("#view h2", (e) => e.textContent).catch(() => "(kein h2)");
    console.log(d, r, "->", h2);
  }
  if (d === "landlord") {
    await p.evaluate(() => (location.hash = "#v-units")); await p.waitForTimeout(150);
    await p.click(".ucard"); await p.waitForTimeout(150);
    for (const t of ["akte","uebergabe","mieter","vertrag","zaehler","strom","ausstattung","docs","daten"]) { await p.click(`[data-utab="${t}"]`); await p.waitForTimeout(100); }
    await p.click('[data-utab="zaehler"]'); console.log("unit tabs ok");
    await p.click('[data-utab="mieter"]'); await p.waitForTimeout(100);
    const wgb = await p.$("[data-wgb]");
    if (wgb) { const pop = p.waitForEvent("popup"); await wgb.click(); const w = await pop; await w.waitForLoadState(); console.log("WGB:", (await w.innerText("body")).replace(/\s+/g, " ").slice(0, 260)); await w.close(); } else errs.push("Kein Knopf Wohnungsgeberbestätigung");
    await p.evaluate(() => (location.hash = "#v-meter")); await p.waitForTimeout(150);
    await p.click("#heatsend"); await p.waitForTimeout(150); const hi = await p.$eval("#toast, .toast", (e) => e.textContent).catch(() => "?"); console.log("HEATINFO:", hi); if (!/an \d+ Mietparteien/.test(hi)) errs.push("Verbrauchsinformation nicht gesendet");
    // Nebenkostenabrechnung: Kosten eintragen, Ergebnis prüfen, an Mieter senden (Demo-Kosten vorher leeren)
    await p.goto(url + "?hwtest"); await p.waitForTimeout(400); await p.evaluate(() => { const H = window.__hw; H.S.nk = { periods: {} }; H.save(); H.render(); });
    await p.evaluate(() => (location.hash = "#v-nk")); await p.waitForTimeout(200);
    for (const [k, a] of [["Grundsteuer", "1200"], ["Heizung", "4800"], ["Müllabfuhr", "600"]]) {
      await p.selectOption('#f-nkcost select[name="kind"]', k); await p.fill('#f-nkcost input[name="amount"]', a);
      await p.click('#f-nkcost button[type="submit"]'); await p.waitForTimeout(150);
    }
    const nk = await p.$$eval("#view tbody tr", (rs) => rs.map((r) => r.innerText.replace(/\s+/g, " ").trim()));
    console.log("NK rows:", nk.length); nk.forEach((r) => console.log("  ", r));
    const sumShares = await p.evaluate(() => [...document.querySelectorAll("#view .tbl tbody tr td:nth-child(3)")].map((t) => Number(t.textContent.replace(/[^0-9,]/g, "").replace(",", "."))).reduce((a, b) => a + b, 0));
    console.log("NK Summe Anteile:", sumShares.toFixed(2), "(soll 6600.00)");
    if (Math.abs(sumShares - 6600) > 0.05) errs.push("NK: Anteile ergeben nicht die Gesamtkosten");
    // Finanzen: Kontoauszug (Windows-1252 wie viele Banken) einlesen, Steuer und DATEV
    await p.evaluate(() => (location.hash = "#v-fin")); await p.waitForTimeout(150);
    await p.click('[data-fy="2025"]'); await p.waitForTimeout(100);
    await p.setInputFiles("#finfile", new URL("./daten/kontoauszug.csv", import.meta.url).pathname); await p.waitForTimeout(400);
    console.log("FIN toast:", await p.$eval(".toast, #toast", (e) => e.textContent).catch(() => "?"));
    await p.click('[data-ff="all"]'); await p.waitForTimeout(100);
    const fin = await p.$$eval("#view .ftbl tbody tr", (rs) => rs.map((r) => [...r.querySelectorAll("td")].slice(0, 5).map((td) => { const s = td.querySelector("select"); return s ? s.options[s.selectedIndex].text : td.innerText.replace(/\s+/g, " ").slice(0, 40); }).join(" | ")));
    fin.forEach((r) => console.log("  ", r));
    const taxRows = await p.$$eval("#view section:nth-of-type(4) tbody tr", (rs) => rs.map((r) => r.innerText.replace(/\s+/g, " ")));
    console.log("STEUER:", taxRows.join(" / "));
    const dl = p.waitForEvent("download"); await p.click("#fdatev"); const f = await dl; const buf = await (await import("node:fs/promises")).readFile(await f.path());
    console.log("DATEV:", f.suggestedFilename(), buf.length, "Bytes, Kopf:", buf.toString("latin1").split("\r\n")[0].slice(0, 80));
    if (!buf.toString("latin1").startsWith('"EXTF";700;21')) errs.push("DATEV-Kopf falsch");
    const pop = p.waitForEvent("popup"); await p.click("#ftaxsheet"); const w = await pop; await w.waitForLoadState();
    console.log("ANLAGE V:", (await w.innerText("body")).replace(/\s+/g, " ").slice(0, 400)); await w.close();
    // Umzug aus Excel: eingefügte Tabelle
    await p.evaluate(() => (location.hash = "#v-units")); await p.waitForTimeout(150);
    await p.click("#impbtn"); await p.fill("#imptext", "Haus\tWohnung\tFläche\tMieter\tEinzug\tKaltmiete\tNebenkosten\n14\tDG\t55,5\tFrau Test\t01.05.2024\t500\t150\n14\tEG\t70\t\t\t\t");
    await p.click("#impcheck"); await p.waitForTimeout(100); await p.click("#impgo"); await p.waitForTimeout(150);
    console.log("IMPORT:", await p.evaluate(() => document.body.innerText.includes("Nr. 14") || [...document.querySelectorAll(".ucard")].map((c) => c.innerText).join(" ").includes("DG")));
    // Solar: Anlage anlegen, zwei Portal-Exporte und eine Ablesung (Demo-Anlage vorher entfernen)
    await p.goto(url + "?hwtest"); await p.waitForTimeout(400); await p.evaluate(() => { const H = window.__hw; H.S.solar = { plants: [], cfg: { feedCt: 7.9, priceCt: 35 } }; H.save(); H.render(); });
    await p.evaluate(() => (location.hash = "#v-solar")); await p.waitForTimeout(150);
    await p.fill('#f-solarnew input[name="name"]', "Dach Süd"); await p.fill('#f-solarnew input[name="kwp"]', "9,8"); await p.click('#f-solarnew button[type="submit"]'); await p.waitForTimeout(150);
    await p.click('[data-sy="2025"]'); await p.waitForTimeout(100);
    for (const f of ["sma-monate.csv", "solaredge-export.csv"]) { await p.setInputFiles("#sfile", new URL("./daten/" + f, import.meta.url).pathname); await p.waitForTimeout(250); }
    console.log("SOLAR Kacheln:", (await p.$$eval("#view .row .box", (b) => b.map((x) => x.textContent.replace(/\s+/g, " ")))).join(" | "));
    console.log("SOLAR Tabelle Jul:", await p.$eval("#view details table tbody tr:nth-child(7)", (r) => [...r.cells].map(c=>c.textContent).join(" ").replace(/\s+/g, " ")));
    await p.fill('#f-sread input[name="d"]', "2025-11-01"); await p.fill('#f-sread input[name="prod"]', "10000"); await p.click('#f-sread button[type="submit"]'); await p.waitForTimeout(100);
    await p.fill('#f-sread input[name="d"]', "2025-12-01"); await p.fill('#f-sread input[name="prod"]', "10300"); await p.click('#f-sread button[type="submit"]'); await p.waitForTimeout(100);
    console.log("SOLAR Tabelle Nov:", await p.$eval("#view details table tbody tr:nth-child(11)", (r) => [...r.cells].map(c=>c.textContent).join(" ").replace(/\s+/g, " ")));
    await p.screenshot({ path: "/tmp/solar.png", fullPage: true });
    await p.evaluate(() => (location.hash = "#v-nk")); await p.waitForTimeout(150);
    // CO2-Kostenaufteilung: 9.000 kg, 405 € auf die Heizung
    await p.fill('[data-nkco2="kg"]', "9000"); await p.press('[data-nkco2="kg"]', "Tab"); await p.waitForTimeout(100);
    await p.fill('[data-nkco2="eur"]', "405"); await p.press('[data-nkco2="eur"]', "Tab"); await p.waitForTimeout(150);
    console.log("CO2:", await p.$eval("#view", (v) => [...v.querySelectorAll("section")].map((x) => x.innerText).find((t) => t.includes("Vermieter trägt"))?.split("\n").pop()));
    const sum2 = await p.evaluate(() => [...document.querySelectorAll("#view .tbl tbody tr td:nth-child(3)")].map((t) => Number(t.textContent.replace(/[^0-9,]/g, "").replace(",", "."))).reduce((a, b) => a + b, 0));
    console.log("NK Summe nach CO2:", sum2.toFixed(2));
    if (Math.abs(sum2 - (6600 - 202.5)) > 0.05) errs.push("CO2: Vermieteranteil falsch abgezogen");
    const send = await p.$("[data-nksend]");
    if (send) { await send.click(); await p.waitForTimeout(200); console.log("NK gesendet:", await p.$$eval(".pill.p-ok", (x) => x.map((y) => y.textContent).join(" | "))); }
  }
  if (d === "t1") { await p.evaluate(() => (location.hash = "#t-meter")); await p.waitForTimeout(150); console.log("T1 Verbrauchsinfo:", await p.$eval("#view", (v) => (v.querySelector("section.box h3")?.textContent || "") + " | " + (v.querySelector("section.box tbody tr")?.innerText.replace(/\s+/g, " ") || "keine"))); }
  if (d === "owner") { await p.evaluate(() => (location.hash = "#o-solar")); await p.waitForTimeout(150); console.log("owner solar:", await p.$eval("#view h2", (e) => e.textContent)); }
  await p.click("[data-logout]", { timeout: 2000 }).catch(() => {});
}
// Mieter-Funktionen: Fristen, Umzug, Balkonkraftwerk-Antrag und Genehmigung, Kaution
{
  await p.evaluate(() => { localStorage.clear(); }); await p.goto(url); await p.waitForTimeout(500);
  await p.$eval('[data-ademo="landlord"]', (e) => e.click()); await p.waitForTimeout(300);
  await p.evaluate(() => (location.hash = "#v-dmg")); await p.waitForTimeout(150);
  const vd = await p.$eval("#view", (v) => v.innerText);
  if (!/Rückmeldung (bis|überfällig)/.test(vd)) errs.push("Fristen fehlen in v-dmg");
  await p.evaluate(() => (location.hash = "#v-units")); await p.waitForTimeout(150);
  await p.click(".ucard"); await p.waitForTimeout(150); await p.click('[data-utab="mieter"]'); await p.waitForTimeout(100);
  const ms = await p.$("[data-movesend]");
  if (ms) { await ms.click(); await p.waitForTimeout(100); console.log("Umzug:", await p.$eval("#toast, .toast", (e) => e.textContent).catch(() => "?")); } else errs.push("Kein Knopf Umzugs-Checkliste");
  await p.click('[data-utab="mieter"]').catch(() => {}); await p.waitForTimeout(100);
  await p.click("[data-as]"); await p.waitForTimeout(250);
  await p.evaluate(() => (location.hash = "#t-flat")); await p.waitForTimeout(150);
  await p.click("#bkwbtn"); await p.waitForTimeout(100);
  await p.check('#f-bkw [name="ins"]'); await p.fill('#f-bkw [name="dev"]', "Testgerät 2 x 450 Wp");
  await p.click('#f-bkw button[type="submit"]'); await p.waitForTimeout(200);
  if (!/Antrag liegt beim Vermieter/.test(await p.$eval("#view", (v) => v.innerText))) errs.push("BKW: Antrag nicht gespeichert");
  await p.evaluate(() => (location.hash = "#t-msg")); await p.waitForTimeout(150);
  if (!/Umzugs-Checkliste/.test(await p.$eval("#view", (v) => v.innerText))) errs.push("Umzug: Nachricht kommt beim Mieter nicht an");
  await p.click("[data-endprev]").catch(() => {}); await p.waitForTimeout(250);
  await p.evaluate(() => (location.hash = "#v-dmg")); await p.waitForTimeout(150);
  const bf = await p.$("[data-bkwform] button[value='1']");
  if (bf) { await bf.click(); await p.waitForTimeout(200); console.log("BKW:", await p.$eval("#toast, .toast", (e) => e.textContent).catch(() => "?")); } else errs.push("BKW: kein Genehmigungsformular beim Vermieter");
  if (!/Genehmigt am/.test(await p.$eval("#view", (v) => v.innerText))) errs.push("BKW: Entscheidung nicht sichtbar");
  const n = (await p.$$(".ucard")).length; let found = false;
  await p.evaluate(() => (location.hash = "#v-units")); await p.waitForTimeout(150);
  const total = (await p.$$(".ucard")).length; void n;
  for (let i = 0; i < total && !found; i++) {
    await p.evaluate(() => (location.hash = "#v-units")); await p.waitForTimeout(120);
    await (await p.$$(".ucard"))[i].click(); await p.waitForTimeout(120);
    await p.click('[data-utab="vertrag"]'); await p.waitForTimeout(100);
    const kb = await p.$("[data-kaution]");
    if (kb) {
      found = true; await kb.click(); await p.waitForTimeout(100);
      await p.fill("[data-kform] [name='ded']", "Wand im Flur neu streichen; 180");
      const pop = p.waitForEvent("popup"); await p.click("[data-kform] button[type='submit']"); const w = await pop; await w.waitForLoadState();
      const tx = (await w.innerText("body")).replace(/\s+/g, " "); console.log("Kaution:", tx.slice(0, 300));
      const mm = tx.match(/Kaution ([\d.]+,\d\d).*Auszahlung an Sie ([\d.]+,\d\d)/); const nv = (x) => Number(x.replace(/\./g, "").replace(",", ".")); if (!mm || Math.abs(nv(mm[1]) - 180 - nv(mm[2])) > 0.01) errs.push("Kaution: Auszahlung falsch"); await w.close();
    }
  }
  if (!found) errs.push("Kaution: kein früherer Mieter mit Knopf");
}

// Vorjahresvergleich: Kosten 2025 ins Jahr 2026 übernehmen, einen Betrag erhöhen, Abrechnung ansehen
{
  await p.evaluate(() => (location.hash = "#v-nk")); await p.waitForTimeout(150);
  await p.click('[data-nky="2025"]'); await p.waitForTimeout(150);
  for (const [k, a] of [["Grundsteuer", "1200"], ["Müllabfuhr", "900"]]) { await p.selectOption('#f-nkcost select[name="kind"]', k); await p.fill('#f-nkcost input[name="amount"]', a); await p.click('#f-nkcost button[type="submit"]'); await p.waitForTimeout(150); }
  await p.click('[data-nky="2026"]'); await p.waitForTimeout(150);
  await p.click("#nkprev"); await p.waitForTimeout(150); console.log("NKPREV:", await p.$eval("#toast, .toast", (e) => e.textContent).catch(() => "?"), await p.$$eval("[data-nky]", (x) => x.map((y) => y.textContent + y.getAttribute("aria-pressed")).join(",")));
  const a0 = await p.$("[data-nkca='0']"); const v0 = await a0.inputValue(); const nv = Number(v0.replace(/\./g, "").replace(",", "."));
  await a0.fill(String(Math.round(nv * 1.3)).replace(".", ",")); await a0.press("Tab"); await p.waitForTimeout(150);
  const pop = p.waitForEvent("popup"); await p.click("[data-nkshow]"); const w = await pop; await w.waitForLoadState();
  const tx = (await w.innerText("body")).replace(/\s+/g, " "); const i = tx.indexOf("Vergleich mit dem Vorjahr");
  console.log("VORJAHR:", i >= 0 ? tx.slice(i, i + 260) : "fehlt"); if (i < 0 || !/Größte Änderungen/.test(tx)) errs.push("Vorjahresvergleich fehlt"); await w.close();
}

// Personen und Rollen: Team einladen, Hausmeister-Aufgabe vergeben
{
  await p.evaluate(() => { localStorage.clear(); }); await p.goto(url); await p.waitForTimeout(400);
  await p.$eval('[data-ademo="landlord"]', (e) => e.click()); await p.waitForTimeout(300);
  await p.evaluate(() => (location.hash = "#v-tenants")); await p.waitForTimeout(150);
  if (!/Wer macht was/.test(await p.$eval("#view", (v) => v.innerText))) errs.push("Personen: Übersicht fehlt");
  await p.click('button[data-open="v-tenants|__team"]:not(.srow)'); await p.waitForTimeout(150);
  await p.fill('#f-teaminv [name="name"]', "Frau Kranz"); await p.selectOption('#f-teaminv [name="role"]', "manager"); await p.click('#f-teaminv button[type="submit"]'); await p.waitForTimeout(200);
  const tv = await p.$eval("#view", (v) => v.innerText); console.log("TEAM:", (tv.match(/Code für .{0,80}/) || ["fehlt"])[0]);
  if (!/Code für Frau Kranz \(Verwaltung\)/.test(tv)) errs.push("Team: Einladungscode fehlt");
  await p.click('[data-tasknew="__janitor"]'); await p.waitForTimeout(200);
  const sel = await p.$eval('#f-assign [name="unit"]', (s) => s.value).catch(() => "keins");
  console.log("Aufgabe vergeben, vorausgewählt:", sel); if (sel !== "__janitor") errs.push("Aufgabe: Hausmeister nicht vorausgewählt");
}

// Startklar: Schritte, Einladungsbriefe, Export und Wieder-Import ohne Doppelte
{
  await p.evaluate(() => { localStorage.clear(); }); await p.goto(url); await p.waitForTimeout(400);
  await p.$eval('[data-ademo="landlord"]', (e) => e.click()); await p.waitForTimeout(300);
  await p.evaluate(() => (location.hash = "#v-start")); await p.waitForTimeout(150);
  const sv = await p.$eval("#view", (v) => v.innerText); console.log("STARTKLAR:", (sv.match(/Startklar.{0,30}/s) || ["fehlt"])[0].replace(/\s+/g, " "));
  if (!/Startklar in 10 Minuten/.test(sv)) errs.push("Startklar-Box fehlt");
  const pop = p.waitForEvent("popup"); await p.click("#st-letters"); const w = await pop; await w.waitForLoadState();
  const n = await w.$$eval(".pg", (x) => x.length); const c = await w.$eval(".code", (e) => e.textContent).catch(() => ""); console.log("BRIEFE:", n, "erster Code", c); if (!n || !c) errs.push("Einladungsbriefe leer"); await w.close();
  await p.evaluate(() => (location.hash = "#v-units")); await p.waitForTimeout(150);
  const dl = p.waitForEvent("download"); await p.click("#exportcsv"); const d = await dl; const path = await d.path();
  const csv = (await import("node:fs")).readFileSync(path, "utf8"); const lines = csv.trim().split(/\r?\n/); console.log("EXPORT:", lines.length - 1, "Zeilen |", lines[1]);
  const before = await p.$$eval(".ucard", (x) => x.length);
  await p.click("#impbtn"); await p.waitForTimeout(100); await p.fill("#imptext", csv.replace(/^﻿/, "")); await p.click("#impcheck"); await p.waitForTimeout(200);
  const ok = await p.$("#impgo"); if (ok) { await ok.click(); await p.waitForTimeout(200); }
  await p.evaluate(() => (location.hash = "#v-units")); await p.waitForTimeout(150);
  const after = await p.$$eval(".ucard", (x) => x.length); console.log("WIEDER-IMPORT Wohnungen:", before, "->", after, ok ? "" : "(kein Übernehmen-Knopf gefunden)");
  if (after !== before) errs.push("Wieder-Import erzeugt doppelte Wohnungen");
}


// Excel-Export einer Verwaltung (.xlsx) direkt übernehmen
{
  await p.evaluate(() => (location.hash = "#v-units")); await p.waitForTimeout(150);
  const before = await p.$$eval(".ucard", (x) => x.length);
  await p.click("#impbtn"); await p.waitForTimeout(100);
  await p.setInputFiles("#impfile", new URL("./daten/verwaltung-export.xlsx", import.meta.url).pathname); await p.waitForTimeout(400);
  const prev = await p.$eval("#view .ftbl tbody", (t) => [...t.rows].map((r) => r.innerText.replace(/\s+/g, " ")).join(" | ")).catch(() => "keine Vorschau");
  console.log("XLSX:", prev);
  if (!/14 EG links 64,5 Anna Berger 01\.04\.2021 610,00 € 210,00 €/.test(prev)) errs.push("Excel-Import: Spalten falsch erkannt");
  await p.click("#impgo"); await p.waitForTimeout(250);
  await p.evaluate(() => (location.hash = "#v-units")); await p.waitForTimeout(150);
  const after = await p.$$eval(".ucard", (x) => x.length); console.log("XLSX Wohnungen:", before, "->", after); if (after !== before + 3) errs.push("Excel-Import: Wohnungen nicht angelegt");
}

// WEG-Verwaltung: einschalten, Anteile, Wirtschaftsplan, Abrechnung, Versammlung, Beschluss-Sammlung
{
  await p.evaluate(() => { localStorage.clear(); }); await p.goto(url); await p.waitForTimeout(400);
  await p.$eval('[data-ademo="landlord"]', (e) => e.click()); await p.waitForTimeout(300);
  // Demo bringt ein WEG-Beispiel mit; für die Rechenprüfung leer beginnen
  await p.goto(url + "?hwtest"); await p.waitForTimeout(400); await p.evaluate(() => { const H = window.__hw; H.S.weg = { on: true }; H.save(); H.render(); });
  await p.evaluate(() => (location.hash = "#v-weg")); await p.waitForTimeout(150);
  if ((await p.$eval("#view h2", (e) => e.textContent)) !== "WEG-Verwaltung") errs.push("WEG: Seite fehlt");
  const ids = await p.$$eval("#f-wegown input[name^='m_']", (x) => x.map((i) => i.name));
  for (const [i, n] of ids.entries()) { await p.fill(`#f-wegown [name="${n}"]`, i === 0 ? "100" : String(Math.round(900 / (ids.length - 1) * 10) / 10).replace(".", ",")); }
  await p.fill(`#f-wegown [name="${ids[0].replace("m_", "n_")}"]`, "Eheleute Muster"); await p.click("#f-wegown button[type=submit]"); await p.waitForTimeout(150);
  console.log("WEG MEA:", await p.$eval("#view", (v) => (v.innerText.match(/Summe der Anteile: [\d.,]+/) || ["?"])[0]));
  await p.click('[data-wtab="plan"]'); await p.waitForTimeout(100);
  for (const [k, a] of [["Verwaltervergütung", "3600"], ["Gebäudeversicherung", "2400"]]) { await p.selectOption("#f-wegplan [name=kind]", k); await p.fill("#f-wegplan [name=amount]", a); await p.click("#f-wegplan button[type=submit]"); await p.waitForTimeout(120); }
  await p.selectOption("#f-wegplan [name=kind]", "Hausmeister"); await p.selectOption("#f-wegplan [name=key]", "units"); await p.fill("#f-wegplan [name=amount]", "1100"); await p.click("#f-wegplan button[type=submit]"); await p.waitForTimeout(120);
  await p.fill("[data-wpres]", "6000"); await p.press("[data-wpres]", "Tab"); await p.waitForTimeout(150);
  const first = await p.$eval("#view .tbl tbody tr", (r) => r.innerText.replace(/\s+/g, " ")); console.log("WEG Hausgeld 1. Wohnung:", first);
  // 100/1000 von 12000 = 1200 + 1100/11 = 100 → 1300/Jahr → 108,34 €/Monat (aufgerundet)
  if (!/108,34 €/.test(first)) errs.push("WEG: Hausgeld falsch");
  let pop = p.waitForEvent("popup"); await p.click("#wpletters"); let w = await pop; await w.waitForLoadState(); console.log("WEG Pläne:", await w.$$eval(".pg", (x) => x.length)); await w.close();
  await p.click('[data-wtab="abr"]'); await p.waitForTimeout(100); await p.click("#waplan"); await p.waitForTimeout(150);
  await p.fill('[data-wa="reserveStart"]', "20000"); await p.press('[data-wa="reserveStart"]', "Tab"); await p.waitForTimeout(150);
  const ab = await p.$eval("#view .tbl tbody tr", (r) => r.innerText.replace(/\s+/g, " ")); console.log("WEG Abrechnung 1. Wohnung:", ab);
  pop = p.waitForEvent("popup"); await p.click("#waletters"); w = await pop; await w.waitForLoadState(); const vb = (await w.innerText("body")).replace(/\s+/g, " "); console.log("WEG Vermögensbericht:", (vb.match(/Vermögensbericht.{0,200}/) || ["fehlt"])[0]); if (!/26\.000,00/.test(vb)) errs.push("WEG: Rücklage am Jahresende falsch"); await w.close();
  await p.click('[data-wtab="vers"]'); await p.waitForTimeout(100); await p.fill("#f-wegmeet [name=place]", "Gemeindesaal"); await p.click("#f-wegmeet button[type=submit]"); await p.waitForTimeout(150);
  pop = p.waitForEvent("popup"); await p.click("[data-winv]"); w = await pop; await w.waitForLoadState(); console.log("WEG Einladungen:", await w.$$eval(".pg", (x) => x.length)); await w.close(); await p.waitForTimeout(150);
  await p.fill("#f-wegvote [name=yes_0]", "8"); await p.fill("#f-wegvote [name=no_0]", "2"); await p.fill("#f-wegvote [name=yes_1]", "3"); await p.fill("#f-wegvote [name=no_1]", "6");
  pop = p.waitForEvent("popup"); await p.click('#f-wegvote button[name=close]'); w = await pop; await w.waitForLoadState(); const pr = (await w.innerText("body")).replace(/\s+/g, " "); console.log("WEG Niederschrift:", pr.slice(0, 200)); await w.close();
  await p.click('[data-wtab="bes"]'); await p.waitForTimeout(150);
  const bs = await p.$eval("#view", (v) => v.innerText.replace(/\s+/g, " ")); console.log("WEG Beschlüsse:", (bs.match(/Nr\. 1 .{0,120}/) || ["fehlt"])[0]);
  if (!/Nr\. 3 .*abgelehnt[\s\S]*Nr\. 1 .*angenommen/.test(bs) && !/Nr\. 2 .*abgelehnt/.test(bs)) errs.push("WEG: Beschluss-Sammlung falsch");
}

// Eigentümer: Unterlagen senden, Ansicht als Eigentümer, Hausgeld-Abgleich
{
  await p.evaluate(() => (location.hash = "#v-weg")); await p.waitForTimeout(150);
  await p.click('[data-wtab="plan"]'); await p.waitForTimeout(100); await p.click("#wpsend"); await p.waitForTimeout(150);
  await p.click('[data-wtab="hg"]'); await p.waitForTimeout(150);
  const fs = await import("node:fs"); const y = new Date().getFullYear();
  const csv = "Buchungstag;Name Zahlungsbeteiligter;Verwendungszweck;Betrag\r\n" + `03.01.${y};Eheleute Muster;Hausgeld Januar;108,34\r\n03.02.${y};Eheleute Muster;Hausgeld Februar;108,34\r\n05.02.${y};Unbekannt GmbH;Gutschrift;50,00\r\n`;
  fs.writeFileSync("/tmp/weg-konto.csv", csv);
  await p.setInputFiles("#wbfile", "/tmp/weg-konto.csv"); await p.waitForTimeout(300);
  const hg = await p.$eval("#view .tbl tbody tr", (r) => r.innerText.replace(/\s+/g, " ")); console.log("HAUSGELD 1. Wohnung:", hg);
  if (!/216,68 €/.test(hg)) errs.push("Hausgeld: Zahlungen nicht zugeordnet");
  if (!/Nicht zugeordnet/.test(await p.$eval("#view", (v) => v.innerText))) errs.push("Hausgeld: offene Zahlung fehlt");
  await p.click('[data-wtab="eig"]'); await p.waitForTimeout(100);
  await p.click("[data-aseig]"); await p.waitForTimeout(250);
  const ev = await p.$eval("#view", (v) => v.innerText.replace(/\s+/g, " ")); console.log("EIGENTÜMER-ANSICHT:", ev.slice(0, 240));
  if (!/108,34 €/.test(ev)) errs.push("Eigentümer sieht sein Hausgeld nicht");
  const nav = await p.$$eval("#nav a", (as) => as.map((a) => a.getAttribute("href")).join(" ")); console.log("Eigentümer-Menü:", nav);
  await p.evaluate(() => (location.hash = "#e-res")); await p.waitForTimeout(150);
  if (!/Nr\. 1/.test(await p.$eval("#view", (v) => v.innerText))) errs.push("Eigentümer sieht keine Beschlüsse");
  await p.evaluate(() => (location.hash = "#e-dmg")); await p.waitForTimeout(150);
  await p.fill("#f-edmg [name=title]", "Haustür klemmt"); await p.click("#f-edmg button[type=submit]"); await p.waitForTimeout(150);
  if (!/Haustür klemmt/.test(await p.$eval("#view", (v) => v.innerText))) errs.push("Eigentümer-Meldung fehlt");
  await p.click("[data-endprev]").catch(() => {}); await p.waitForTimeout(200);
}

console.log("ERRORS:", errs.length ? errs.join("\n") : "none");
await b.close();

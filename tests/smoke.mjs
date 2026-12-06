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
    // Nebenkostenabrechnung: Kosten eintragen, Ergebnis prüfen, an Mieter senden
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
    // Solar: Anlage anlegen, zwei Portal-Exporte und eine Ablesung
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
console.log("ERRORS:", errs.length ? errs.join("\n") : "none");
await b.close();

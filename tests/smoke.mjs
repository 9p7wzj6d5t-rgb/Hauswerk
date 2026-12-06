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
    const send = await p.$("[data-nksend]");
    if (send) { await send.click(); await p.waitForTimeout(200); console.log("NK gesendet:", await p.$$eval(".pill.p-ok", (x) => x.map((y) => y.textContent).join(" | "))); }
  }
  await p.click("[data-logout]", { timeout: 2000 }).catch(() => {});
}
console.log("ERRORS:", errs.length ? errs.join("\n") : "none");
await b.close();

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
  }
  await p.click("[data-logout]", { timeout: 2000 }).catch(() => {});
}
console.log("ERRORS:", errs.length ? errs.join("\n") : "none");
await b.close();

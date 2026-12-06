// Bildschirmfotos aller Seiten je Demo-Rolle (für die Durchsicht vor einer Vorstellung)
import { chromium } from "playwright-core";
import fs from "node:fs";
const url = process.argv[2]; const out = process.argv[3] || "/tmp/shots"; const W = Number(process.argv[4] || 1280);
const roles = (process.argv[5] || "owner,landlord,janitor,t1,t3,eigner").split(",");
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await b.newPage({ viewport: { width: W, height: 860 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/00-start.png`, fullPage: true });
for (const d of roles) {
  await p.evaluate(() => localStorage.clear()); await p.goto(url); await p.waitForTimeout(500);
  const btn = await p.$(`[data-ademo="${d}"]`); if (!btn) { console.log("keine Demo", d); continue; }
  await btn.click(); await p.waitForTimeout(400);
  const routes = await p.$$eval("#nav a", (as) => as.map((a) => a.getAttribute("href")));
  let i = 0;
  for (const r of routes) {
    await p.evaluate((h) => (location.hash = h), r); await p.waitForTimeout(250);
    await p.screenshot({ path: `${out}/${d}-${String(++i).padStart(2, "0")}-${r.slice(1)}.png`, fullPage: true });
  }
  console.log(d, routes.join(" "));
}
console.log("JS-Fehler:", errs.length ? errs : "keine");
await b.close();

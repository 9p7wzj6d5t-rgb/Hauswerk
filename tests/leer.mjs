// Neues, leeres Konto ohne Beispieldaten: jede Seite jeder Rolle muss ohne Fehler und mit sinnvollen Leer-Texten laufen.
import { chromium } from "playwright-core";
const url = process.argv[2];
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const BAD = /\bundefined\b|\bNaN\b|\[object Object\]|Invalid Date|\bInfinity\b/;
let n = 0; const bad = [];
for (const role of ["landlord", "owner", "janitor"]) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); let cur = "";
  p.on("pageerror", (e) => bad.push(`${role} ${cur}: JS-Fehler ${e.message}`));
  await p.goto(url + "?hwtest"); await p.evaluate(() => localStorage.clear()); await p.goto(url + "?hwtest"); await p.waitForTimeout(300);
  await p.evaluate((role) => { const H = window.__hw; const S = H.blank(); S.demo = true; S.role = role; S.session = { role, name: "Test", email: "t@example.de", at: Date.now() }; H.S = S; H.save(); location.hash = ""; H.render(); }, role);
  await p.waitForTimeout(300);
  const routes = await p.$$eval("#nav a", (as) => as.map((a) => a.getAttribute("href")));
  for (const r of routes) {
    cur = r; await p.goto(url + "?hwtest" + r); await p.waitForTimeout(200); n++;
    const t = await p.evaluate(() => document.querySelector("#view")?.innerText || "");
    if (r === routes[1]) console.log(role, r, "→", t.replace(/\s+/g, " ").slice(0, 160));
    if (BAD.test(t)) bad.push(`${role} ${r}: kaputter Text „${t.slice(Math.max(0, t.search(BAD) - 50), t.search(BAD) + 20).replace(/\s+/g, " ")}“`);
    if (t.trim().length < 15) bad.push(`${role} ${r}: Seite fast leer („${t.trim()}“)`);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2); if (sw) bad.push(`${role} ${r}: breiter als Bildschirm`);
  }
  await p.close();
}
console.log(bad.length ? bad.join("\n") : "keine Funde"); console.log(`${n} leere Seiten geprüft`);
await b.close();

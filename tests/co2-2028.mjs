// CO2KostAufG: Stufenmodell bis 2027, ab 2028 wahlweise 50:50 mit Gasnetzentgelt
import { chromium } from "playwright-core";
const url = process.argv[2] || "http://localhost:4173/";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await b.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url + "?hwtest"); await p.waitForTimeout(400);
await p.$eval('[data-ademo="landlord"]', (e) => e.click()); await p.waitForTimeout(300);
const r = await p.evaluate(() => { const H = window.__hw;
  const a = H.co2Info({ from: "2027-01-01", co2: { kg: 20000, eur: 1100, mode: "halb", net: 400 } }, "2");
  const b = H.co2Info({ from: "2028-01-01", co2: { kg: 20000, eur: 1100, mode: "halb", net: 400 } }, "2");
  const c = H.co2Info({ from: "2028-01-01", co2: { kg: 20000, eur: 1100 } }, "2");
  return { a: a && a.half, aPct: a?.landlordPct, b: b?.landlordEur, bHalf: b?.half, c: !!c && !c.half }; });
console.log(JSON.stringify(r));
if (r.a || r.b !== 750 || !r.bHalf || !r.c) errs.push("Rechenfehler");
console.log(errs.length ? "CO2 FEHLER " + errs.join(" | ") : "CO2 OK");
await b.close(); process.exit(errs.length ? 1 : 0);

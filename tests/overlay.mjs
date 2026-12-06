// Ohne Pop-ups (wie in der Vorschau) öffnen Dokumente in einem Overlay
import { chromium } from "playwright-core";
const url = process.argv[2] || "http://localhost:4173/";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await b.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.addInitScript(() => { window.open = () => null; });
await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url); await p.waitForTimeout(400);
await p.$eval('[data-ademo="landlord"]', (e) => e.click()); await p.waitForTimeout(300);
await p.evaluate(() => (location.hash = "#v-nk")); await p.waitForTimeout(300);
await p.click("[data-nkshow]"); await p.waitForTimeout(300);
const txt = await p.frameLocator(".docov iframe").locator("body").innerText();
const ok1 = /Betriebskostenabrechnung|Nebenkostenabrechnung/.test(txt);
await p.click("[data-dclose]"); const gone = !(await p.$(".docov"));
console.log(ok1 && gone && !errs.length ? "OVERLAY OK" : "OVERLAY FEHLER " + JSON.stringify({ ok1, gone, errs, txt: txt.slice(0, 100) }));
await b.close();

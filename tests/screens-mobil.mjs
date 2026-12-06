// Handy-Bildschirmfotos (390×844, Faktor 2) aus der Demo für Präsentation und Businessplan
import { chromium } from "playwright-core";
import fs from "node:fs";
const url = process.argv[2] || "http://localhost:4173/"; const out = process.argv[3] || "/tmp/screens";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
async function as(role) { await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url + "?hwtest"); await p.waitForTimeout(400); await p.$eval(`[data-ademo="${role}"]`, (e) => e.click()); await p.waitForTimeout(400); }
async function go(hash, scrollSel) { await p.evaluate((h) => (location.hash = h), hash); await p.waitForTimeout(350); if (scrollSel) { await p.$eval(scrollSel, (e) => e.scrollIntoView({ block: "start" })); await p.evaluate(() => window.scrollBy(0, -70)); } else await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200); }
const shot = async (n) => { await p.screenshot({ path: `${out}/${n}` }); console.log("ok", n); };

await as("landlord");
await go("#v-start"); await shot("01-vermieter-start.png");
await p.evaluate(() => { const H = window.__hw; H.S.ppDraft = null; H.save(); }); // fertiges Protokoll ansehen
await p.evaluate(() => { location.hash = "v-units"; }); await p.waitForTimeout(200);
await p.evaluate(() => { const b = document.createElement("button"); b.dataset.ppopen = "demo-pp-roth"; b.hidden = true; document.body.append(b); });
await go("#v-start"); // Protokoll über die Wohnungsakte öffnen
await p.evaluate(() => { location.hash = "v-units"; }); await p.waitForTimeout(250);
const opened = await p.evaluate(() => { const c = [...document.querySelectorAll(".ucard")].find((x) => /OG links/.test(x.innerText) && /Nr\. 2|Im Gehaak 2/.test(x.closest("section,div")?.innerText || "")); if (c) { c.click(); return true; } return false; });
await p.waitForTimeout(300);
if (opened) { const t = await p.$('[data-utab="uebergabe"]'); if (t) { await t.click(); await p.waitForTimeout(250); } const o = await p.$('[data-ppopen="demo-pp-roth"]'); if (o) { await o.click(); await p.waitForTimeout(400); await p.evaluate(() => window.scrollTo(0, 0)); await shot("02-uebergabe.png"); } else console.log("Protokoll-Knopf fehlt"); }
await go("#v-nk", "#view .tbl tbody"); await shot("03-nebenkosten.png");
await go("#v-weg"); await shot("04-weg.png");
await as("t1"); await go("#t-start"); await shot("05-mieter.png");
await as("janitor"); await go("#h-tasks"); await shot("06-hausmeister.png");
await as("owner"); await go("#o-start"); await shot("07-eigenheim.png");
await go("#o-solar"); await shot("08-solar.png");
console.log("JS-Fehler:", errs.length ? errs : "keine");
await b.close();

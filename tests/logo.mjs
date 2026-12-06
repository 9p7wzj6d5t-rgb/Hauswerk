// Logo auf Briefen und Löschfrist ehemaliger Mieter
import { chromium } from "playwright-core";
const url = process.argv[2] || "http://localhost:4173/";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] }); const p = await b.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(url + "?hwtest"); await p.waitForTimeout(800);
const r = await p.evaluate(async () => {
  const H = window.__hw; const out = {};
  let S = H.S; S.demo = true; S.role = "landlord";
  // 1x1 PNG
  S.house.logo = "img64:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  out.brand1 = H.brand("<html><body><p>x</p></body></html>").includes("<img src=\"data:image/png");
  out.brandPg = (H.brand('<body><div class="pg">a</div><div class="pg">b</div></body>').match(/<img/g) || []).length;
  S.house.logo = "img64:image/svg+xml;base64,PHN2Zz48L3N2Zz4="; out.svgBlocked = !H.brand("<body></body>").includes("<img");
  S.house.logo = "img64:image/png;base64,abc\"onerror=alert(1)"; out.xssBlocked = !H.brand("<body></body>").includes("<img");
  S.role = "tenant"; S.house.logo = "img64:image/png;base64,iVBO"; out.tenantNoBrand = !H.brand("<body></body>").includes("<img");
  S.role = "landlord"; delete S.house.logo;
  out.due = H.delDue({ active: false, out: "2022-05-01" }); out.dueActive = H.delDue({ active: true });
  return out;
});
console.log(JSON.stringify(r));
const ok = r.brand1 && r.brandPg === 2 && r.svgBlocked && r.xssBlocked && r.tenantNoBrand && r.due === "2025-12-31" && r.dueActive === "";
console.log(ok && !errs.length ? "LOGO OK" : "LOGO FEHLER " + errs.join("; "));
await b.close(); process.exit(ok ? 0 : 1);

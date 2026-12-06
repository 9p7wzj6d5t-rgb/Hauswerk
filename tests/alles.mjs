// Prüft jede Rolle, jede Seite, jeden Knopf und jedes Formular. Meldet Fehler, kaputte Texte, Überbreite und XSS.
import { chromium } from "playwright-core";
const url = process.argv[2]; const only = process.argv[3];
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ROLES = (only ? only.split(",") : ["owner", "landlord", "janitor", "t1", "t3"]);
const SKIP = /abmelden|demo zurück|konto löschen|löschen|entfernen|zugang entziehen|data-logout|reset/i;
const BAD = /\bundefined\b|\bNaN\b|\[object Object\]|Invalid Date|\bInfinity\b/;
const XSS = `<img src=x onerror="window.__xss=1">`;
const found = []; let clicks = 0, nForms = 0, pages = 0;
const add = (r, route, what, msg) => { const k = r + "|" + route + "|" + msg.slice(0, 120); if (!found.some((f) => f.k === k)) found.push({ k, r, route, what, msg }); };
const SEL = "#view button, #view [data-open], #view summary, #view a[href^='#'], #view [role=button]";
for (const role of ROLES) for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const ctx = await b.newContext({ viewport: vp, acceptDownloads: true }); const p = await ctx.newPage();
  let cur = { route: "", what: "" };
  p.on("pageerror", (e) => add(role, cur.route, cur.what, "JS-Fehler: " + e.message));
  p.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) add(role, cur.route, cur.what, "Konsole: " + m.text()); });
  ctx.on("page", async (pp) => { await pp.waitForTimeout(150); const t = await pp.evaluate(() => document.body?.innerText || "").catch(() => ""); if (BAD.test(t)) add(role, cur.route, cur.what, "Kaputter Text im Fenster: " + t.slice(Math.max(0, t.search(BAD) - 60), t.search(BAD) + 20).replace(/\s+/g, " ")); await pp.close().catch(() => {}); });
  p.on("dialog", (d) => { add(role, cur.route, cur.what, "Dialog: " + d.message()); d.dismiss().catch(() => {}); });
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url); await p.waitForTimeout(300);
  await p.$eval(`[data-ademo="${role}"]`, (e) => e.click()); await p.waitForTimeout(300);
  if (role === "landlord") { await p.evaluate(() => { const S = JSON.parse(localStorage.getItem("hauswerk.demo.v1")); S.weg = { ...(S.weg || {}), on: true }; localStorage.setItem("hauswerk.demo.v1", JSON.stringify(S)); }); await p.reload(); await p.waitForTimeout(300); }
  const routes = await p.$$eval("#nav a", (as) => as.map((a) => a.getAttribute("href")));
  const check = async (route, what) => {
    const v = await p.evaluate(() => ({ t: document.querySelector("#view")?.innerText || "", sw: document.documentElement.scrollWidth, iw: innerWidth, xss: !!window.__xss })).catch(() => null);
    if (!v) return;
    if (BAD.test(v.t)) add(role, route, what, "Kaputter Text: " + v.t.slice(Math.max(0, v.t.search(BAD) - 60), v.t.search(BAD) + 25).replace(/\s+/g, " "));
    if (v.sw > v.iw + 2) add(role, route, what, `Seite breiter als Bildschirm (${v.sw} > ${v.iw})`);
    if (v.xss) { add(role, route, what, "XSS: eingegebenes HTML wurde ausgeführt"); await p.evaluate(() => { window.__xss = 0; }); }
  };
  const openDetails = () => p.$$eval("#view details", (ds) => ds.forEach((d) => (d.open = true))).catch(() => {});
  for (const route of routes) {
    cur = { route, what: "Seite öffnen" };
    await p.goto(url + route); await p.waitForTimeout(250); await check(route, "Seite öffnen"); pages++;
    const a11y = await p.evaluate(() => { const o = [];
      document.querySelectorAll("#view input:not([type=hidden]), #view select, #view textarea").forEach((el) => { if (!el.closest("label") && !el.getAttribute("aria-label") && !(el.id && document.querySelector(`label[for="${el.id}"]`))) o.push("Feld ohne Beschriftung: " + (el.name || el.id || el.type)); });
      document.querySelectorAll("#view button").forEach((el) => { if (!(el.textContent.trim() || el.getAttribute("aria-label") || el.title)) o.push("Knopf ohne Text: " + el.outerHTML.slice(0, 80)); });
      document.querySelectorAll("#view img").forEach((el) => { if (!el.hasAttribute("alt")) o.push("Bild ohne Alternativtext"); });
      return o; });
    a11y.forEach((m) => add(role, route, "Barrierefreiheit", m));
    if (vp.width > 400) continue;
    const n = await p.$$eval(SEL, (els) => els.length);
    for (let i = 0; i < Math.min(n, 70); i++) {
      if (!p.url().endsWith(route)) { await p.goto(url + route); await p.waitForTimeout(150); }
      const els = await p.$$(SEL); const el = els[i]; if (!el) break;
      const label = ((await el.evaluate((e) => (e.textContent || e.getAttribute("aria-label") || "") + " " + [...e.attributes].map((a) => a.name).join(" ")).catch(() => "")) || "").replace(/\s+/g, " ").trim().slice(0, 70);
      if (SKIP.test(label) || !(await el.isVisible().catch(() => false))) continue;
      cur = { route, what: "Klick: " + label };
      try { await el.click({ timeout: 1500 }); clicks++; } catch (e) { continue; }
      await p.waitForTimeout(180); await check(route, cur.what);
      await p.keyboard.press("Escape").catch(() => {});
    }
    await p.goto(url + route); await p.waitForTimeout(200); await openDetails();
    const forms = await p.$$eval("#view form", (fs) => fs.map((f, i) => f.id || "#" + i));
    for (const fid of forms) for (const mode of ["extrem", "minus"]) {
      if (!p.url().endsWith(route)) { await p.goto(url + route); await p.waitForTimeout(150); }
      await openDetails();
      cur = { route, what: `Formular ${fid} (${mode})` };
      const ok = await p.evaluate(([fid, mode, XSS]) => {
        const f = fid.startsWith("#") ? document.querySelectorAll("#view form")[+fid.slice(1)] : document.getElementById(fid); if (!f) return false;
        f.querySelectorAll("input, textarea, select").forEach((el) => {
          if (el.type === "file" || el.type === "hidden") return;
          if (el.tagName === "SELECT") { el.selectedIndex = el.options.length - 1; return; }
          if (el.type === "checkbox") { el.checked = mode === "extrem"; return; }
          if (el.type === "date") { el.value = mode === "extrem" ? "2028-02-29" : "1999-12-31"; return; }
          if (el.type === "number") { el.value = mode === "extrem" ? "99999" : "-5"; return; }
          if (el.type === "email") { el.value = "a@b.de"; return; }
          if (el.type === "tel") { el.value = "+49 (0) 170 / 123-45"; return; }
          if (el.inputMode === "decimal") { el.value = mode === "extrem" ? "1.234.567,891" : "-12,5"; return; }
          el.value = mode === "extrem" ? XSS + " Ä&Ö\"ü' " + "x".repeat(400) : " ";
        });
        f.requestSubmit(); return true;
      }, [fid, mode, XSS]).catch((e) => { add(role, route, cur.what, "Formular-Test abgebrochen: " + e.message); return false; });
      if (ok) { nForms++; await p.waitForTimeout(250); await check(route, cur.what); }
    }
  }
  await ctx.close();
}
await b.close();
const by = {}; found.forEach((f) => { (by[f.msg] = by[f.msg] || []).push(`${f.r} ${f.route} ← ${f.what}`); });
for (const [m, w] of Object.entries(by)) console.log(`\n■ ${m}\n   ${w.slice(0, 4).join("\n   ")}${w.length > 4 ? `\n   (+${w.length - 4} weitere)` : ""}`);
console.log(`\nFUNDE: ${Object.keys(by).length} · ${pages} Seitenaufrufe, ${clicks} Klicks, ${nForms} Formular-Tests`);

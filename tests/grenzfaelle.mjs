// Grenzfälle der Rechenlogik: Datum, Fristen, Geld, Zähler, Kalender.
import { chromium } from "playwright-core";
const url = process.argv[2];
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await b.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(url + "?hwtest"); await p.evaluate(() => localStorage.clear()); await p.goto(url + "?hwtest"); await p.waitForTimeout(300);
await p.$eval('[data-ademo="landlord"]', (e) => e.click()); await p.waitForTimeout(300);
const res = await p.evaluate(() => {
  const H = window.__hw; const out = []; const t = (name, got, want) => out.push({ name, ok: JSON.stringify(got) === JSON.stringify(want), got, want });
  // Datum
  t("31. Januar + 1 Monat = 28. Februar", H.addMonthsD("2027-01-31", 1), "2027-02-28");
  t("29. Februar (Schaltjahr) + 12 Monate", H.addMonthsD("2028-02-29", 12), "2029-02-28");
  t("Zugang 6.12. → Beginn 3. Monat", H.monthPlus("2026-12-06", 3), "2027-03-01");
  t("Zugang 6.12. → Zustimmungsfrist Ende 2. Monat", H.monthEnd("2026-12-06", 2), "2027-02-28");
  t("Zugang 15.12.2027 → Frist im Schaltjahr", H.monthEnd("2027-12-15", 2), "2028-02-29");
  // Fälligkeit Miete: 3. Werktag ohne Sa/So/Feiertage
  t("Januar 2026: Neujahr zählt nicht", H.thirdWorkday("2026-01"), "2026-01-06");
  t("November 2026: beginnt am Sonntag", H.thirdWorkday("2026-11"), "2026-11-04");
  t("Mai 2026: 1. Mai ist Feiertag", H.thirdWorkday("2026-05"), "2026-05-06");
  t("April 2026: Karfreitag 3.4. und Ostermontag 6.4.", H.thirdWorkday("2026-04"), "2026-04-07");
  t("Ostern 2027", [...H.holidaysDE(2027)].includes("2027-03-29"), true);
  // Geld
  t("Kein −0,00 €", H.eur(-0.001), H.eur(0));
  t("Rundung 0,005", H.eur(0.005), H.eur(0.01));
  t("Tausenderpunkt und Komma", H.deNum("1.234,56"), 1234.56);
  t("Minus mit Komma", H.deNum("-12,5"), -12.5);
  t("Leere Eingabe = 0", H.deNum(""), 0);
  t("Punkt als Komma (84.5)", H.deNum("84.5"), 84.5);
  t("Zählerstand mit Punkt", H.deNum("14231.4"), 14231.4);
  t("Drei Nachkommastellen mit Komma", H.deNum("1234,567"), 1234.567);
  t("Tausenderpunkt ohne Komma", H.deNum("8.400"), 8400);
  t("Englisches Format", H.deNum("1,234.56"), 1234.56);
  // Zähler
  const m = { readings: [{ d: "2026-01-31", v: 100 }, { d: "2026-06-30", v: 200 }] };
  t("Negativer Zählerstand abgelehnt", !!H.readingErr(m, -5, "2026-07-01"), true);
  t("Kleinerer Stand als zuletzt abgelehnt", !!H.readingErr(m, 150, "2026-07-01"), true);
  t("Nachtrag zwischen zwei Ständen ok", H.readingErr(m, 150, "2026-03-31"), "");
  t("Nachtrag größer als späterer Stand abgelehnt", !!H.readingErr(m, 250, "2026-03-31"), true);
  t("Datum in der Zukunft abgelehnt", !!H.readingErr(m, 300, "2099-01-01"), true);
  t("Text statt Zahl abgelehnt", !!H.readingErr(m, NaN, "2026-07-01"), true);
  // Miete mit Verlauf
  const L = { cold: 700, start: "2020-01-01", history: [{ from: "2023-01-01", old: 600, cold: 650 }, { from: "2025-01-01", old: 650, cold: 700 }] };
  t("Miete 2022", H.rentAt(L, "2022-06-01"), 600); t("Miete 2024", H.rentAt(L, "2024-06-01"), 650); t("Miete heute", H.rentAt(L, "2026-06-01"), 700);
  t("Letzte Änderung", H.lastChange(L), "2025-01-01");
  // Mieterhöhung: Kappungsgrenze mit Verlauf
  const u = { size: 70, lease: { ...L, type: "Standard" } };
  let c = H.raiseCalc(u, { kind: "ms", send: "2026-12-06", vgl: 14, tight: false });
  t("Kappung: Basis vor 3 Jahren 650 + 20 % = 780", [c.base3, c.cap, c.cold, c.ok], [650, 780, 780, true]);
  c = H.raiseCalc(u, { kind: "ms", send: "2026-12-06", vgl: 14, tight: true });
  t("Kappung 15 %", [c.cap, c.cold], [747.5, 747.5]);
  c = H.raiseCalc(u, { kind: "ms", send: "2025-06-01", vgl: 14 });
  t("Zu früh nach letzter Erhöhung abgelehnt", c.ok, false);
  c = H.raiseCalc({ size: 0, lease: L }, { kind: "ms", send: "2026-12-06", vgl: 14 });
  t("Ohne Wohnfläche abgelehnt", c.ok, false);
  c = H.raiseCalc({ size: 70, lease: { ...L, type: "Staffelmiete" } }, { kind: "ms", send: "2026-12-06", vgl: 14 });
  t("Staffelmiete: keine Erhöhung nach § 558", c.ok, false);
  c = H.raiseCalc({ size: 70, lease: { cold: 500, start: "2026-02-15" } }, { kind: "ms", send: "2027-02-20", vgl: 14 });
  t("15-Monats-Sperre schiebt Beginn", c.from >= "2027-05-15", true);
  c = H.raiseCalc(u, { kind: "idx", send: "2026-12-06", vpiOld: 117.4, vpiNew: 123.1 });
  t("Indexmiete gerechnet, ab übernächstem Monat", [c.cold, c.from, c.ok], [Math.round(700 * 123.1 / 117.4 * 100) / 100, "2027-02-01", true]);
  c = H.raiseCalc(u, { kind: "idx", send: "2026-12-06", vpiOld: 123, vpiNew: 120 });
  t("Index gefallen: keine Erhöhung", c.ok, false);
  // Steuer § 35a
  const T = H.taxCalc([{ kind: "hw", labour: 10000, transfer: true }, { kind: "dl", labour: 100, transfer: false }, { kind: "dl", labour: 500, transfer: true }]);
  t("§ 35a Höchstbetrag 1.200 €, bar zählt nicht", [T.hw.ded, T.dl.ded, T.total], [1200, 100, 1300]);
  // Kalender
  const ics = H.icsFile([{ date: "2026-12-24", title: "Müll; Bio, Rest – ÄÖÜ äöü ß ".repeat(5), desc: "Zeile1\nZeile2" }]);
  const enc = new TextEncoder();
  t("Kalender: keine Zeile über 75 Bytes", ics.split("\r\n").every((l) => enc.encode(l).length <= 75), true);
  t("Kalender: Erinnerung am Vorabend", ics.includes("TRIGGER:-PT6H"), true);
  t("Kalender: Sonderzeichen maskiert", ics.includes("Müll\\; Bio\\, Rest"), true);
  // Mietkonto ohne Kontoauszug zeigt keine Rückstände
  const S = H.S; const tx = S.fin.tx; S.fin.tx = [];
  t("Ohne Kontoauszug keine Rückstände", H.rentAccount(String(new Date().getFullYear())).length, 0);
  S.fin.tx = tx;
  return out;
});
let bad = 0; for (const r of res) { if (!r.ok) bad++; console.log(`${r.ok ? "OK  " : "FEHL"} ${r.name}${r.ok ? "" : `  → bekommen ${JSON.stringify(r.got)}, erwartet ${JSON.stringify(r.want)}`}`); }
console.log(`\n${res.length - bad} von ${res.length} bestanden. JS-Fehler: ${errs.length ? errs.join(" | ") : "keine"}`);
await b.close();

import "./styles.css";
import * as BE from "./backend.js";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const el = document.getElementById("v");
const T = {
  kuendigung: { h: "Verträge hier kündigen", btn: "Jetzt kündigen", intro: "Kündige dein Abo (Eigenheim Plus oder Vermieter-Abo). Du musst dich dafür nicht anmelden." },
  widerruf: { h: "Vertrag widerrufen", btn: "Widerruf bestätigen", intro: "Als Verbraucher kannst du einen neuen Vertrag innerhalb von 14 Tagen ohne Angabe von Gründen widerrufen." },
};
let kind = new URLSearchParams(location.search).get("a") === "widerruf" ? "widerruf" : "kuendigung";
let step = 1, data = {};
function view() {
  const t = T[kind];
  if (step === 3) return `<p><a href="./">‹ Zurück zu Hauswerk</a></p><h1>Eingangsbestätigung</h1>
    <div class="callout"><b>${kind === "widerruf" ? "Dein Widerruf" : "Deine Kündigung"} ist eingegangen</b> am ${esc(new Date(data.at).toLocaleString("de-DE"))}.</div>
    <p><b>Inhalt:</b> ${kind === "widerruf" ? "Widerruf des Vertrags" : (data.when_wanted === "ausserordentlich" ? "Außerordentliche Kündigung" : "Kündigung zum nächstmöglichen Zeitpunkt")}<br>
    <b>Name:</b> ${esc(data.name)}<br><b>E-Mail:</b> ${esc(data.email)}<br><b>Vertrag:</b> ${esc(data.contract || "–")}${data.note ? `<br><b>Hinweis:</b> ${esc(data.note)}` : ""}<br><b>Vorgangsnummer:</b> ${esc(data.id)}</p>
    <p>${data.mailed ? `Eine Bestätigung ist per E-Mail an ${esc(data.email)} unterwegs. ` : ""}Bitte speichere oder drucke diese Bestätigung.</p><p><button type="button" onclick="print()">Drucken oder als PDF speichern</button></p>`;
  return `<p><a href="./">‹ Zurück zu Hauswerk</a></p><h1>${t.h}</h1>
  <div class="seg" style="margin-bottom:12px"><button type="button" data-k="kuendigung" aria-pressed="${kind === "kuendigung"}">Kündigen</button><button type="button" data-k="widerruf" aria-pressed="${kind === "widerruf"}">Widerrufen</button></div>
  <p>${t.intro}</p>
  ${step === 1 ? `<form id="f" class="add" style="border:0;padding:0">
    <label style="flex:1 1 100%">Dein Name<input name="name" required value="${esc(data.name)}"></label>
    <label style="flex:1 1 100%">E-Mail für die Bestätigung<input name="email" type="email" required value="${esc(data.email)}"></label>
    <label style="flex:1 1 100%">Welcher Vertrag? (z. B. E-Mail deines Kontos, Name des Hauses)<input name="contract" required value="${esc(data.contract)}"></label>
    ${kind === "kuendigung" ? `<label style="flex:1 1 100%">Wann?<select name="when"><option value="frist">zum nächstmöglichen Zeitpunkt</option><option value="ausserordentlich">außerordentlich (bitte Grund angeben)</option></select></label>` : ""}
    <label style="flex:1 1 100%">Hinweis (freiwillig)<textarea name="note" rows="2">${esc(data.note)}</textarea></label>
    <button class="primary" type="submit">Weiter</button></form>`
  : `<div class="callout">Bitte prüfen: <b>${kind === "widerruf" ? "Widerruf" : "Kündigung"}</b> für ${esc(data.contract)}, ${esc(data.name)}, ${esc(data.email)}.</div>
    <p id="err" class="err"></p><p><button type="button" class="primary" id="go">${t.btn}</button> <button type="button" id="back">Ändern</button></p>`}
  <p class="small muted">Du bekommst sofort eine Eingangsbestätigung mit Datum und Uhrzeit. ${kind === "kuendigung" ? "Die Kündigung wirkt nach unseren <a href=\"agb.html\">AGB</a> (Abschnitt 8)." : "Details stehen in der Widerrufsbelehrung in den <a href=\"agb.html\">AGB</a> (Abschnitt 9)."}</p>`;
}
function render() {
  el.innerHTML = view();
  el.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => { kind = b.dataset.k; step = 1; render(); }));
  el.querySelector("#f")?.addEventListener("submit", (e) => { e.preventDefault(); data = { ...data, ...Object.fromEntries(new FormData(e.target)) }; step = 2; render(); });
  el.querySelector("#back")?.addEventListener("click", () => { step = 1; render(); });
  el.querySelector("#go")?.addEventListener("click", async (e) => { e.target.disabled = true;
    try { const r = await BE.contractRequest(kind, data); data = { ...data, ...r }; step = 3; render(); }
    catch (err) { el.querySelector("#err").textContent = err.message; e.target.disabled = false; } });
}
render();

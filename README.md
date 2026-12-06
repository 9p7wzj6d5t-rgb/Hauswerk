# Hauswerk

Die App für dein Haus: für **Eigenheimbesitzer**, **Vermieter und Hausverwaltungen**, **Mieter** und **Hausmeister**.
Läuft als Web-App im Browser, lässt sich auf den Startbildschirm legen und wird mit Capacitor zur App für Android und iPhone.

## Was drin ist

| Rolle | Funktionen |
|---|---|
| Vermieter / Hausverwaltung | Wohnungen, Mieter anlegen und per Code einladen, Mietverträge, Lebensakte pro Wohnung, Übergabeprotokoll mit Fotos und Unterschrift, Schäden, Aufgaben mit Checklisten und Berichten, Nachrichten und Aushänge, Treppenhaus-Putzplan, Müllkalender (ICS-Import), Zähler mit Verbrauchsgrafik, Sicherungen, Dokumente, Notrufnummern, Handwerker, Hausmeister einladen |
| Mieter | eigene Wohnung, Mietvertrag, Schaden melden mit Foto, Zählerstand eintragen, Aufgaben erledigen, Nachrichten, Putz- und Mülltermine, Notfallnummern |
| Hausmeister | offene Aufgaben und Schäden, Berichte mit Zeit, Material und Foto |
| Eigenheim | Haus-Score, Wartungsplan, Stromkreise, Pläne, Zähler, Verträge mit Kündigungsfristen, Müll, Notdienste, Handwerker |
| Alle | Anmeldung per E-Mail oder Google, Daten herunterladen, Konto löschen, Demo ohne Anmeldung |

## Aufbau

- `index.html`, `src/` – die App (Vite, reines JavaScript)
- `src/backend.js` – Verbindung zu Supabase; speichert nach jeder Änderung nur, was sich geändert hat
- `supabase/migrations/` – Datenbank mit Zugriffsrechten (Mieter sehen nur ihre Wohnung und Mietzeit)
- `supabase/functions/stripe-webhook/` – schaltet bezahlte Abos frei
- `tests/` – Browser-Test aller Seiten und Test der Rechte gegen eine echte Datenbank
- `docs/LAUNCH.md` – Schritt für Schritt online, in Google Play und in den App Store
- `impressum.html`, `datenschutz.html`, `agb.html`, `avv.html` – Rechtstexte (Vorlagen, Lücken sind markiert)

## Entwickeln

```bash
npm install
cp .env.example .env   # Supabase-Adresse und Schlüssel eintragen; ohne .env läuft nur die Demo
npm run dev
```

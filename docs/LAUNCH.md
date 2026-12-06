# Hauswerk an den Start bringen

Ziel: **0 € laufende Kosten**, bis Geld reinkommt. Jeder Schritt sagt, was er kostet.

## 1. Datenbank: Supabase (kostenlos)
1. Konto auf supabase.com anlegen, **New project**, Region **Frankfurt (eu-central-1)**.
2. Im Projekt: SQL Editor, den Inhalt von `supabase/migrations/0001_init.sql` und dann `0002_billing.sql` ausführen.
3. Authentication > Providers: **Email** an; **Google** an (Client-ID aus der Google Cloud Console, kostenlos).
4. Authentication > URL Configuration: Site URL = Adresse der Web-App (Schritt 2), dazu `capacitor://localhost` und `https://localhost` für die Apps.
5. Authentication > SMTP: eigenen Versand eintragen (z. B. Brevo, kostenlose Stufe), weil der eingebaute Versand nur wenige E-Mails pro Stunde schafft.
6. Project Settings > API: URL und `anon`-Schlüssel in `.env` eintragen.
7. Den Auftragsverarbeitungsvertrag (DPA) von Supabase im Dashboard annehmen.

Grenzen der kostenlosen Stufe (laut Supabase, beim Einrichten prüfen): 500 MB Datenbank, 1 GB Dateien, 50.000 aktive Nutzer im Monat. Ohne Nutzung wird das Projekt nach einer Woche pausiert. Fotos verkleinert die App vorher automatisch.

## 2. Web-App online: Cloudflare Pages (kostenlos)
1. Konto bei Cloudflare, Workers & Pages > Create > Pages > mit GitHub verbinden > Repository `hauswerk`.
2. Build-Befehl `npm run build`, Ausgabeordner `dist`.
3. Umgebungsvariablen aus `.env.example` eintragen.
4. Adresse ist dann `hauswerk.pages.dev`. Eigene Domain (ca. 10 € im Jahr) erst, wenn Einnahmen da sind.

## 3. Datensicherung (kostenlos)
In GitHub unter Settings > Secrets and variables > Actions: `SUPABASE_DB_URL` und `BACKUP_PASSWORT` anlegen, unter Variables `BACKUP_AKTIV = 1`. Die Sicherung läuft jede Nacht und wird 30 Tage aufbewahrt.

## 4. Bezahlen: Stripe (keine Grundgebühr)
1. Stripe-Konto anlegen, zwei Abo-Produkte: „Hauswerk Vermieter“ (pro Wohnung, Menge anpassbar) und „Hauswerk Premium“.
2. Für beide einen **Payment Link** erstellen, Links in `VITE_STRIPE_LINK_LANDLORD` (Staffelpreis „graduated“: Menge 1 bis 9 je 1,20 €, ab 10 je 0,84 € monatlich; App zeigt ihn erst ab 5 € im Monat), `VITE_STRIPE_LINK_LANDLORD_YEAR` (Staffelpreis „graduated“: Menge 1 bis 9 je 12 €, ab 10 je 8,40 € jährlich) und `VITE_STRIPE_LINK_OWNER` (Eigenheim Plus 24,90 € jährlich) eintragen. Beim Vermieter-Link „Kunden können Menge anpassen“ aktivieren, Menge = Wohnungen minus 1.
3. Webhook: `supabase functions deploy stripe-webhook --no-verify-jwt`, Adresse in Stripe als Webhook eintragen (Ereignisse `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`), Geheimnisse mit `supabase secrets set` hinterlegen.

## 5. Android: Google Play (einmalig 25 $)
1. Auf dem eigenen Rechner: Android Studio installieren, dann `npm install` und `npx cap add android` (einmalig), danach `npm run android`.
2. In Android Studio: Build > Generate Signed App Bundle. Den Schlüssel gut sichern.
3. Google Play Console (25 $ einmalig), App anlegen, Datenschutzerklärung verlinken, Formular „Datensicherheit“ ausfüllen.
4. Neue private Entwicklerkonten müssen vor dem Start **mindestens 12 Tester 14 Tage lang** testen lassen (Regel von Google, vorher prüfen). Dafür eignen sich die ersten Vermieter und ihre Mieter.

## 6. iPhone: App Store (99 $ im Jahr)
1. Erst wenn Einnahmen da sind. Nötig ist ein Mac mit Xcode.
2. `npx cap add ios`, dann `npm run ios`, in Xcode signieren und hochladen.
3. Wichtig: Wer im App Store mit Google anmeldet, muss auch **„Mit Apple anmelden“** anbieten. Dann `VITE_APPLE_LOGIN=1` setzen und Apple in Supabase einschalten.
4. Abos: Apple verlangt In-App-Kauf für digitale Abos, die in der App verkauft werden. Einfachster Weg: In der iPhone-App nichts verkaufen, Abschluss nur über die Website.
5. Bis dahin können iPhone-Nutzer die Web-App über Safari > Teilen > „Zum Home-Bildschirm“ nutzen.

## 7. Vor dem Start
- Impressum, Datenschutz, AGB: markierte Lücken füllen, am besten einmal anwaltlich prüfen lassen.
- Markenrecherche „Hauswerk“ bei DPMA und EUIPO, Anmeldung ab ca. 290 € (erst bei Einnahmen).
- Gewerbe anmelden, Kleinunternehmerregelung prüfen.

## Kosten bis zum ersten zahlenden Kunden
| Posten | Kosten |
|---|---|
| Supabase, Cloudflare Pages, GitHub, Stripe | 0 € |
| Web-App für alle (auch iPhone über Safari) | 0 € |
| Google Play | 25 $ einmalig |
| Apple App Store | 99 $ pro Jahr, erst später |

## Solar-Abruf (SolarEdge)
`supabase functions deploy solar` (mit Anmeldeprüfung). Kostenlos im Free-Tarif. Andere Hersteller (SMA, Fronius, Huawei, Enphase) laufen vorerst über den CSV-Export ihrer Portale; Fronius' Cloud-Schnittstelle ist nur für Firmenkunden und kostenpflichtig.

## Module freischalten (Betreiber)
Einmalig nach Jans erster Anmeldung im SQL-Editor: `insert into operators(user_id) select id from auth.users where email = '<Jans E-Mail>';`
Danach sieht Jan unter Einstellungen den Bereich „Betreiber: Kunden und Module“ und schaltet je Kunde Tarif, bezahlte Wohnungen und Module frei.
Module: uebergabe, hausmeister, hausalltag, zaehler, nebenkosten, finanzen, solar. Ohne festgelegte Module hat ein Kunde alles (private Vermieter).
Über Stripe: Preis-Metadaten `modules = "uebergabe,hausmeister"` setzen; die Menge im Abo zählt als bezahlte Wohnungen.
Neue Liegenschaften können 30 Tage alles testen; danach ist ohne Abo nur 1 Wohnung möglich (Datenbank-Trigger).


**WEG-Modul (Jan 06.12.):** eigener Stripe-Preis 0,30 € je Einheit und Monat (Menge = Einheiten), Preis-Metadaten `modules=weg`; der Webhook schaltet das Modul dann frei.
Mehrere Posten im Abo werden zusammengeführt (Module vereinigt, Wohnungen = größte Menge). Ein Posten ohne `modules` bedeutet „alles“. Deckel: Summe der Module je Einheit nie über dem Staffelpreis; Komplett-Tarif deshalb als eigener Preis ohne `modules` anlegen statt Einzelmodule zu addieren. Monatliche Abbuchung erst ab 5 € (Stripe-Gebühr ca. 0,25 € + 1,5 %), darunter jährlich.

**Produktname ändern:** `VITE_APP_NAME=NeuerName npm run build` ersetzt „Hauswerk“ in App, Seiten, Manifest und Service Worker. Interne Speicher-Schlüssel (hw.*) bleiben, damit vorhandene Daten weiter passen. Icons und Domain separat tauschen.

**Pflicht vor dem ersten Verkauf (Stand 12/2026):**
- E-Mail-Bestätigung für Kündigung und Widerruf: Funktion `supabase/functions/bestaetigung` (Resend, Gratisstufe 3.000 Mails/Monat). Braucht eine eigene Domain zum Versenden: `supabase secrets set RESEND_API_KEY=… MAIL_FROM="Hauswerk <bestaetigung@domain.de>" OPERATOR_MAIL=…`, dann `supabase functions deploy bestaetigung --no-verify-jwt`. Ohne Schlüssel zeigt vertrag.html die Bestätigung nur am Bildschirm, dann Bestätigung von Hand mailen.
- Verlängerungserinnerung für Jahresabos: in Stripe unter Einstellungen › Billing › Kunden-E-Mails „Bevorstehende Verlängerungen“ einschalten (kostenlos).
- Payment Links: „Zustimmung zu den AGB“ einschalten (Link auf agb.html) und als eigenen Text: „Ich verlange ausdrücklich, dass Hauswerk sofort beginnt. Mir ist bekannt, dass ich bei Widerruf den Wert der bis dahin genutzten Leistung anteilig zahle.“ Den Kaufen-Knopf „Zahlungspflichtig bestellen“ oder „Abonnieren“ nennen (§ 312j Abs. 3 BGB).
- Impressum, AGB, Datenschutz: Name, Anschrift und USt-Status eintragen (Platzhalter „[ANGABE FEHLT]“).

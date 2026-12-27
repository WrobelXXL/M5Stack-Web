# M5Stack-Web

Der M5Stack im Browser, für PC und Handy. Bild, Ton und Tasten kommen von
[M5Stack-API](https://github.com/WrobelXXL/M5Stack-API), die zuerst eingerichtet sein muss.

| Bedienung | PC | Handy |
|---|---|---|
| blättern | Pfeiltasten links und rechts | linke und rechte Taste antippen |
| auswählen | Enter | mittlere Taste antippen |
| alle Kameras aus | Enter 2 Sekunden halten | mittlere Taste 2 Sekunden halten |

## In Coolify einrichten

1. Neue Ressource → **Public Repository** → `https://github.com/WrobelXXL/M5Stack-Web`, Build Pack **Docker Compose**.
2. **Deploy**. Einzutragen ist nichts, solange beide auf demselben Raspi laufen.
3. Im Browser `http://<IP des Raspi>:3090` öffnen und mit dem `WEB_PASSWORT` der API anmelden.

Freiwillig: `WEB_PORT` (3090), `API_URL` (`http://host.docker.internal:8090`) und `HOME_ASSISTANT` (siehe unten).
Nach einer Änderung an `API_URL` oder `HOME_ASSISTANT` neu deployen, die Werte werden beim Bauen eingetragen.

Mit eigener Domain, z. B. `m5stack.local`: in Coolify mit **`http://`** eintragen, nicht mit `https://`. Für
`.local` gibt es kein gültiges Zertifikat, und Browser können dann die Live-Verbindung ablehnen. Die Seite
zeigt in dem Fall „Verbindung unterbrochen“. Die API braucht keine Domain.

Am Handy lässt sich die Seite über „Zum Home-Bildschirm“ wie eine App ablegen.

## In Home Assistant einbauen

1. Die Karte darf unter `http://home.…` im selben Netz erscheinen (Seite `m5stack.beispiel`, Home Assistant
   `home.beispiel`), dazu unter `http://home.local` und `http://homeassistant.local:8123`. Andere Adressen kommen in
   `HOME_ASSISTANT`, mehrere mit Leerzeichen trennen. Handys finden `.local` oft nicht, dafür eine andere Endung nehmen.
2. In Home Assistant: Einstellungen → Dashboards → ⋮ → **Ressourcen** → hinzufügen:
   `http://m5stack.local/karte.js` (Adresse dieser Webseite), Typ **JavaScript-Modul**.
3. Dashboard bearbeiten → Karte hinzufügen → **M5Stack**.
4. In der Karte einmal mit dem `WEB_PASSWORT` anmelden. Home Assistant merkt sich das für diesen Benutzer, auch auf
   seinen anderen Geräten.

Ein Klick aufs Bild öffnet das Gerät groß, ein Klick daneben oder Esc schließt es. Läuft Home Assistant über
`https://`, muss auch diese Seite ein gültiges Zertifikat haben, sonst blockiert der Browser die Karte.

## Aufbau

`app/page.tsx` Seite · `app/geraet.tsx` Gerät, Login, Tasten · `app/karte` und `public/karte.js` Karte für Home Assistant · `app/verbindung.ts` Bild malen, Ton spielen, Tasten melden ·
`app/globals.css` Aussehen · `next.config.ts` reicht `/api` an die API weiter

Schrift: [Barlow](https://github.com/jpt/barlow) (OFL 1.1).

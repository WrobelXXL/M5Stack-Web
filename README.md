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

Freiwillig: `WEB_PORT` (3090) und `API_URL` (`http://host.docker.internal:8090`). Nach einer Änderung an
`API_URL` neu deployen, der Wert wird beim Bauen eingetragen.

Mit eigener Domain, z. B. `m5stack.local`: in Coolify mit **`http://`** eintragen, nicht mit `https://`. Für
`.local` gibt es kein gültiges Zertifikat, und Browser können dann die Live-Verbindung ablehnen. Die Seite
zeigt in dem Fall „Verbindung unterbrochen“. Die API braucht keine Domain.

Am Handy lässt sich die Seite über „Zum Home-Bildschirm“ wie eine App ablegen.

## Aufbau

`app/page.tsx` Gerät, Login, Tasten · `app/verbindung.ts` Bild malen, Ton spielen, Tasten melden ·
`app/globals.css` Aussehen · `next.config.ts` reicht `/api` an die API weiter

Schrift: [Barlow](https://github.com/jpt/barlow) (OFL 1.1).

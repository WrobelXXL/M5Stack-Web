import type { NextConfig } from "next";

// Der Browser spricht nur mit dieser Webseite, sie reicht /api an die API weiter (Repo M5Stack-API).
// Der Wert wird beim Bauen fest eingetragen.
const API = process.env.API_URL || "http://host.docker.internal:8090";

// Nur diese Adressen dürfen die Karte (app/karte) einbetten, mehrere mit Leerzeichen getrennt
const HOME_ASSISTANT = process.env.HOME_ASSISTANT || "http://home.local http://homeassistant.local:8123";

const SICHER = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
];

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  rewrites: async () => [{ source: "/api/:pfad*", destination: `${API}/api/:pfad*` }],
  headers: async () => [
    { source: "/((?!karte$).*)", headers: [...SICHER, { key: "X-Frame-Options", value: "DENY" }] },
    { source: "/karte", headers: [...SICHER, { key: "Content-Security-Policy", value: `frame-ancestors ${HOME_ASSISTANT}` }] },
    // Home Assistant lädt die Karte als Modul von hier, immer in der neuesten Fassung
    { source: "/karte.js", headers: [
      { key: "Access-Control-Allow-Origin", value: "*" }, { key: "Cache-Control", value: "no-cache" },
    ] },
  ],
};

export default config;

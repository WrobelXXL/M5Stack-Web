import type { NextConfig } from "next";

// Der Browser spricht nur mit dieser Webseite, sie reicht /api an die API weiter (Repo M5Stack-API).
// Der Wert wird beim Bauen fest eingetragen.
const API = process.env.API_URL || "http://host.docker.internal:8090";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  rewrites: async () => [{ source: "/api/:pfad*", destination: `${API}/api/:pfad*` }],
  headers: async () => [{
    source: "/:pfad*",
    headers: [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "no-referrer" },
    ],
  }],
};

export default config;

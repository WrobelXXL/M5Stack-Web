"use client";

import { useEffect, useState } from "react";
import { Gehaeuse, Geraet, Login, Meldung } from "./geraet";

export default function Seite() {
  const [angemeldet, setAngemeldet] = useState<boolean | null>(null);
  const [erreichbar, setErreichbar] = useState(true);

  useEffect(() => {
    let weg = false, wecker = 0;
    const frage = async () => {
      try {
        const a = await fetch("/api/zustand", { cache: "no-store" });
        if (!a.ok) throw new Error();
        const z = await a.json();
        if (!weg) { setAngemeldet(z.angemeldet); setErreichbar(true); }
      } catch {
        if (!weg) { setErreichbar(false); wecker = window.setTimeout(frage, 3000); }
      }
    };
    void frage();
    return () => { weg = true; clearTimeout(wecker); };
  }, []);

  const abmelden = async () => {
    await fetch("/api/logout", { method: "POST" }).catch(() => {});
    setAngemeldet(false);
  };

  if (angemeldet) return <Geraet abgemeldet={() => setAngemeldet(false)} abmelden={abmelden} />;
  return (
    <Gehaeuse>
      {angemeldet === false ? <Login fertig={() => setAngemeldet(true)} />
        : !erreichbar && <Meldung titel="Raspi nicht erreichbar" text="Läuft M5Stack-API in Coolify?" />}
    </Gehaeuse>
  );
}

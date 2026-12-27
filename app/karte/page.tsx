"use client";

// Nur das Gerät, für die Karte in Home Assistant (public/karte.js). Home Assistant merkt sich den Schlüssel:
//   Karte an Seite   { m5stack: "schluessel", schluessel, gross }
//   Seite an Karte   { m5stack: "bereit" | "gross" | "klein" } und nach dem Login { m5stack: "merke", schluessel }
import { useCallback, useEffect, useRef, useState } from "react";
import { Gehaeuse, Geraet, Login, Meldung } from "../geraet";

export default function Karte() {
  const [schluessel, setSchluessel] = useState<string | null>();     // undefined = noch keine Antwort
  const [gross, setGross] = useState(false);
  const herkunft = useRef("");

  // Wer die Seite einbetten darf, legt next.config.ts fest
  const melde = useCallback((art: string, mehr = {}) => {
    if (herkunft.current) window.parent.postMessage({ m5stack: art, ...mehr }, herkunft.current);
  }, []);

  useEffect(() => {
    document.documentElement.classList.add("karte");
    const post = (e: MessageEvent) => {
      if (window.parent === window || e.source !== window.parent || e.data?.m5stack !== "schluessel") return;
      herkunft.current = e.origin;
      setSchluessel(e.data.schluessel ?? null);
      setGross(!!e.data.gross);
    };
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") melde("klein"); };
    window.addEventListener("message", post);
    window.addEventListener("keydown", taste);
    window.parent.postMessage({ m5stack: "bereit" }, "*");
    return () => { window.removeEventListener("message", post); window.removeEventListener("keydown", taste); };
  }, [melde]);

  if (schluessel) {
    return <Geraet schluessel={schluessel} abgemeldet={() => setSchluessel(null)}
      aufSchirm={gross ? undefined : () => melde("gross")} />;
  }
  return (
    <Gehaeuse>
      {schluessel === null
        ? <Login pfad="/api/karte" fertig={(a) => { melde("merke", { schluessel: a.schluessel }); setSchluessel(a.schluessel); }} />
        : <Meldung titel="Wird verbunden" />}
    </Gehaeuse>
  );
}

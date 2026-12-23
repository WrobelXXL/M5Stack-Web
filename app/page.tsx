"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { Verbindung, type Stand, type Taste } from "./verbindung";

const TASTEN: { taste: Taste; name: string; keys: string[] }[] = [
  { taste: "A", name: "Links", keys: ["ArrowLeft"] },
  { taste: "B", name: "Mitte", keys: ["Enter", " ", "ArrowDown", "ArrowUp"] },
  { taste: "C", name: "Rechts", keys: ["ArrowRight"] },
];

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

function Gehaeuse({ children, tasten, unten }: { children: React.ReactNode; tasten?: React.ReactNode; unten?: React.ReactNode }) {
  return (
    <main>
      <div className="geraet">
        <div className="schirm">{children}</div>
        <div className="tasten">{tasten ?? TASTEN.map((t) => <span key={t.taste} className="taste" />)}</div>
      </div>
      <footer>{unten}</footer>
    </main>
  );
}

function Meldung({ titel, text }: { titel: string; text?: string }) {
  return <div className="meldung" role="status"><strong>{titel}</strong>{text && <span>{text}</span>}</div>;
}

function Login({ fertig }: { fertig: () => void }) {
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);

  const sende = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const passwort = new FormData(e.currentTarget).get("passwort");
    setLaeuft(true);
    try {
      const a = await fetch("/api/login", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passwort }),
      });
      if (a.ok) { fertig(); return; }
      const grund = (await a.json().catch(() => null))?.detail;
      setFehler(typeof grund === "string" ? grund : "Anmelden hat nicht geklappt.");
    } catch {
      setFehler("Raspi nicht erreichbar.");
    }
    setLaeuft(false);
  };

  return (
    <form className="login" onSubmit={sende}>
      <label htmlFor="passwort">Passwort</label>
      <input id="passwort" name="passwort" type="password" autoComplete="current-password" required autoFocus
        aria-describedby="fehler" aria-invalid={!!fehler} onChange={() => setFehler("")} />
      <button disabled={laeuft}>{laeuft ? "Wird geprüft" : "Anmelden"}</button>
      <p id="fehler" role="alert">{fehler}</p>
    </form>
  );
}

function Geraet({ abgemeldet, abmelden }: { abgemeldet: () => void; abmelden: () => void }) {
  const leinwand = useRef<HTMLCanvasElement>(null);
  const verbindung = useRef<Verbindung | null>(null);
  const raus = useRef(abgemeldet);
  raus.current = abgemeldet;
  const [stand, setStand] = useState<Stand>("verbindet");
  const [hinweis, setHinweis] = useState("");
  const [helligkeit, setHelligkeit] = useState(100);
  const [tonGesperrt, setTonGesperrt] = useState(false);
  const [vollbildGeht, setVollbildGeht] = useState(false);   // auf dem iPhone nicht
  const [gedrueckt, setGedrueckt] = useState<Record<string, boolean>>({});

  const taste = useCallback((t: Taste, unten: boolean) => {
    verbindung.current?.taste(t, unten);
    setGedrueckt((g) => (!!g[t] === unten ? g : { ...g, [t]: unten }));
  }, []);

  useEffect(() => {
    setVollbildGeht(document.fullscreenEnabled);
    const v = new Verbindung(leinwand.current!, {
      stand: setStand, hinweis: setHinweis, helligkeit: setHelligkeit, tonGesperrt: setTonGesperrt,
      abgemeldet: () => raus.current(),
    });
    verbindung.current = v;

    const finde = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if ((e.target as HTMLElement).closest?.("footer button") && !e.key.startsWith("Arrow")) return;
      return TASTEN.find((t) => t.keys.includes(e.key))?.taste;
    };
    const runter = (e: KeyboardEvent) => {
      const t = finde(e);
      if (!t) return;
      e.preventDefault();
      if (!e.repeat) taste(t, true);
    };
    const hoch = (e: KeyboardEvent) => {
      const t = finde(e);
      if (t) { e.preventDefault(); taste(t, false); }
    };
    const los = () => { v.allesLos(); setGedrueckt({}); };
    window.addEventListener("keydown", runter);
    window.addEventListener("keyup", hoch);
    window.addEventListener("blur", los);
    return () => {
      window.removeEventListener("keydown", runter);
      window.removeEventListener("keyup", hoch);
      window.removeEventListener("blur", los);
      v.ende();
      verbindung.current = null;
    };
  }, [taste]);

  const zeiger = (t: Taste, unten: boolean) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button) return;
    if (unten) { e.currentTarget.setPointerCapture(e.pointerId); navigator.vibrate?.(8); }
    taste(t, unten);
  };

  const vollbild = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  };

  const text = stand === "da" ? hinweis : stand === "weg" ? "Verbindung unterbrochen" : "Wird verbunden";
  return (
    <Gehaeuse
      tasten={TASTEN.map(({ taste: t, name }) => (
        <button key={t} type="button" className="taste" aria-label={name} data-unten={!!gedrueckt[t]}
          onPointerDown={zeiger(t, true)} onPointerUp={zeiger(t, false)} onPointerCancel={zeiger(t, false)}
          onLostPointerCapture={() => taste(t, false)} onContextMenu={(e) => e.preventDefault()} />
      ))}
      unten={<>
        {tonGesperrt
          ? <button type="button" className="ton" onClick={() => verbindung.current?.erlaubeTon()}>Ton hier abspielen</button>
          : <p className="nur-pc">Mit den Pfeiltasten blättern, mit Enter auswählen</p>}
        {vollbildGeht && <button type="button" className="nur-vollbild" onClick={vollbild}>Vollbild</button>}
        <button type="button" onClick={abmelden}>Abmelden</button>
      </>}>
      <canvas ref={leinwand} width={320} height={240} style={{ opacity: helligkeit / 100 }} data-alt={!!text}
        role="img" aria-label="Bildschirm des M5Stack" />
      {text && <Meldung titel={text} text={stand === "weg" ? "Neuer Versuch läuft" : undefined} />}
    </Gehaeuse>
  );
}

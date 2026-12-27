// Verbindung zum Web-M5Stack: malt das Bild, spielt den Ton, meldet Tasten.
// Die Nachrichten beschreibt web/bruecke.h im Repo M5Stack-1.

export type Taste = "A" | "B" | "C";
export type Stand = "verbindet" | "da" | "weg";

type Rueckrufe = {
  stand: (s: Stand) => void;
  hinweis: (t: string) => void;
  helligkeit: (prozent: number) => void;
  tonGesperrt: (ja: boolean) => void;
  abgemeldet: () => void;
};

const LOCH = 0xf81f;                   // diese Farbe ist durchsichtig

export class Verbindung {
  private ws: WebSocket | null = null;
  private schluss = false;
  private pause = 500;
  private wecker = 0;
  private schlange: Promise<void> = Promise.resolve();
  private unten = new Set<Taste>();
  private audio: AudioContext | null = null;
  private laut: GainNode | null = null;
  private tonEnde = 0;
  private letzterTon = -1e9;
  private ctx: CanvasRenderingContext2D;
  private fotoCtx: CanvasRenderingContext2D;

  // Zwei Ebenen: unten das Kamerafoto, darüber die Oberfläche mit einem Loch für das Foto
  constructor(canvas: HTMLCanvasElement, fotos: HTMLCanvasElement, private schluessel: string | undefined, private ruf: Rueckrufe) {
    this.ctx = canvas.getContext("2d")!;
    this.fotoCtx = fotos.getContext("2d", { alpha: false })!;
    this.fotoCtx.imageSmoothingQuality = "high";
    document.addEventListener("visibilitychange", this.sichtbar);
    this.verbinde();
  }

  ende() {
    this.schluss = true;
    clearTimeout(this.wecker);
    document.removeEventListener("visibilitychange", this.sichtbar);
    this.ws?.close();
    void this.audio?.close();
  }

  // Liegt die Seite im Hintergrund, braucht sie kein Bild. Wer zuhört, hört weiter
  private sichtbar = () => {
    if (document.hidden) {
      this.allesLos();
      if (performance.now() - this.letzterTon > 3000) this.ws?.close();
    } else if (!this.ws) {
      clearTimeout(this.wecker);
      this.pause = 500;
      this.verbinde();
    }
  };

  private verbinde() {
    if (this.schluss || this.ws) return;
    this.ruf.stand("verbindet");
    const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/ws`);
    this.ws = ws;
    ws.binaryType = "arraybuffer";
    ws.onopen = () => ws.send("K" + (this.schluessel ?? ""));        // mit Cookie nicht nötig und ohne Wirkung
    ws.onmessage = (e) => {
      this.pause = 500;
      this.empfange(new Uint8Array(e.data as ArrayBuffer));
    };
    ws.onclose = (e) => {
      this.ws = null;
      this.unten.clear();
      if (this.schluss) return;
      if (e.code === 4401) { this.ruf.abgemeldet(); return; }
      this.ruf.stand("weg");
      if (document.hidden) return;
      this.wecker = window.setTimeout(() => this.verbinde(), this.pause);
      this.pause = Math.min(this.pause * 2, 5000);
    };
  }

  private empfange(n: Uint8Array<ArrayBuffer>) {
    const inhalt = n.subarray(1);
    switch (String.fromCharCode(n[0])) {
      case "B":                        // der Reihe nach, das Entpacken läuft nebenher
        this.schlange = this.schlange.then(() => this.male(inhalt)).catch(() => this.ws?.close());
        break;
      case "J":
        this.schlange = this.schlange.then(() => this.maleFoto(inhalt)).catch(() => {});
        break;
      case "H": this.ruf.helligkeit(inhalt[0]); break;
      case "T": this.spiele(inhalt); break;
      case "X": this.still(); break;
      case "Z": {
        this.ruf.stand("da");
        this.ruf.hinweis(JSON.parse(new TextDecoder().decode(inhalt)).hinweis);
      }
    }
  }

  private async male(d: Uint8Array<ArrayBuffer>) {
    const kopf = new DataView(d.buffer, d.byteOffset, 8);
    const [x, y, b, h] = [0, 2, 4, 6].map((i) => kopf.getUint16(i, true));
    const strom = new Blob([d.subarray(8)]).stream().pipeThrough(new DecompressionStream("deflate"));
    const roh = new Uint16Array(await new Response(strom).arrayBuffer());
    const bild = this.ctx.createImageData(b, h);
    const ziel = new Uint32Array(bild.data.buffer);
    for (let i = 0; i < roh.length; i++) {
      if (roh[i] === LOCH) { ziel[i] = 0; continue; }
      const p = roh[i], r = p >> 11, g = (p >> 5) & 63, bl = p & 31;
      ziel[i] = 0xff000000 | ((bl << 3 | bl >> 2) << 16) | ((g << 2 | g >> 4) << 8) | (r << 3 | r >> 2);
    }
    this.ctx.putImageData(bild, x, y);
  }

  private async maleFoto(d: Uint8Array<ArrayBuffer>) {
    const kopf = new DataView(d.buffer, d.byteOffset, 8);
    const f = this.fotoCtx, mass = f.canvas.width / this.ctx.canvas.width;
    const [x, y, b, h] = [0, 2, 4, 6].map((i) => kopf.getUint16(i, true) * mass);
    const foto = await createImageBitmap(new Blob([d.subarray(8)], { type: "image/jpeg" }));
    const skala = Math.min(b / foto.width, h / foto.height), fb = foto.width * skala, fh = foto.height * skala;
    f.fillStyle = "#0a0d12";
    f.fillRect(x, y, b, h);
    f.drawImage(foto, x + (b - fb) / 2, y + (h - fh) / 2, fb, fh);
    foto.close();
  }

  // ---------- Ton ----------

  // Browser erlauben Ton erst nach einem Tippen oder Tastendruck
  erlaubeTon() {
    this.audio ??= new AudioContext();
    void this.audio.resume().then(() => this.ruf.tonGesperrt(false));
  }

  private spiele(d: Uint8Array<ArrayBuffer>) {
    this.letzterTon = performance.now();
    if (!this.audio || this.audio.state !== "running") { this.ruf.tonGesperrt(true); return; }
    const kopie = d.slice();
    const rate = new DataView(kopie.buffer).getUint32(0, true);
    const samples = new Int16Array(kopie.buffer, 4);
    const jetzt = this.audio.currentTime;
    if (this.tonEnde < jetzt + 0.02) this.tonEnde = jetzt + 0.15;   // kleiner Vorrat gegen Aussetzer
    if (this.tonEnde > jetzt + 0.8) return;                         // zu weit hinterher: überspringen
    const puffer = this.audio.createBuffer(1, samples.length, rate);
    const ziel = puffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) ziel[i] = samples[i] / 32768;
    if (!this.laut) { this.laut = this.audio.createGain(); this.laut.connect(this.audio.destination); }
    const quelle = this.audio.createBufferSource();
    quelle.buffer = puffer;
    quelle.connect(this.laut);
    quelle.start(this.tonEnde);
    this.tonEnde += puffer.duration;
  }

  private still() {
    this.laut?.disconnect();
    this.laut = null;
    this.tonEnde = 0;
    this.letzterTon = -1e9;
    this.ruf.tonGesperrt(false);
  }

  // ---------- Tasten ----------

  taste(t: Taste, unten: boolean) {
    if (unten === this.unten.has(t)) return;
    if (unten) { this.unten.add(t); this.erlaubeTon(); } else this.unten.delete(t);
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(t + (unten ? "1" : "0"));
  }

  allesLos() {
    for (const t of [...this.unten]) this.taste(t, false);
  }
}

// Karte für Home Assistant: zeigt den Web-M5Stack auf dem Dashboard, ein Klick aufs Bild öffnet ihn groß.
// In Home Assistant als Ressource "http://<Adresse dieser Seite>/karte.js" (JavaScript-Modul) eintragen,
// danach gibt es die Karte "M5Stack" zur Auswahl.
const SEITE = new URL("karte", import.meta.url);
const MERKER = "m5stack";              // hier merkt sich Home Assistant den Schlüssel, je Benutzer
const HOEHE = 0.84;                    // Höhe des Geräts im Verhältnis zur Breite, siehe globals.css

const STIL = `
  :host { display: block; }
  .platz { position: relative; aspect-ratio: 1 / ${HOEHE}; }
  iframe {
    display: block; position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; padding: 0; border: 0;
    background: none; color-scheme: dark; overflow: hidden;
  }
  iframe:popover-open {
    --b: min(94vw, 94dvh / ${HOEHE}, 1240px);
    position: fixed; margin: auto; width: var(--b); height: calc(var(--b) * ${HOEHE});
  }
  .dunkel {
    position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0;
    border: 0; background: rgb(0 0 0 / .72); cursor: pointer;
  }
`;

class M5StackKarte extends HTMLElement {
  setConfig(config) { this._config = config; }
  getCardSize() { return 6; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }
  static getStubConfig() { return {}; }

  set hass(hass) {
    this._hass = hass;
    if (!this._rahmen) this._baue();
  }

  _baue() {
    const wurzel = this.attachShadow({ mode: "open" });
    wurzel.innerHTML = `<style>${STIL}</style>
      <div class="platz">
        <button class="dunkel" popover="manual" aria-label="Schließen"></button>
        <iframe popover="manual" title="M5Stack" allow="autoplay"></iframe>
      </div>`;
    this._dunkel = wurzel.querySelector("button");
    this._rahmen = wurzel.querySelector("iframe");
    this._dunkel.onclick = () => this._zeige(false);
    this._rahmen.src = SEITE.href;
  }

  connectedCallback() {
    this._post = (e) => {
      if (e.origin !== SEITE.origin || !this._rahmen || e.source !== this._rahmen.contentWindow) return;
      const { m5stack, schluessel } = e.data ?? {};
      if (m5stack === "bereit") this._begruesse();
      else if (m5stack === "merke") this._merke(schluessel);
      else if (m5stack === "gross") this._zeige(true);
      else if (m5stack === "klein") this._zeige(false);
    };
    this._taste = (e) => { if (e.key === "Escape" && this._gross) this._zeige(false); };
    window.addEventListener("message", this._post);
    window.addEventListener("keydown", this._taste);
  }

  disconnectedCallback() {
    window.removeEventListener("message", this._post);
    window.removeEventListener("keydown", this._taste);
    this._gross = false;
  }

  async _begruesse() {
    if (this._schluessel === undefined) {
      try {
        const a = await this._hass.callWS({ type: "frontend/get_user_data", key: MERKER });
        this._schluessel = a.value?.schluessel ?? null;
      } catch {
        this._schluessel = null;
      }
    }
    this._sende();
  }

  _merke(schluessel) {
    if (typeof schluessel !== "string") return;
    this._schluessel = schluessel;
    this._hass.callWS({ type: "frontend/set_user_data", key: MERKER, value: { schluessel } })
      .catch((e) => console.warn("M5Stack: Anmeldung konnte nicht gespeichert werden", e));
  }

  _sende() {
    this._rahmen.contentWindow?.postMessage(
      { m5stack: "schluessel", schluessel: this._schluessel, gross: !!this._gross }, SEITE.origin);
  }

  // Der Rahmen wandert über "popover" ganz nach vorn, ohne neu zu laden. Das Bild läuft dabei weiter
  _zeige(gross) {
    const r = this._rahmen;
    if (gross === !!this._gross || !r.showPopover) return;
    this._gross = gross;
    const alt = r.getBoundingClientRect();
    if (gross) { this._dunkel.showPopover(); r.showPopover(); r.focus(); }
    else { r.hidePopover(); this._dunkel.hidePopover(); }
    const neu = r.getBoundingClientRect();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      r.animate([
        { transformOrigin: "0 0", transform: `translate(${alt.x - neu.x}px, ${alt.y - neu.y}px) scale(${alt.width / neu.width})` },
        { transformOrigin: "0 0", transform: "none" },
      ], { duration: 220, easing: "cubic-bezier(.2, .8, .2, 1)" });
    }
    this._sende();
  }
}

if (!customElements.get("m5stack-karte")) {
  customElements.define("m5stack-karte", M5StackKarte);
  (window.customCards ??= []).push({
    type: "m5stack-karte", name: "M5Stack", description: "Der Kameramonitor zum Ansehen und Bedienen",
  });
}

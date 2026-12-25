/*
 * sonnenbatterie-eclipse-card
 * Unofficial Home Assistant card that mimics the Eclipse LED ring of a sonnenBatterie.
 * MIT License
 */
const VERSION = "1.0.0";
const TYPE = "sonnenbatterie-eclipse-card";
const PLATFORM = "sonnenbatterie";

// config key -> translation_key of the integration's sensor
const KEYS = {
  status: "state_system_status",
  care: "battery_care",
  flow: "state_sonnenbatterie",
  soc: "state_battery_percentage_user",
  power: "state_battery_inout",
};

const RING = {
  white: { ring: "#d6e9fb", glow: "130,195,255", pulse: true },
  green: { ring: "#3fae55", glow: "63,174,85", pulse: true },
  orange: { ring: "#ef8a1d", glow: "239,138,29", pulse: true },
  red: { ring: "#d93a3a", glow: "217,58,58", pulse: false },
  purple: { ring: "#8e5bd0", glow: "150,90,230", pulse: true },
  off: { ring: "var(--disabled-color, #9e9e9e)", glow: "0,0,0", pulse: false },
};

const I18N = {
  de: {
    white: "Normalbetrieb",
    green: "Netzausfall – Notstrom",
    orange: "Keine Internetverbindung",
    red: "Fehler",
    purple: "Batteriepflege",
    off: "Keine Daten",
    charging: "lädt {w}",
    discharging: "gibt {w} ab",
    standby: "Standby",
    speaker: "Speicher",
    level: "Ladestand",
    no_integration: "Integration „sonnenbatterie“ nicht gefunden.",
    choose: "Bitte im Karteneditor eine Batterie auswählen.",
    bad_device: "Das gewählte Gerät liefert keine Sensoren der Integration „sonnenbatterie“.",
    missing: "Sensor fehlt oder ist deaktiviert: {list}",
    name_status: "Systemstatus",
    name_care: "Batteriepflege",
    name_flow: "Betriebsart",
    name_soc: "Ladestand",
    name_power: "Lade-/Entladeleistung",
    device_id: "Batterie",
    title: "Titel (optional)",
    entities: "Sensoren überschreiben (optional)",
    device_help: "Bei nur einer Batterie darf das Feld leer bleiben.",
  },
  en: {
    white: "Normal operation",
    green: "Grid outage – backup power",
    orange: "No internet connection",
    red: "Error",
    purple: "Battery care",
    off: "No data",
    charging: "charging {w}",
    discharging: "discharging {w}",
    standby: "Standby",
    speaker: "Battery",
    level: "charge level",
    no_integration: "Integration “sonnenbatterie” not found.",
    choose: "Please select a battery in the card editor.",
    bad_device: "The selected device has no sensors from the “sonnenbatterie” integration.",
    missing: "Sensor missing or disabled: {list}",
    name_status: "system status",
    name_care: "battery care",
    name_flow: "operating state",
    name_soc: "charge level",
    name_power: "charge/discharge power",
    device_id: "Battery",
    title: "Title (optional)",
    entities: "Override sensors (optional)",
    device_help: "Can stay empty if you have only one battery.",
  },
};

const lang = (hass) => String(hass?.locale?.language || hass?.language || navigator.language || "en");
const dict = (l) => (l.toLowerCase().startsWith("de") ? I18N.de : I18N.en);
const valid = (s) => !!s && s.state !== "unavailable" && s.state !== "unknown";
const num = (s) => (valid(s) && s.state !== "" && !isNaN(+s.state) ? +s.state : null);
const watt = (w, l) =>
  w >= 1000 ? (w / 1000).toLocaleString(l, { maximumFractionDigits: 1 }) + " kW" : Math.round(w) + " W";

// devices that have a sonnenBatterie system status sensor
const findBatteries = (registry) => [
  ...new Set(
    Object.values(registry || {})
      .filter((e) => e.platform === PLATFORM && e.translation_key === KEYS.status && e.device_id)
      .map((e) => e.device_id)
  ),
];

const resolve = (registry, config) => {
  const all = Object.values(registry || {}).filter((e) => e.platform === PLATFORM);
  const batteries = findBatteries(registry);
  const device = config.device_id || (batteries.length === 1 ? batteries[0] : undefined);
  const own = device ? all.filter((e) => e.device_id === device) : [];
  const overrides = config.entities || {};
  const ids = {};
  for (const [key, translationKey] of Object.entries(KEYS)) {
    ids[key] = overrides[key] || own.find((e) => e.translation_key === translationKey)?.entity_id;
  }
  let problem = null;
  if (!ids.status) {
    if (!all.length) problem = "no_integration";
    else if (config.device_id && !own.length) problem = "bad_device";
    else if (!device && batteries.length > 1) problem = "choose";
  }
  return { ids, problem };
};

const ringState = (states, ids) => {
  const status = states[ids.status];
  const care = states[ids.care];
  if (!valid(status)) return { key: "off", led: "" };
  const led = valid(care) ? String(care.attributes.led_status || "") : "";
  const code = led.toUpperCase();
  const grid = String(status.state).toLowerCase();
  let key = "white";
  if (/ERROR|FAULT|FAILURE|CRITICAL/.test(code)) key = "red";
  else if (grid !== "ongrid" || /OFF_?GRID/.test(code)) key = "green";
  else if (/INTERNET|NO_?CONNECTION|OFFLINE/.test(code)) key = "orange";
  const inCare = /BATTERY_CARE/.test(code) || (valid(care) && care.state === "True");
  if (key === "white" && inCare) key = "purple";
  const known = key !== "white" || code === "" || /ONGRID_READY|BATTERY_CARE/.test(code);
  return { key, led, known, care: inCare };
};

class SonnenbatterieEclipseCard extends HTMLElement {
  static getConfigForm() {
    const t = dict(lang(document.querySelector("home-assistant")?.hass));
    return {
      schema: [
        { name: "device_id", selector: { device: { integration: PLATFORM } } },
        { name: "title", selector: { text: {} } },
        {
          type: "expandable",
          name: "entities",
          title: t.entities,
          schema: Object.keys(KEYS).map((name) => ({ name, selector: { entity: { domain: "sensor" } } })),
        },
      ],
      computeLabel: (s) => t["name_" + s.name] || t[s.name] || s.name,
      computeHelper: (s) => (s.name === "device_id" ? t.device_help : undefined),
    };
  }

  static getStubConfig(hass) {
    const batteries = findBatteries(hass?.entities);
    return batteries.length === 1 ? { device_id: batteries[0] } : {};
  }

  setConfig(config) {
    this._config = config || {};
    this._registry = undefined;
    if (this._hass) this._render();
  }

  getCardSize() { return 4; }
  getGridOptions() { return { columns: 12, rows: "auto" }; }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _render() {
    if (!this.shadowRoot) this._build();
    const hass = this._hass;
    // the registry object only changes when entities change
    if (this._registry !== hass.entities || !this._resolved) {
      this._registry = hass.entities;
      this._resolved = resolve(hass.entities, this._config);
    }
    const { ids, problem } = this._resolved;
    const states = hass.states;
    const l = lang(hass);
    const t = dict(l);

    const r = ringState(states, ids);
    const color = RING[r.key];
    const soc = num(states[ids.soc]);
    const power = num(states[ids.power]);
    const flow = valid(states[ids.flow]) ? states[ids.flow].state : "";

    let sub = "";
    if (r.key !== "off") {
      if ((flow === "charging" || flow === "discharging") && power !== null)
        sub = t[flow].replace("{w}", watt(Math.abs(power), l));
      else if (flow === "standby") sub = t.standby;
    }
    const text =
      t[r.key] +
      (r.care && r.key !== "purple" ? " · " + t.purple : "") +
      (r.known === false ? " · " + r.led : "");

    let hint = "";
    if (problem) hint = t[problem];
    else {
      const missing = Object.keys(KEYS).filter((k) => !ids[k] || !states[ids[k]]);
      if (missing.length) hint = t.missing.replace("{list}", missing.map((k) => t["name_" + k]).join(", "));
    }

    const ring = this.shadowRoot.querySelector(".ring");
    ring.style.setProperty("--k", color.ring);
    ring.style.setProperty("--g", color.glow);
    ring.classList.toggle("pulse", color.pulse);
    ring.classList.toggle("off", r.key === "off");

    const socText = r.key === "off" || soc === null ? "–" : Math.round(soc) + " %";
    this._set(".title", this._config.title || "");
    this._set(".soc", socText);
    this._set(".sub", sub);
    this._set(".state", text);
    this._set(".hint", hint);
    ring.setAttribute(
      "aria-label",
      `${t.speaker}: ${text}, ${t.level} ${socText}${sub ? ", " + sub : ""}`
    );
  }

  _set(selector, value) {
    const el = this.shadowRoot.querySelector(selector);
    if (el.textContent !== String(value)) el.textContent = value;
  }

  _build() {
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>
      ha-card { display:flex; flex-direction:column; align-items:center; padding:40px 16px 18px; cursor:pointer; height:100%; box-sizing:border-box; }
      .title { align-self:flex-start; margin:-24px 0 32px; font-size:16px; font-weight:500; color:var(--primary-text-color); }
      .ring { position:relative; flex:none; width:150px; height:150px; border-radius:50%; border:10px solid var(--k); box-sizing:border-box; display:flex; flex-direction:column; align-items:center; justify-content:center; }
      .halo { position:absolute; inset:-10px; border-radius:50%; pointer-events:none; box-shadow:0 0 34px 8px rgba(var(--g),.85), 0 0 10px 2px rgba(var(--g),.7), inset 0 0 20px 2px rgba(var(--g),.65); }
      .off .halo { display:none; }
      .pulse .halo { animation:p 3.2s ease-in-out infinite; }
      @keyframes p { 0%,100% { opacity:.25; } 50% { opacity:1; } }
      @media (prefers-reduced-motion: reduce) { .pulse .halo { animation:none; } }
      .soc { font-size:28px; font-weight:500; color:var(--primary-text-color); line-height:1.2; }
      .sub { font-size:13px; color:var(--secondary-text-color); }
      .state { margin-top:32px; font-size:14px; color:var(--primary-text-color); text-align:center; }
      .hint { margin-top:8px; font-size:13px; color:var(--warning-color, #c77700); text-align:center; }
      .title:empty, .hint:empty { display:none; }
    </style>
    <ha-card tabindex="0" role="button">
      <div class="title"></div>
      <div class="ring" role="img"><div class="halo"></div><div class="soc"></div><div class="sub"></div></div>
      <div class="state"></div>
      <div class="hint"></div>
    </ha-card>`;
    const card = this.shadowRoot.querySelector("ha-card");
    const more = () => {
      const entityId = this._resolved?.ids.soc || this._resolved?.ids.status;
      if (!entityId) return;
      this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId } }));
    };
    card.addEventListener("click", more);
    card.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        more();
      }
    });
  }
}

if (!customElements.get(TYPE)) {
  customElements.define(TYPE, SonnenbatterieEclipseCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: TYPE,
    name: "sonnenBatterie Eclipse Ring",
    description: "Unofficial: LED ring of a sonnenBatterie",
    preview: true,
  });
  console.info(`${TYPE} ${VERSION}`);
}

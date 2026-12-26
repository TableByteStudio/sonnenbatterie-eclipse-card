/*
 * sonnenbatterie-eclipse-card
 * Unofficial Home Assistant card that mimics the Eclipse LED ring of a sonnenBatterie.
 * MIT License
 */
const VERSION = "1.3.0";
const TYPE = "sonnenbatterie-eclipse-card";
const PLATFORM = "sonnenbatterie";

// config key -> translation_key of the integration's sensor
const KEYS = {
  status: "state_system_status",
  care: "battery_care",
  flow: "state_sonnenbatterie",
  soc: "state_battery_percentage_user",
  power: "state_battery_inout",
  led: "led_animation", // since integration 2026.12.4 and only if the battery reports it
};
const OPTIONAL = ["led"];

const RING = {
  white: {}, // depends on the "blue" setting, see whiteRing
  green: { ring: "#3fae55", glow: "63,174,85" },
  orange: { ring: "#ef8a1d", glow: "239,138,29" },
  red: { ring: "#d93a3a", glow: "217,58,58" },
  purple: { ring: "#8e5bd0", glow: "150,90,230" },
  blue: { ring: "#2f62e8", glow: "47,98,232" },
  sonnengradient: { ring: "#f4a100", glow: "244,161,0" }, // the gradient itself is drawn by .sun
  yellow: { ring: "#f2c91d", glow: "242,201,29" }, // not reported so far
  unknown: { ring: "#a3a8ad", glow: "163,168,173" }, // any other color: neutral instead of a wrong one
  off: { ring: "var(--disabled-color, #9e9e9e)", glow: "0,0,0" },
};

// what the LED shows -> meaning; white, green, orange and solid red are documented in sonnen's manual
const MEANING = {
  pulsing_white: "white",
  pulsing_green: "green",
  pulsing_orange: "orange",
  pulsing_red: "red",
  blinking_red: "red",
  solid_red: "red",
  pulsing_purple: "purple",
  blinking_purple: "update",
};
const ANIMATIONS = ["pulsing", "blinking", "rotating", "solid"];

// realistic style: [bright phase, dark phase] of the pulse; the blue was matched to a video of a real Eclipse
const REAL = {
  white: ["#5fa3f8", "#1c2f78"],
  green: ["#4fce70", "#0f4a22"],
  orange: ["#ffa03c", "#6b3500"],
  red: ["#f04a4a", "#6e1212"],
  purple: ["#a878f0", "#3a1f6e"],
  blue: ["#3f6cf5", "#101f6b"],
  sonnengradient: ["#ffb52e", "#7a4300"],
  yellow: ["#ffdc3d", "#665200"],
  unknown: ["#b4b9be", "#43474b"],
  off: ["#9e9e9e", "#6a6a6a"],
};

const DEFAULTS = {
  style: "classic", // cards without the setting keep their look; new cards get "realistic", see getStubConfig
  show_title: true,
  show_soc: true,
  show_state: true,
  blue: 35, // share of light blue in the white ring, %
  corona: 100, // size of the glow, %
  brightness: 100, // %
  pulse: "swell",
  reverse: false,
};
const LIMITS = { blue: [0, 100], corona: [0, 150], brightness: [20, 100] };
// "none" instead of "off", because YAML may read a bare off as false
const PULSES = ["swell", "orbit", "breathe", "none"];
const STYLES = ["realistic", "classic"];
const CHOICES = { pulse: PULSES, style: STYLES };

const settings = (config) => {
  const s = {};
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const value = config[key];
    if (LIMITS[key]) {
      const [min, max] = LIMITS[key];
      const n = parseFloat(value);
      s[key] = isNaN(n) ? fallback : Math.min(max, Math.max(min, n));
    } else if (CHOICES[key]) s[key] = CHOICES[key].includes(value) ? value : fallback;
    else s[key] = typeof value === "boolean" ? value : fallback;
  }
  return s;
};

const mix = (a, b, share) => a.map((v, i) => Math.round(v + (b[i] - v) * share)).join(",");
const whiteRing = (blue, light) => {
  const glow = Math.min(1, (blue / 100) * 1.7);
  return {
    ring: `rgb(${mix([255, 255, 255], [140, 196, 255], blue / 100)})`,
    // white light is invisible on a white card, so the light theme needs a darker glow
    glow: light ? mix([110, 150, 190], [40, 150, 255], glow) : mix([225, 235, 245], [60, 150, 255], glow),
  };
};

// the text color tells light and dark themes apart, also for themes set per view or card
const isLight = (el, hass) => {
  const rgb = getComputedStyle(el).color.match(/^rgba?\((\d+), (\d+), (\d+)/);
  if (!rgb) return hass.themes?.darkMode === false;
  return 0.299 * rgb[1] + 0.587 * rgb[2] + 0.114 * rgb[3] < 128;
};

const I18N = {
  de: {
    white: "Normalbetrieb",
    green: "Netzausfall – Notstrom",
    orange: "Keine Internetverbindung",
    red: "Fehler",
    purple: "Batteriepflege",
    update: "Softwareupdate",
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
    name_led: "Status-LED",
    led_off: "LED aus",
    led_pulsing: "LED pulsiert {c}",
    led_blinking: "LED blinkt {c}",
    led_rotating: "LED rotiert {c}",
    led_solid: "LED leuchtet {c}",
    color_white: "weiß",
    color_green: "grün",
    color_orange: "orange",
    color_red: "rot",
    color_blue: "blau",
    color_purple: "lila",
    color_yellow: "gelb",
    color_sonnengradient: "im Farbverlauf",
    device_id: "Batterie",
    title: "Titel (optional)",
    entities: "Sensoren überschreiben (optional)",
    device_help: "Bei nur einer Batterie darf das Feld leer bleiben.",
    display: "Anzeige",
    show_title: "Titel anzeigen",
    show_soc: "Ladezustand anzeigen",
    show_state: "Betriebszustand anzeigen",
    ring: "Ring",
    style: "Ringstil",
    style_realistic: "Realistisch",
    style_classic: "Klassisch",
    blue: "Hellblau-Anteil im weißen Ring",
    corona: "Größe der Corona",
    brightness: "Helligkeit",
    pulse: "Pulseffekt",
    pulse_help: "Ohne Auswahl: atmender Umlauf.",
    pulse_swell: "Atmender Umlauf",
    pulse_orbit: "Umlauf",
    pulse_breathe: "Atmen",
    pulse_none: "Aus",
    reverse: "Gegen den Uhrzeigersinn",
  },
  en: {
    white: "Normal operation",
    green: "Grid outage – backup power",
    orange: "No internet connection",
    red: "Error",
    purple: "Battery care",
    update: "Software update",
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
    name_led: "status LED",
    led_off: "LED off",
    led_pulsing: "LED pulsing {c}",
    led_blinking: "LED blinking {c}",
    led_rotating: "LED rotating {c}",
    led_solid: "LED solid {c}",
    color_white: "white",
    color_green: "green",
    color_orange: "orange",
    color_red: "red",
    color_blue: "blue",
    color_purple: "purple",
    color_yellow: "yellow",
    color_sonnengradient: "gradient",
    device_id: "Battery",
    title: "Title (optional)",
    entities: "Override sensors (optional)",
    device_help: "Can stay empty if you have only one battery.",
    display: "Display",
    show_title: "Show title",
    show_soc: "Show charge level",
    show_state: "Show operating state",
    ring: "Ring",
    style: "Ring style",
    style_realistic: "Realistic",
    style_classic: "Classic",
    blue: "Light blue in the white ring",
    corona: "Corona size",
    brightness: "Brightness",
    pulse: "Pulse effect",
    pulse_help: "If nothing is selected: breathing orbit.",
    pulse_swell: "Breathing orbit",
    pulse_orbit: "Orbit",
    pulse_breathe: "Breathing",
    pulse_none: "Off",
    reverse: "Counterclockwise",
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

// what the real LED shows, or null if the integration or the battery does not report it
const readLed = (state) => {
  if (!valid(state)) return null;
  if (state.state === "off") return { animation: "off", color: "off" };
  // "other" is a combination the integration does not know yet; its parts are in the attributes
  const [animation, color] =
    state.state === "other" ? [state.attributes.animation, state.attributes.color] : state.state.split("_");
  return ANIMATIONS.includes(animation) && color ? { animation, color } : null;
};

// without the LED sensor: color and meaning guessed from status and LED code
const deriveState = (states, ids) => {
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

// key: meaning (text), color and animation: the ring, label: LED state without a known meaning
const ringState = (states, ids) => {
  const derived = deriveState(states, ids);
  const guess = { ...derived, color: derived.key, animation: /^(red|off)$/.test(derived.key) ? "solid" : "pulsing" };
  const led = readLed(states[ids.led]);
  if (derived.key === "off" || !led) return guess;
  const outage = String(states[ids.status].state).toLowerCase() !== "ongrid";
  const meaning = MEANING[led.animation + "_" + led.color];
  // the LED is only read every few minutes, the system status is faster
  if (outage && meaning === "white") return { ...guess, key: "green", color: "green", animation: "pulsing", known: true };
  const key = outage && meaning !== "red" ? "green" : meaning || derived.key;
  return {
    ...derived,
    key,
    color: RING[led.color] ? led.color : "unknown",
    animation: led.animation,
    known: true,
    label: meaning === key ? null : led,
  };
};

class SonnenbatterieEclipseCard extends HTMLElement {
  static getConfigForm() {
    const t = dict(lang(document.querySelector("home-assistant")?.hass));
    const toggle = (name) => ({ name, default: DEFAULTS[name], selector: { boolean: {} } });
    const dropdown = (name) => ({
      name,
      default: DEFAULTS[name],
      selector: {
        select: { mode: "dropdown", options: CHOICES[name].map((value) => ({ value, label: t[name + "_" + value] })) },
      },
    });
    // the realistic ring has its own colors and pulse
    const classic = { field: "style", operator: "not_in", value: ["realistic"] };
    const slider = (name) => ({
      name,
      default: DEFAULTS[name],
      selector: {
        number: { min: LIMITS[name][0], max: LIMITS[name][1], step: 5, mode: "slider", unit_of_measurement: "%" },
      },
    });
    return {
      schema: [
        { name: "device_id", selector: { device: { integration: PLATFORM } } },
        { name: "title", selector: { text: {} } },
        {
          type: "expandable",
          name: "display",
          title: t.display,
          flatten: true,
          schema: ["show_title", "show_soc", "show_state"].map(toggle),
        },
        {
          type: "expandable",
          name: "ring",
          title: t.ring,
          flatten: true,
          schema: [
            dropdown("style"),
            { ...slider("blue"), visible: classic },
            ...["corona", "brightness"].map(slider),
            { ...dropdown("pulse"), visible: classic },
            {
              ...toggle("reverse"),
              visible: [classic, { field: "pulse", operator: "not_in", value: ["breathe", "none"] }],
            },
          ],
        },
        {
          type: "expandable",
          name: "entities",
          title: t.entities,
          schema: Object.keys(KEYS).map((name) => ({ name, selector: { entity: { domain: "sensor" } } })),
        },
      ],
      computeLabel: (s) => t["name_" + s.name] || t[s.name] || s.name,
      computeHelper: (s) => ({ device_id: t.device_help, pulse: t.pulse_help })[s.name],
    };
  }

  static getStubConfig(hass) {
    const batteries = findBatteries(hass?.entities);
    return { ...(batteries.length === 1 && { device_id: batteries[0] }), style: "realistic" };
  }

  setConfig(config) {
    this._config = config || {};
    this._settings = settings(this._config);
    this._registry = undefined;
    if (this._hass) this._render();
  }

  connectedCallback() {
    // the theme is only known once the card is on the page
    if (this._hass && this._config) this._render();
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
    const s = this._settings;
    const card = this.shadowRoot.querySelector("ha-card");
    const light = isLight(card, hass);
    const color = r.color === "white" ? whiteRing(s.blue, light) : RING[r.color];
    const real = s.style === "realistic";
    const pulsing = r.animation === "pulsing";
    const pulse = pulsing && !real ? s.pulse : "none";
    const moving = real || s.pulse !== "none";
    const noData = r.key === "off";
    const off = r.color === "off"; // no data or the LED is off
    const soc = num(states[ids.soc]);
    const power = num(states[ids.power]);
    const flow = valid(states[ids.flow]) ? states[ids.flow].state : "";

    let sub = "";
    if (!noData) {
      if ((flow === "charging" || flow === "discharging") && power !== null)
        sub = t[flow].replace("{w}", watt(Math.abs(power), l));
      else if (flow === "standby") sub = t.standby;
    }
    const label =
      r.label && t["led_" + r.label.animation].replace("{c}", t["color_" + r.label.color] || r.label.color);
    // an LED state without a known meaning is only described, not called normal operation
    const text =
      (label && r.key === "white" ? label : t[r.key]) +
      (r.care && r.key !== "purple" ? " · " + t.purple : "") +
      (r.known === false ? " · " + r.led : "") +
      (label && r.key !== "white" ? " · " + label : "");

    let hint = "";
    if (problem) hint = t[problem];
    else {
      const missing = Object.keys(KEYS).filter(
        (k) => !states[ids[k]] && (!OPTIONAL.includes(k) || this._config.entities?.[k])
      );
      if (missing.length) hint = t.missing.replace("{list}", missing.map((k) => t["name_" + k]).join(", "));
    }

    const ring = this.shadowRoot.querySelector(".ring");
    ring.style.setProperty("--k", color.ring);
    ring.style.setProperty("--g", color.glow);
    ring.style.setProperty("--hi", REAL[r.color][0]);
    ring.style.setProperty("--lo", REAL[r.color][1]);
    ring.style.setProperty("--b", off ? 1 : s.brightness / 100);
    card.style.setProperty("--c", s.corona / 100);
    ring.classList.toggle("swell", pulse === "swell");
    ring.classList.toggle("orbiting", pulse === "orbit");
    ring.classList.toggle("breathe", pulse === "breathe");
    ring.classList.toggle("reverse", s.reverse);
    ring.classList.toggle("edge", !real && light && r.color === "white");
    ring.classList.toggle("real", real);
    ring.classList.toggle("glide", real && pulsing);
    ring.classList.toggle("blink", moving && r.animation === "blinking");
    ring.classList.toggle("spin", moving && r.animation === "rotating");
    ring.classList.toggle("gradient", r.color === "sonnengradient");
    ring.classList.toggle("light", light);
    ring.classList.toggle("off", off);

    const socText = noData || soc === null ? "–" : Math.round(soc) + " %";
    this._set(".title", (s.show_title && this._config.title) || "");
    this._set(".soc", s.show_soc ? socText : "");
    this._set(".sub", s.show_soc ? sub : "");
    this._set(".state", s.show_state ? text : "");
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
      ha-card { display:flex; flex-direction:column; align-items:center; padding:40px 16px 18px; cursor:pointer; height:100%; box-sizing:border-box; color:var(--primary-text-color); overflow:clip; --room:max(0px, (var(--c, 1) - 1) * 44px); }
      .title { align-self:flex-start; margin:-24px 0 32px; font-size:16px; font-weight:500; }
      .ring { position:relative; flex:none; width:150px; height:150px; margin:var(--room) 0 calc(32px + var(--room)); display:flex; flex-direction:column; align-items:center; justify-content:center; }
      .band, .orbit, .halo { position:absolute; border-radius:50%; box-sizing:border-box; pointer-events:none; }
      .band { inset:0; border:10px solid var(--k); opacity:calc(var(--dim, 1) * (.3 + .7 * var(--b))); }
      .edge::before, .edge::after { content:""; position:absolute; inset:-1px; border:1px solid rgba(50,115,180,.5); border-radius:50%; pointer-events:none; }
      .edge::after { inset:9px; }
      .orbit { inset:-80px; opacity:var(--b); }
      .halo { inset:80px; border:10px solid var(--k); box-shadow:0 0 calc(34px * var(--c)) calc(8px * var(--c)) rgba(var(--g),.85), 0 0 calc(10px * var(--c)) calc(2px * var(--c)) rgba(var(--g),.7), inset 0 0 calc(20px * var(--c)) calc(2px * var(--c)) rgba(var(--g),.65); }
      .off .orbit { display:none; }
      /* realistic: inner disc 90 % of the ring, shifted by 4.7 % of the radius, so the band forms a crescent */
      .eclipse { display:none; position:absolute; inset:0; width:100%; height:100%; overflow:visible; pointer-events:none; }
      .real .eclipse { display:block; opacity:calc(.3 + .7 * var(--b)); }
      .real .band, .real .orbit { display:none; }
      .real .soc, .real .sub { left:1.1%; top:2.1%; }
      /* sonnen gradient: a masked ring, so the colors can turn while its shape stays */
      .sun { display:none; position:absolute; inset:0; border-radius:50%; overflow:hidden; pointer-events:none; opacity:calc(.3 + .7 * var(--b)); --hole:radial-gradient(circle at 50% 50%, transparent 65px, #000 65.5px); -webkit-mask:var(--hole); mask:var(--hole); }
      .sun::before { content:""; position:absolute; inset:0; border-radius:50%; background:conic-gradient(#ffd83d, #ff9a1f, #f0573c, #d63a78, #f0573c, #ff9a1f, #ffd83d); }
      .real .sun { --hole:radial-gradient(circle at 51.1% 52.08%, transparent 67.3px, #000 67.8px); }
      .gradient .sun { display:block; }
      .gradient .fill { display:none; }
      .aura { stroke-width:calc(5px * var(--c)); opacity:calc(var(--b) * min(1, .6 + .1 * var(--c))); filter:blur(calc(5px * var(--c))); }
      .off .aura { display:none; }
      .shade { filter:blur(1.5px); }
      .peak { opacity:0; }
      .contour { display:none; }
      .light .contour { display:inline; }
      @media (prefers-reduced-motion: no-preference) {
        .breathe .halo { animation:breathe 3.2s ease-in-out infinite; }
        .orbiting .orbit { animation:turn 4s linear infinite; }
        .orbiting { --dim:.65; }
        .swell { --dim:.7; }
        .orbiting .orbit { --m0:.08; --m1:.25; }
        .swell .orbit { --m0:.1; --m1:.4; animation:turn 8s linear infinite; }
        /* 2.5 breaths per turn, so the brightest point does not stay in one place */
        .swell .halo { animation:swell 3.2s ease-in-out infinite; }
        .swell .orbit, .orbiting .orbit {
          --mask:conic-gradient(rgba(0,0,0,var(--m0)), rgba(0,0,0,var(--m1)) 25%, #000 50%, rgba(0,0,0,var(--m1)) 75%, rgba(0,0,0,var(--m0)));
          -webkit-mask:var(--mask); mask:var(--mask);
        }
        .glide .bright { animation:glide 7.7s linear infinite; }
        .glide .peak { animation:peak 7.7s linear infinite; }
        /* step-end: half a second at the normal opacity, half a second dimmed */
        .blink .band, .blink .orbit, .blink .sun, .blink .eclipse { animation:blink 1s step-end infinite; }
        .spin .sun::before { animation:turn 3s linear infinite; }
        .reverse .orbit { animation-direction:reverse !important; }
      }
      @keyframes breathe { 0%,100% { opacity:.25; } 50% { opacity:1; } }
      @keyframes swell { 0%,100% { opacity:.6; } 50% { opacity:1; } }
      /* measured from a video: the whole ring at once, long bright phase, short dark one */
      @keyframes glide { 0%,100% { opacity:0; } 7%,93% { opacity:.1; } 12%,88% { opacity:.33; } 18%,82% { opacity:.55; } 25%,75% { opacity:.73; } 38%,62% { opacity:.89; } 50% { opacity:1; } }
      @keyframes peak { 0%,18%,82%,100% { opacity:0; } 25%,75% { opacity:.25; } 38%,62% { opacity:.7; } 50% { opacity:1; } }
      @keyframes blink { 50% { opacity:.12; } }
      @keyframes turn { to { transform:rotate(360deg); } }
      .soc { position:relative; font-size:28px; font-weight:500; line-height:1.2; }
      .sub { position:relative; font-size:13px; color:var(--secondary-text-color); }
      .state { font-size:14px; text-align:center; }
      .hint { margin-top:8px; font-size:13px; color:var(--warning-color, #c77700); text-align:center; }
      .title:empty, .state:empty, .hint:empty { display:none; }
    </style>
    <ha-card tabindex="0" role="button">
      <div class="title"></div>
      <div class="ring" role="img"><div class="band"></div><div class="orbit"><div class="halo"></div></div><div class="sun"></div><svg class="eclipse" viewBox="0 0 200 200" fill="none" aria-hidden="true">
        <clipPath id="crescent"><path clip-rule="evenodd" d="M0 100a100 100 0 1 0 200 0a100 100 0 1 0-200 0zM12.2 104.15a90 90 0 1 0 180 0a90 90 0 1 0-180 0z"/></clipPath>
        <g class="bright"><circle class="aura" cx="100" cy="100" r="99" stroke="var(--hi)"/></g>
        <g class="fill" clip-path="url(#crescent)">
          <rect width="200" height="200" fill="var(--lo)"/>
          <rect class="bright" width="200" height="200" fill="var(--hi)"/>
          <circle class="shade" cx="102.2" cy="104.15" r="93" stroke="var(--lo)" stroke-width="8" opacity=".38"/>
          <g opacity=".45"><rect class="peak" width="200" height="200" fill="#fff"/></g>
          <circle cx="100" cy="100" r="96.2" stroke="#fff" stroke-width=".8" opacity=".6"/>
        </g>
        <circle cx="100" cy="100" r="100.4" stroke="var(--hi)" opacity=".7"/>
        <circle cx="100" cy="100" r="99" stroke="#fff" stroke-width="1.7"/>
        <circle cx="102.2" cy="104.15" r="90.4" stroke="#fff" stroke-width="1.7"/>
        <circle class="contour" cx="102.2" cy="104.15" r="89.3" stroke="var(--hi)" stroke-width=".9"/>
      </svg><div class="soc"></div><div class="sub"></div></div>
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

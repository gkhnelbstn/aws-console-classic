// ==UserScript==
// @name         AWS Console: nyan theme
// @namespace    https://github.com/mertemr/aws-console-classic
// @version      1.3.0
// @description  Rainbow space-cat theme for the AWS Console: starfield background, rainbow header and buttons, a cat flying across the bottom.
// @license      MIT
// @match        https://console.aws.amazon.com/*
// @match        https://*.console.aws.amazon.com/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// ==/UserScript==

// Works alone or on top of aws-console-classic.user.js. Targets stable element/ARIA hooks,
// not hashed Cloudscape class names, so it survives console rebuilds.
//
// The stars sit on the top document. Two things paint over them once the console loads:
// the Cloudscape layout background (--color-background-layout-main-<hash>) and service
// iframes (e.g. EC2), which Tampermonkey does not inject into. So the layout token is found
// at runtime and made transparent, and every same-origin iframe is themed from the top frame.
// Dark mode is forced: with a see-through layout, light-mode text would sit on dark space.

(() => {
  "use strict";

  const RAINBOW = "linear-gradient(90deg,#ff0000,#ff9900,#ffff00,#33ff00,#0099ff,#6633ff)";
  const NAV_BG = "#0a1630";
  const PANEL = "#0b1a36";
  const STARS = [
    "radial-gradient(2px 2px at 20px 30px, #fff, transparent)",
    "radial-gradient(2px 2px at 140px 80px, #fff, transparent)",
    "radial-gradient(1px 1px at 90px 160px, #fff, transparent)",
    "radial-gradient(2px 2px at 220px 120px, #ffe, transparent)",
    "radial-gradient(1px 1px at 260px 20px, #fff, transparent)",
  ].join(",");
  const DARK = ["awsui-dark-mode", "awsui-polaris-dark-mode"];
  // Cloudscape token (name without hash) -> value. The layout clears so the stars show; cards
  // and side panels turn navy so they sit in the space palette instead of near-black.
  const TOKEN_VALUES = [
    [/^--color-background-layout-main-[a-z0-9]{6}$/, "transparent"],
    [/^--color-background-(container-content|container-header|layout-panel(-content)?)-[a-z0-9]{6}$/, PANEL],
    [/^--color-background-input-default-[a-z0-9]{6}$/, "#06112a"],
  ];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTop = window.top === window;

  // Top document gets the stars; frames stay transparent so the top's stars show through.
  // A color-scheme mismatch makes Chrome paint an opaque backdrop behind an iframe, so both
  // sides declare dark.
  const themeCss = (top) => `
    :root { color-scheme: dark !important; }
    html {
      background-color: ${top ? "#0f3a6b" : "transparent"} !important;
      background-image: ${top ? STARS : "none"} !important;
      background-size: 300px 200px !important;
    }
    body, iframe { background: transparent !important; }

    /* Top nav: deep space with a rainbow stripe along the bottom edge. The stripe is a
       background layer, not a border, so the nav keeps the height the layout measured. */
    #awsc-navigation-container {
      background: ${RAINBOW} left bottom / 100% 3px no-repeat, ${NAV_BG} !important;
    }
    /* The service toolbar under the nav: see-through, blurring what scrolls beneath it. */
    section[class*="awsui_universal-toolbar"] {
      background: rgba(10, 22, 48, .55) !important;
      backdrop-filter: blur(6px);
    }

    /* Full-page tables have no card of their own and would sit straight on the stars;
       give the rows and the sticky header a panel. */
    [class*="awsui_header-variant-full-page_"] {
      background: ${PANEL} !important;
      border-radius: 12px 12px 0 0;
    }
    [class*="awsui_wrapper_"][class*="awsui_variant-full-page_"] {
      background: ${PANEL} !important;
      border-radius: 0 0 12px 12px;
    }

    /* Primary buttons. Cloudscape links carry variant-primary too, so match buttons only. */
    :is(button, a)[class*="awsui_button_"][class*="variant-primary"] {
      background: ${RAINBOW} !important;
      background-size: 200% 100% !important;
      border-color: #ff99cc !important;
      color: #1b1b3a !important;
      animation: nyan-slide 3s linear infinite;
    }
    @keyframes nyan-slide { to { background-position: 200% 0; } }

    a:hover { color: #ff66cc !important; }

    #nyan-cat {
      position: fixed; bottom: 8px; left: -280px; z-index: 2147483647;
      pointer-events: none; display: flex; align-items: center;
    }
    #nyan-cat .trail { width: 200px; height: 24px; background: linear-gradient(#f00 0 16%,#f90 0 33%,#ff0 0 50%,#3f0 0 66%,#09f 0 83%,#63f 0); opacity: .9; }
    #nyan-cat svg { width: 68px; height: 42px; shape-rendering: crispEdges; }
    #nyan-music {
      position: fixed; right: 12px; bottom: 60px; z-index: 2147483647;
      width: 36px; height: 36px; border-radius: 50%; border: 2px solid #ff99cc;
      background: #0f3a6b; color: #fff; font-size: 16px; cursor: pointer;
    }

    @media (prefers-reduced-motion: reduce) {
      button, a { animation: none !important; }
      #nyan-cat { display: none; }
    }
  `;

  // Idempotent: the top frame and a frame's own copy of this script may both theme a document.
  function theme(doc, top) {
    const root = doc.documentElement;
    if (!root) return;

    let style = doc.getElementById("nyan-theme");
    if (!style) {
      style = doc.createElement("style");
      style.id = "nyan-theme";
      style.textContent = themeCss(top);
      (doc.head || root).appendChild(style);
    }

    const body = doc.body;
    if (!body) return;
    for (const c of DARK) if (!body.classList.contains(c)) body.classList.add(c);

    // Token names carry a per-build hash; the computed style lists custom properties, so
    // read the real names from there and set them on every element.
    const decls = [];
    for (const n of doc.defaultView.getComputedStyle(body)) {
      const hit = TOKEN_VALUES.find(([re]) => re.test(n));
      if (hit) decls.push(`${n}: ${hit[1]} !important`);
    }
    const css = decls.length ? `*, *::before, *::after { ${decls.join(";")} }` : "";
    let layout = doc.getElementById("nyan-layout");
    if (!layout) {
      layout = doc.createElement("style");
      layout.id = "nyan-layout";
      (doc.head || root).appendChild(layout);
    }
    if (layout.textContent !== css) layout.textContent = css;
  }

  // Same-origin frames, nested ones included. Cross-origin frames throw and are skipped;
  // those run their own copy of this script when they match @match.
  function frameDocs(doc, out = []) {
    for (const f of doc.querySelectorAll("iframe")) {
      let d = null;
      try { d = f.contentDocument; } catch (_) {}
      if (d && d.documentElement) { out.push(d); frameDocs(d, out); }
    }
    return out;
  }

  function tick() {
    try {
      theme(document, isTop);
      if (isTop) for (const d of frameDocs(document)) theme(d, false);
      if (isTop && document.body && !document.getElementById("nyan-cat")) addCat();
    } catch (e) {
      console.warn("[aws-console-nyan]", e);
    }
  }

  // Original pixel sprite (34x21), drawn for this script. One char per pixel, "." = empty.
  const SPRITE = [
    "....DDDDDDDDDDDDDDDDDD............",
    "...DTTTTTTTTTTTTTTTTTTD...........",
    "..DTTPPPPPPPPPPPPPPPPTTD..........",
    "..DTPPPSPPPPPPPPPSPPPPTD..........",
    "..DTPPPPPPPPRPPPPPPPPPTD..........",
    "..DTPPRPPPPPPPPPPPPGG.TD....GG....",
    "..DTPPPPPPPSPPPPPPGLLG.D...GLLG...",
    "..DTPPPPPPPPPPPPPPGLLLGGGGGGLLLG..",
    "GGDTPPPPSPPPPPRPPGLLLLLLLLLLLLLG..",
    "GLGTPPPPPPPPPPPPPGLLLWKLLLLLWKLG..",
    ".GGTPPPRPPPPPPPPPGLLLKKLLGLLKKLG..",
    "...DTPPPPPPPSPPPPGLCCLLLLLLLLLCCG.",
    "...DTPPPPPPPPPPPPGLCCLGLLGLLGLCCG.",
    "...DTTPPPSPPPPPPPPGLLLGGGGGGGLLG..",
    "...DTTTTTTTTTTTTTTTGLLLLLLLLLLG...",
    "....DDDDDDDDDDDDDDDDGGGGGGGGGG....",
    "....GLLG..GLLG.......GLLG..GLLG...",
    "....GGG...GGG........GGG...GGG....",
  ];
  const COLORS = { D: "#222", T: "#ffcc99", P: "#ff99ff", S: "#ff3399", R: "#9933ff",
    G: "#222", L: "#999", W: "#fff", K: "#222", C: "#ff9999" };

  // Built with createElementNS so the console's Trusted Types policy has nothing to block.
  const SVG_NS = "http://www.w3.org/2000/svg";
  const makeSprite = () => {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${SPRITE[0].length} ${SPRITE.length}`);
    SPRITE.forEach((row, y) => [...row].forEach((ch, x) => {
      if (!COLORS[ch]) return;
      const r = document.createElementNS(SVG_NS, "rect");
      r.setAttribute("x", x); r.setAttribute("y", y);
      r.setAttribute("width", 1); r.setAttribute("height", 1);
      r.setAttribute("fill", COLORS[ch]);
      svg.appendChild(r);
    }));
    return svg;
  };

  // Original 8-bit loop: square-wave lead + triangle bass, scheduled ahead on the audio clock.
  const LEAD = [76, 79, 84, 79, 81, 79, 76, 72, 74, 76, 79, 76, 74, 72, 74, 0,
                76, 79, 84, 86, 84, 81, 79, 76, 77, 76, 74, 72, 74, 76, 72, 0];
  const BASS = [48, 48, 55, 55, 53, 53, 55, 55];
  const STEP = 60 / 150 / 2; // eighth notes at 150 bpm
  let ctx, timer, next, step;
  const midi = (n) => 440 * 2 ** ((n - 69) / 12);
  const note = (type, n, t, len, vol) => {
    if (!n) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = midi(n);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + len);
  };
  const play = () => {
    while (next < ctx.currentTime + 0.2) {
      note("square", LEAD[step % LEAD.length], next, STEP * 0.9, 0.06);
      if (step % 4 === 0) note("triangle", BASS[(step / 4) % BASS.length], next, STEP * 3.8, 0.15);
      next += STEP; step++;
    }
  };
  // Your own track: right-click the button to pick an audio file. It is kept in Tampermonkey's
  // storage (shared by every console region), never in this repository and never uploaded.
  // Decoded with Web Audio, so the console's CSP media-src has no blob: URL to block.
  const TRACK_KEY = "nyan-track";
  const NAME_KEY = "nyan-track-name";
  const MAX_TRACK_BYTES = 20 * 1024 * 1024;
  const hasStore = typeof GM_getValue === "function";
  let playing = false, track = null, trackName = "", source = null;

  const audio = () => {
    ctx = ctx || new AudioContext();
    ctx.resume();
    return ctx;
  };
  const toBase64 = (buf) => {
    const bytes = new Uint8Array(buf);
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const fromBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;

  async function loadTrack() {
    if (track || !hasStore) return track;
    const b64 = GM_getValue(TRACK_KEY, "");
    if (!b64) return null;
    try {
      track = await audio().decodeAudioData(fromBase64(b64));
      trackName = GM_getValue(NAME_KEY, "");
    } catch (e) {
      console.warn("[aws-console-nyan] stored track could not be decoded", e);
    }
    return track;
  }

  const label = (btn) => {
    btn.textContent = playing ? "⏸" : "♪";
    btn.title = `Music on/off${trackName ? ` (${trackName})` : ""}\n` +
      "Right-click: play your own audio file\nAlt+click: back to the built-in tune";
  };

  function stopMusic() {
    clearInterval(timer); timer = null;
    if (source) { source.stop(); source = null; }
  }

  async function startMusic() {
    const ac = audio();
    const buf = await loadTrack();
    if (!playing) return; // switched off while the track was decoding
    stopMusic();
    if (buf) {
      source = ac.createBufferSource();
      source.buffer = buf; source.loop = true;
      source.connect(ac.destination);
      source.start();
    } else {
      next = ac.currentTime + 0.05; step = 0;
      timer = setInterval(play, 50);
    }
  }

  function toggleMusic(btn) {
    playing = !playing;
    if (playing) startMusic().then(() => label(btn)); else stopMusic(); // the stored name loads with the track
    label(btn);
  }

  async function useTrack(btn, file) {
    if (file.size > MAX_TRACK_BYTES) {
      console.warn("[aws-console-nyan] audio file is over 20 MB, not stored");
      return;
    }
    const data = await file.arrayBuffer();
    const b64 = toBase64(data); // decodeAudioData detaches the buffer, so encode first
    try {
      track = await audio().decodeAudioData(data);
    } catch (e) {
      console.warn("[aws-console-nyan] not a playable audio file", e);
      return;
    }
    trackName = file.name;
    if (hasStore) { GM_setValue(TRACK_KEY, b64); GM_setValue(NAME_KEY, trackName); }
    if (playing) startMusic();
    label(btn);
  }

  function forgetTrack(btn) {
    track = null; trackName = "";
    if (hasStore) { GM_deleteValue(TRACK_KEY); GM_deleteValue(NAME_KEY); }
    if (playing) startMusic();
    label(btn);
  }

  function pickTrack(btn) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "audio/*";
    input.addEventListener("change", () => { if (input.files[0]) useTrack(btn, input.files[0]); });
    input.click();
  }

  function addCat() {
    const cat = document.createElement("div");
    cat.id = "nyan-cat";
    const trail = document.createElement("div");
    trail.className = "trail";
    const sprite = makeSprite();
    cat.append(trail, sprite);

    let btn = document.getElementById("nyan-music");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "nyan-music";
      label(btn);
      btn.addEventListener("click", (e) => (e.altKey ? forgetTrack(btn) : toggleMusic(btn)));
      btn.addEventListener("contextmenu", (e) => { e.preventDefault(); pickTrack(btn); });
    }

    document.body.append(cat, btn);
    if (reduceMotion) return;
    // Web Animations, not CSS animation, so no page rule can switch them off.
    cat.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(calc(100vw + 280px))" }],
      { duration: 12000, iterations: Infinity },
    );
    sprite.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(-2px)" }],
      { duration: 400, iterations: Infinity, easing: "steps(2, jump-none)" },
    );
  }

  if (isTop && !reduceMotion) {
    document.documentElement.animate(
      [{ backgroundPosition: "0 0" }, { backgroundPosition: "-300px 0" }],
      { duration: 20000, iterations: Infinity },
    );
  }

  // Console navigation swaps frames and stylesheets without a reliable event, so poll;
  // each pass is a few lookups and one computed-style read per document.
  tick();
  document.addEventListener("DOMContentLoaded", tick);
  window.addEventListener("load", tick);
  setInterval(() => { if (document.visibilityState === "visible") tick(); }, 1000);
})();

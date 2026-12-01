// ==UserScript==
// @name         AWS Console: nyan theme
// @namespace    https://github.com/mertemr/aws-console-classic
// @version      1.1.0
// @description  Rainbow space-cat theme for the AWS Console: starfield background, rainbow header and buttons, a cat flying across the bottom.
// @license      MIT
// @match        https://console.aws.amazon.com/*
// @match        https://*.console.aws.amazon.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

// Works alone or on top of aws-console-classic.user.js. Targets stable element/ARIA hooks,
// not hashed Cloudscape variables, so it survives console rebuilds.

(() => {
  "use strict";

  const RAINBOW = "linear-gradient(90deg,#ff0000,#ff9900,#ffff00,#33ff00,#0099ff,#6633ff)";

  const css = `
    html, body {
      background-color: #0f3a6b !important;
      background-image:
        radial-gradient(2px 2px at 20px 30px, #fff, transparent),
        radial-gradient(2px 2px at 140px 80px, #fff, transparent),
        radial-gradient(1px 1px at 90px 160px, #fff, transparent),
        radial-gradient(2px 2px at 220px 120px, #ffe, transparent),
        radial-gradient(1px 1px at 260px 20px, #fff, transparent) !important;
      background-size: 300px 200px !important;
      animation: nyan-stars 20s linear infinite;
    }
    @keyframes nyan-stars { to { background-position: -300px 0; } }

    /* Header and top nav get the rainbow. */
    #awsc-navigation-container, header[class*="top-navigation"], #h > div {
      background: ${RAINBOW} !important;
    }
    #awsc-navigation-container *, header[class*="top-navigation"] * {
      color: #1b1b3a !important;
      text-shadow: 0 1px 0 rgba(255,255,255,.5);
    }

    /* Primary buttons. */
    button[class*="variant-primary"], a[class*="variant-primary"] {
      background: ${RAINBOW} !important;
      background-size: 200% 100% !important;
      border-color: #ff99cc !important;
      color: #1b1b3a !important;
      animation: nyan-slide 3s linear infinite;
    }
    @keyframes nyan-slide { to { background-position: 200% 0; } }

    /* Panels float like pastry over space. */
    [class*="container"][class*="root"], [class*="awsui_root"][class*="container"] {
      border-radius: 12px !important;
      box-shadow: 0 0 0 3px #ff99cc, 0 6px 18px rgba(0,0,0,.4) !important;
    }

    a:hover { color: #ff66cc !important; }

    #nyan-cat {
      position: fixed; bottom: 8px; left: -260px; z-index: 2147483647;
      pointer-events: none; display: flex; align-items: center;
      animation: nyan-fly 12s linear infinite;
    }
    #nyan-cat .trail { width: 200px; height: 24px; background: linear-gradient(#f00 0 16%,#f90 0 33%,#ff0 0 50%,#3f0 0 66%,#09f 0 83%,#63f 0); opacity: .9; }
    #nyan-cat svg { width: 68px; height: 42px; shape-rendering: crispEdges; animation: nyan-bob .4s steps(2) infinite; }
    @keyframes nyan-bob { 50% { transform: translateY(-2px); } }
    #nyan-music {
      position: fixed; right: 12px; bottom: 60px; z-index: 2147483647;
      width: 36px; height: 36px; border-radius: 50%; border: 2px solid #ff99cc;
      background: #0f3a6b; color: #fff; font-size: 16px; cursor: pointer;
    }
    @keyframes nyan-fly { to { left: 100vw; } }

    @media (prefers-reduced-motion: reduce) {
      html, body, button, a, #nyan-cat { animation: none !important; }
      #nyan-cat { display: none; }
    }
  `;

  const style = document.createElement("style");
  style.id = "nyan-theme";
  style.textContent = css;
  (document.head || document.documentElement).appendChild(style);

  // ponytail: cat only in the top frame, iframes just get the colors.
  if (window.top !== window) return;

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
  const tick = () => {
    while (next < ctx.currentTime + 0.2) {
      note("square", LEAD[step % LEAD.length], next, STEP * 0.9, 0.06);
      if (step % 4 === 0) note("triangle", BASS[(step / 4) % BASS.length], next, STEP * 3.8, 0.15);
      next += STEP; step++;
    }
  };
  const toggleMusic = (btn) => {
    if (timer) { clearInterval(timer); timer = null; btn.textContent = "♪"; return; }
    ctx = ctx || new AudioContext();
    ctx.resume();
    next = ctx.currentTime + 0.05; step = 0;
    timer = setInterval(tick, 50);
    btn.textContent = "⏸";
  };

  const addCat = () => {
    if (document.getElementById("nyan-cat")) return;
    const cat = document.createElement("div");
    cat.id = "nyan-cat";
    const trail = document.createElement("div");
    trail.className = "trail";
    cat.append(trail, makeSprite());

    const btn = document.createElement("button");
    btn.id = "nyan-music";
    btn.title = "Nyan music on/off";
    btn.textContent = "♪";
    btn.addEventListener("click", () => toggleMusic(btn));

    document.body.append(cat, btn);
  };
  if (document.body) addCat();
  else document.addEventListener("DOMContentLoaded", addCat);
})();

// ==UserScript==
// @name         AWS Console: nyan theme
// @namespace    https://github.com/mertemr/aws-console-classic
// @version      1.0.0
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
    #nyan-cat .cat { font-size: 32px; line-height: 1; transform: scaleX(-1); }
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
  const addCat = () => {
    if (document.getElementById("nyan-cat")) return;
    const cat = document.createElement("div");
    cat.id = "nyan-cat";
    cat.innerHTML = '<div class="trail"></div><div class="cat">🐱</div>';
    document.body.appendChild(cat);
  };
  if (document.body) addCat();
  else document.addEventListener("DOMContentLoaded", addCat);
})();

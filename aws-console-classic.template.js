// ==UserScript==
// @name         AWS Console: classic look
// @namespace    https://github.com/mertemr/aws-console-classic
// @version      1.3.0
// @description  Brings back the classic AWS Console look: the pre-"one theme" colors, orange buttons and Amazon Ember font. Light and dark mode.
// @author       mertemr
// @license      MIT
// @homepageURL  https://github.com/mertemr/aws-console-classic
// @supportURL   https://github.com/mertemr/aws-console-classic/issues
// @updateURL    https://raw.githubusercontent.com/mertemr/aws-console-classic/main/aws-console-classic.user.js
// @downloadURL  https://raw.githubusercontent.com/mertemr/aws-console-classic/main/aws-console-classic.user.js
// @match        https://console.aws.amazon.com/*
// @match        https://*.console.aws.amazon.com/*
// @run-at       document-start
// @grant        GM_addElement
// @grant        GM_xmlhttpRequest
// @connect      awsstatic.com
// ==/UserScript==

// Generated from aws-console-classic.template.js by build-classic-userscript.mjs.
// Cloudscape CSS variables carry a per-build hash (--color-text-link-default-8xosh3), so the
// names are discovered at runtime from the page's stylesheets and overridden with the old values.
// Service content (e.g. EC2) renders in a same-origin iframe Tampermonkey does not inject into,
// so every same-origin iframe document is handled from the top frame.

(() => {
  "use strict";

  const TOKENS = /*__TOKENS__*/null;

  const FONTS = {
    "font-family-base": '"Amazon Ember", "Helvetica Neue", Roboto, Arial, sans-serif',
    "font-family-monospace": 'Monaco, Menlo, Consolas, "Courier Prime", Courier, "Courier New", monospace',
  };

  // Token context name -> CSS selector suffix after ".awsui-context-".
  const CONTEXT_CLASS = { header: "content-header", "alert-header": "content-header .awsui-context-alert" };
  const EXTRA_CONTEXTS = ["top-navigation", "content-header", "app-layout-toolbar"];

  const ROOT = "body.awsui-one-theme";
  const MODES = {
    light: ":not(.awsui-dark-mode):not(.awsui-polaris-dark-mode)",
    dark: ":is(.awsui-dark-mode, .awsui-polaris-dark-mode)",
  };
  const NAME_RE = /--([a-z][a-z0-9-]*?)-([a-z0-9]{6})(?=\s*:)/g;

  const KNOWN = TOKENS && new Set([
    ...Object.keys(TOKENS.root.light),
    ...Object.keys(TOKENS.root.dark),
    ...Object.keys(FONTS),
  ]);

  const contexts = new Map();
  for (const c of EXTRA_CONTEXTS) contexts.set(c, { light: {}, dark: {} });
  for (const [name, v] of Object.entries((TOKENS && TOKENS.contexts) || {})) {
    // The class goes into a selector; the build validates it too, this is defence in depth.
    const cls = CONTEXT_CLASS[name] || name;
    if (/^[a-z][a-z0-9 .-]{0,127}$/.test(cls)) contexts.set(cls, v);
  }

  // Console stylesheets come from *.cdn.console.awsstatic.com, which serves CORS headers, so
  // plain fetch works. GM_xmlhttpRequest is only a fallback and @connect limits it to that CDN.
  function fetchText(url) {
    return fetch(url, { credentials: "omit" })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .catch(() => new Promise((resolve, reject) => GM_xmlhttpRequest({
        method: "GET",
        url,
        anonymous: true, // no cookies, same as credentials: "omit" above
        onload: (r) => (r.status < 400 ? resolve(r.responseText) : reject(new Error(String(r.status)))),
        onerror: reject,
      })));
  }

  // Returns a rescan function for the document.
  function attach(doc) {
    // Diagnostics: document.documentElement.dataset.awsClassic (pick the frame in DevTools).
    const state = { stage: "", found: 0, sheets: 0, fetchFail: 0, css: 0 };
    const mark = (stage) => {
      const changed = stage && stage !== state.stage;
      if (stage) state.stage = stage;
      const txt = `${state.stage} found=${state.found} sheets=${state.sheets} fetchFail=${state.fetchFail} css=${state.css}`;
      try { doc.documentElement.setAttribute("data-aws-classic", txt); } catch (_) {}
      // Console only on stage changes; the attribute always has the latest counters.
      if (changed) console.info("[aws-console-classic]", doc === document ? "top" : "iframe", txt);
    };
    mark("start");
    if (!TOKENS) { mark("no-tokens: install the generated .user.js, not the template"); return () => {}; }

    const found = new Map();
    const scanned = new Map(); // sheet key -> rule count read, -1 when fetched

    // GM_addElement bypasses page CSP but only targets our own frame reliably.
    let style = null;
    function ensureStyle() {
      if (style && style.isConnected) return style;
      const parent = doc.head || doc.documentElement;
      style = doc === document && typeof GM_addElement === "function"
        ? GM_addElement(parent, "style", { id: "aws-console-classic", textContent: "" })
        : parent.appendChild(Object.assign(doc.createElement("style"), { id: "aws-console-classic" }));
      return style;
    }
    ensureStyle();
    mark(style && style.isConnected ? "style-ok" : "style-missing");

    let buildTimer = 0;
    let scanTimer = 0;
    const scheduleBuild = () => { clearTimeout(buildTimer); buildTimer = setTimeout(build, 30); };
    const scheduleScan = () => { clearTimeout(scanTimer); scanTimer = setTimeout(scanAll, 100); };

    function decls(values) {
      const out = [];
      for (const [full, base] of found) {
        const v = values[base];
        if (v !== undefined) out.push(full + ":" + v + " !important");
      }
      return out.join(";");
    }

    let lastCss = "";
    function build() {
      try {
        if (found.size === state.found && lastCss && style && style.isConnected) return;
        let css = "";
        for (const [mode, modeSel] of Object.entries(MODES)) {
          const base = { ...TOKENS.root[mode], ...FONTS };
          css += ROOT + modeSel + "{" + decls(base) + "}\n";
          for (const [cls, v] of contexts) {
            const merged = { ...base, ...(v[mode] || {}) };
            css += ROOT + modeSel + " .awsui-context-" + cls + "{" + decls(merged) + "}\n";
          }
        }
        // Same text means no style recalculation; only write when something changed.
        const el = ensureStyle();
        if (el.textContent !== css) el.textContent = css;
        lastCss = css;
        state.found = found.size;
        state.css = style.sheet ? style.sheet.cssRules.length : -1;
        mark(style.isConnected ? "applied" : "style-detached");
      } catch (e) {
        mark("error: " + (e && e.message));
      }
    }

    function scanText(text) {
      let added = false;
      for (const m of text.matchAll(NAME_RE)) {
        if (!KNOWN.has(m[1])) continue;
        const full = "--" + m[1] + "-" + m[2];
        if (!found.has(full)) {
          found.set(full, m[1]);
          added = true;
        }
      }
      if (added) scheduleBuild();
    }

    function scanSheet(sheet) {
      if (sheet.ownerNode === style) return;
      const key = sheet.href || sheet.ownerNode || sheet;
      const seen = scanned.get(key);
      if (seen === -1) return;

      let rules = null;
      try {
        rules = sheet.cssRules;
      } catch (_) {
        // cross-origin or not loaded yet
      }

      if (rules) {
        if (seen === rules.length) return;
        scanned.set(key, rules.length);
        scanText(Array.from(rules, (r) => r.cssText).join("\n"));
      } else if (sheet.href && seen === undefined) {
        scanned.set(key, -1);
        fetchText(sheet.href).then(scanText, () => { scanned.delete(key); state.fetchFail++; mark(); });
      }
    }

    function scanAll() {
      try {
        // document.open() wipes our style; known hashes will not trigger a rebuild on their own.
        if (found.size && !(style && style.isConnected)) scheduleBuild();
        state.sheets = doc.styleSheets.length;
        for (const s of doc.styleSheets) scanSheet(s);
        for (const s of doc.adoptedStyleSheets || []) scanSheet(s);
      } catch (e) {
        mark("error: " + (e && e.message));
      }
    }

    new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const n of m.addedNodes) {
          if (n.nodeName === "LINK" && /stylesheet/i.test(n.rel)) {
            n.addEventListener("load", scheduleScan, { once: true });
          } else if (n.nodeName === "STYLE" && n !== style) {
            scheduleScan();
          } else if (n.nodeName === "IFRAME") {
            watchFrame(n);
          } else if (n.firstElementChild) {
            // Frames often arrive inside a wrapper element, which is the only added node.
            for (const f of n.getElementsByTagName("iframe")) watchFrame(f);
          }
        }
      }
    }).observe(doc, { childList: true, subtree: true });

    doc.addEventListener("DOMContentLoaded", scheduleScan);
    if (doc.defaultView) doc.defaultView.addEventListener("load", scheduleScan);
    scheduleScan();
    return scanAll;
  }

  const docs = new Map(); // document -> rescan
  const watchedFrames = new WeakSet();

  function watchFrame(frame) {
    if (!watchedFrames.has(frame)) {
      watchedFrames.add(frame);
      frame.addEventListener("load", attachFrames);
    }
    setTimeout(attachFrames, 0);
  }

  function attachFrames() {
    for (const doc of Array.from(docs.keys())) {
      if (!doc.defaultView) { docs.delete(doc); continue; }
      for (const f of doc.querySelectorAll("iframe")) {
        let d = null;
        try { d = f.contentDocument; } catch (_) {}
        if (d && d.documentElement && !docs.has(d)) docs.set(d, attach(d));
      }
    }
  }

  docs.set(document, attach(document));
  document.addEventListener("DOMContentLoaded", attachFrames);

  // CSSOM inserts and SPA navigation produce no DOM mutation; unchanged sheets cost one length read.
  setInterval(() => {
    if (document.visibilityState !== "visible") return;
    attachFrames();
    for (const scan of docs.values()) scan();
  }, 3000);
})();

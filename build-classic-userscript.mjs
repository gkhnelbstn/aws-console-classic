#!/usr/bin/env node
// Builds aws-console-classic.user.js from the template and the Cloudscape visual refresh tokens.
//   npm ci
//   npm run build     -> writes aws-console-classic.user.js
//   npm run check     -> exits 1 if aws-console-classic.user.js is stale
// Without flags the script prints to stdout. TOKENS_DIR overrides the package directory,
// TOKENS_FILE points at a token JSON directly.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE = path.join(HERE, "aws-console-classic.template.js");
const OUTPUT = path.join(HERE, "aws-console-classic.user.js");
const VERSION = JSON.parse(fs.readFileSync(path.join(HERE, "package.json"), "utf8")).version;
const MODE = process.argv.includes("--check") ? "check" : process.argv.includes("--write") ? "write" : "stdout";
const PKG_DIR = process.env.TOKENS_DIR ||
  path.join(process.cwd(), "node_modules", "@cloudscape-design", "design-tokens");

// space/size stay out on purpose: the new component layout is tuned to them.
const INCLUDE = /^(color|shadow|border)-/;

// The console used orange primary buttons rather than the Cloudscape default blue.
const CONSOLE_OVERRIDES = {
  "color-background-button-primary-default": "#ff9900",
  "color-background-button-primary-hover": "#fa6f00",
  "color-background-button-primary-active": "#ff9900",
  "color-border-button-primary-default": "#ff9900",
  "color-border-button-primary-hover": "#fa6f00",
  "color-border-button-primary-active": "#ff9900",
  "color-text-button-primary-default": "#000716",
  "color-text-button-primary-hover": "#000716",
  "color-text-button-primary-active": "#000716",
};

const MODES = ["light", "dark"];

function die(msg) {
  console.error(msg);
  process.exit(1);
}

function findTokenFile() {
  if (process.env.TOKENS_FILE) return process.env.TOKENS_FILE;
  if (!fs.existsSync(PKG_DIR)) die(`Package not found: ${PKG_DIR}\nRun: npm ci`);
  const files = fs.readdirSync(PKG_DIR).filter((f) => f.endsWith(".json") && f !== "package.json");
  const pick = files.find((f) => f === "index-visual-refresh.json") ||
    files.find((f) => f.includes("visual-refresh"));
  if (!pick) die(`No visual-refresh JSON found. Available: ${files.join(", ") || "(none)"}`);
  return path.join(PKG_DIR, pick);
}

// colorGrey600 -> color-grey-600
const kebab = (k) => (k.includes("-")
  ? k.toLowerCase()
  : k.replace(/([a-z])([A-Z0-9])/g, "$1-$2").replace(/([0-9])([A-Za-z])/g, "$1-$2").toLowerCase());

function unwrap(v) {
  while (v && typeof v === "object" && ("$value" in v || "value" in v)) v = v.$value ?? v.value;
  return v;
}

function normalize(tokens) {
  const out = {};
  for (const [k, raw] of Object.entries(tokens || {})) {
    const v = unwrap(raw);
    let light;
    let dark;
    if (v && typeof v === "object") {
      light = v.light ?? v.dark;
      dark = v.dark ?? v.light;
    } else if (v !== undefined && v !== null) {
      light = dark = v;
    }
    if (light === undefined || typeof light === "object") continue;
    out[kebab(k)] = { light: String(light), dark: String(dark) };
  }
  return out;
}

function makeResolver(rootTokens) {
  const REF = /^\{(.+)\}$/;
  return function resolve(value, mode, local = {}, depth = 0) {
    const m = REF.exec(value ?? "");
    if (!m || depth > 10) return value;
    const name = kebab(m[1].split(".").pop());
    const t = local[name] || rootTokens[name];
    return t ? resolve(t[mode], mode, local, depth + 1) : undefined;
  };
}

function modeMaps(tokens, resolve) {
  const res = { light: {}, dark: {} };
  for (const [name, t] of Object.entries(tokens)) {
    if (!INCLUDE.test(name)) continue;
    for (const mode of MODES) {
      const v = resolve(t[mode], mode, tokens);
      if (v !== undefined) res[mode][name] = v;
    }
  }
  return res;
}

const file = findTokenFile();
const json = JSON.parse(fs.readFileSync(file, "utf8"));
const rootTokens = normalize(json.tokens ?? json);
const resolve = makeResolver(rootTokens);

const root = modeMaps(rootTokens, resolve);

// Contexts ship the full token set; keep only what differs from root, compared before the
// overrides are applied, or the header would turn primary buttons blue again.
const contexts = {};
for (const [name, ctx] of Object.entries(json.contexts ?? {})) {
  const maps = modeMaps(normalize(ctx?.tokens ?? ctx), resolve);
  for (const mode of MODES) {
    for (const [k, v] of Object.entries(maps[mode])) if (root[mode][k] === v) delete maps[mode][k];
  }
  contexts[name] = maps;
}

for (const mode of MODES) Object.assign(root[mode], CONSOLE_OVERRIDES);

// The values end up as CSS on the AWS Console, and the weekly sync publishes without review.
// Only plain color/shadow/border/gradient syntax may pass; anything else fails the build.
const SAFE_VALUE = /^[A-Za-z0-9#%.,()\s-]+$/;
const UNSAFE_FN = /\b(url|image|image-set|cross-fade|element|expression|env|attr)\s*\(/i;
// Context names become part of a CSS selector, token names part of a property name.
const SAFE_NAME = /^[a-z][a-z0-9-]{0,63}$/;
function validate(label, maps) {
  if (!SAFE_NAME.test(label)) die(`Rejected context name: ${JSON.stringify(label)}`);
  for (const mode of MODES) {
    for (const [k, v] of Object.entries(maps[mode] || {})) {
      if (!SAFE_NAME.test(k)) die(`Rejected token name ${label}/${mode}: ${JSON.stringify(k)}`);
      if (typeof v !== "string" || v.length > 300 || !SAFE_VALUE.test(v) || UNSAFE_FN.test(v)) {
        die(`Rejected token value ${label}/${mode}/${k}: ${JSON.stringify(v)}`);
      }
    }
  }
}
validate("root", root);
for (const [name, maps] of Object.entries(contexts)) validate(name, maps);

const count = Object.keys(root.dark).length;
if (count < 50) die(`Only ${count} tokens read from ${file}; unexpected JSON shape.`);

const template = fs.readFileSync(TEMPLATE, "utf8");
if (!template.includes("/*__TOKENS__*/null")) die("Template is missing the /*__TOKENS__*/null marker.");
if (!/^\/\/ @version\s+\S+$/m.test(template)) die("Template is missing the @version header line.");
if (!VERSION) die("package.json has no version.");

const tokensPkg = path.join(path.dirname(file), "package.json");
const tokensVersion = fs.existsSync(tokensPkg) ? JSON.parse(fs.readFileSync(tokensPkg, "utf8")).version : "unknown";

console.error(`source: ${path.basename(file)} (@cloudscape-design/design-tokens ${tokensVersion})`);
console.error(`tokens: ${count}, contexts: ${Object.keys(contexts).join(", ") || "(none)"}`);

const output = template
  .replace(/^(\/\/ @version\s+)\S+$/m, `$1${VERSION}`)
  .replace("/*__TOKENS__*/null", JSON.stringify({ root, contexts }));

if (MODE === "stdout") {
  process.stdout.write(output);
} else if (MODE === "write") {
  fs.writeFileSync(OUTPUT, output);
  console.error(`wrote ${path.basename(OUTPUT)} v${VERSION}`);
} else {
  const current = fs.existsSync(OUTPUT) ? fs.readFileSync(OUTPUT, "utf8") : "";
  if (current !== output) die(`${path.basename(OUTPUT)} is out of date. Run: npm run build`);
  console.error(`${path.basename(OUTPUT)} is up to date.`);
}

<div align="center">

# AWS Console Classic

**Don't like the new AWS Console design? Get the old one back.**

A small userscript that brings back the classic AWS Management Console look: the old colors, the orange buttons and the Amazon Ember font. Works in light and dark mode, on every service.

[![Install](https://img.shields.io/badge/Install-userscript-ff9900?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/mertemr/aws-console-classic/main/aws-console-classic.user.js)

[![Latest release](https://img.shields.io/github/v/release/mertemr/aws-console-classic?color=232f3e)](https://github.com/mertemr/aws-console-classic/releases/latest)
[![CI](https://github.com/mertemr/aws-console-classic/actions/workflows/ci.yml/badge.svg)](https://github.com/mertemr/aws-console-classic/actions/workflows/ci.yml)
[![Token sync](https://github.com/mertemr/aws-console-classic/actions/workflows/sync-tokens.yml/badge.svg)](https://github.com/mertemr/aws-console-classic/actions/workflows/sync-tokens.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

</div>

| New "one theme" console | With AWS Console Classic |
| --- | --- |
| ![AWS Console with the new one-theme design](docs/before.png) | ![AWS Console restored to the classic look](docs/after.png) |

## Why

The AWS Console "one theme" redesign changed the colors, low-contrast grays, primary buttons and typography across every service. If you spend all day in the console and the old look was what your eyes and muscle memory were used to, this puts it back. Only visuals change: layout, spacing and behavior stay exactly as AWS ships them.

## What it restores

- **Classic colors**: the Cloudscape visual refresh palette the console used before the redesign, for text, backgrounds, borders, links, status indicators and shadows
- **Orange primary buttons**, the way the console had them (`#ff9900`)
- **Amazon Ember font** instead of the new default stack
- **Light and dark mode**, including the top navigation, page headers, flashbars and alerts
- **Every service**, including services like EC2 that render inside an iframe

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) for your browser.
   In Chrome and other Chromium browsers, open the extension details and turn on **Allow User Scripts** (or Developer Mode on older versions).
2. Click **[Install the userscript](https://raw.githubusercontent.com/mertemr/aws-console-classic/main/aws-console-classic.user.js)**, then **Install** in the Tampermonkey tab.
3. Reload the AWS Console.

Prefer a file? Download the `.user.js` or the zip from the [latest release](https://github.com/mertemr/aws-console-classic/releases/latest) and drop it onto the Tampermonkey dashboard.

### Updates

Installed copies update automatically: the script declares `@updateURL`, and Tampermonkey checks it on its normal schedule (or run **Utilities → Check for userscript updates**).

A [scheduled GitHub Action](.github/workflows/sync-tokens.yml) checks the upstream Cloudscape design tokens every week. When they change, it rebuilds the script, bumps the version and publishes a release, with no manual step in between.

## Just for fun

<details>
<summary><b>Nyan theme</b>: a starfield, rainbows and a flying pixel cat</summary>

<br>

![AWS Console with the nyan theme](docs/nyan.png)

A separate, just-for-fun userscript: starfield background, a rainbow stripe under the top bar, rainbow primary buttons, and a pixel cat with a rainbow trail flying along the bottom. The ♪ button in the bottom-right corner toggles an 8-bit music loop. The cat sprite and the music are original, made for this script, with no image or audio files.

Want a different soundtrack? Right-click the ♪ button and pick any audio file you have. It is kept in Tampermonkey's storage in your browser, plays in every console region and is never uploaded. Alt+click the button to go back to the built-in tune.

Click **[Install the nyan theme](https://raw.githubusercontent.com/mertemr/aws-console-classic/main/aws-console-nyan.user.js)**. It works alone or together with the classic script. It switches the console to dark mode so text stays readable over the stars. Animations turn off when your system has "reduce motion" on.

</details>

## How it works

Cloudscape, the design system behind the AWS Console, exposes its design tokens as CSS custom properties with a per-build hash in the name, such as `--color-text-link-default-8xosh3`. The script:

1. Reads the console's own stylesheets at runtime to find the current hashed variable names.
2. Matches them against the classic token values from [`@cloudscape-design/design-tokens`](https://www.npmjs.com/package/@cloudscape-design/design-tokens), baked into the script at build time.
3. Injects one `<style>` element that overrides those variables. It does this for light mode, dark mode and the header and navigation contexts, in the top page and in same-origin iframes.

Only `color-*`, `shadow-*` and `border-*` tokens are overridden. Spacing and sizes are left alone on purpose, because the new component layout is tuned to them.

### Privacy

The script runs only on `console.aws.amazon.com` pages. It doesn't read page content or collect data. Its only network requests re-download the console's own stylesheets from the AWS CDN (`*.cdn.console.awsstatic.com`), without cookies, to read the variable names. The privileged `GM_xmlhttpRequest` fallback is limited to `awsstatic.com` through `@connect`. The whole script is a single readable file: [`aws-console-classic.template.js`](aws-console-classic.template.js).

## FAQ

**Does this change how the console works?**
No. It only overrides CSS color, shadow, border and font variables. Nothing is clicked, sent or modified.

**AWS shipped a new console build and some colors look off.**
The variable names are found at runtime, so new builds are picked up automatically. If something is still wrong, [open an issue](https://github.com/mertemr/aws-console-classic/issues) with a screenshot and the service name.

**Does it work with Violentmonkey or Greasemonkey?**
It is developed and tested with Tampermonkey. Other managers that support `GM_addElement` and `GM_xmlhttpRequest` should work, but they aren't tested.

**Can I turn it off quickly?**
Toggle the script in the Tampermonkey menu and reload.

## Troubleshooting

In DevTools, select the frame that holds the page content (for example, the EC2 iframe) and run:

```js
document.documentElement.dataset.awsClassic
```

`applied found=… css=…` means the overrides are active. `found=0` means no matching variables were found on that page, so please open an issue and include that output.

## Development

```sh
npm ci
npm run build   # regenerate aws-console-classic.user.js from the template and tokens
npm run check   # fail if the generated script is out of date (CI runs this)
```

- Edit [`aws-console-classic.template.js`](aws-console-classic.template.js), not the generated `.user.js`.
- The version comes from `package.json` and is written into the `@version` header at build time.
- To release manually, bump `version` in `package.json`, run `npm run build`, commit, then push a `vX.Y.Z` tag. The [release workflow](.github/workflows/release.yml) publishes the assets.

Issues and pull requests are welcome.

## License

[MIT](LICENSE). Token values come from [`@cloudscape-design/design-tokens`](https://www.npmjs.com/package/@cloudscape-design/design-tokens) (Apache-2.0). Not affiliated with or endorsed by Amazon Web Services. AWS and Amazon Ember are trademarks of Amazon.com, Inc. or its affiliates.

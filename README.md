# AWS Console: classic look

Tampermonkey userscript that brings back the Cloudscape visual refresh colors and the Amazon Ember font in the AWS Console after the "one theme" redesign. Light and dark mode are both covered.

| Before | After |
| --- | --- |
| ![Before](docs/before.jpg) | ![After](docs/after.jpg) |

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/). In Chrome, enable **Allow User Scripts** in the extension details.
2. Open [`aws-console-classic.user.js`](https://raw.githubusercontent.com/mertemr/aws-console-classic/main/aws-console-classic.user.js) and click **Install**, or download the zip from [Releases](https://github.com/mertemr/aws-console-classic/releases) and drag the file onto the Tampermonkey dashboard.
3. Reload the console.

## Build

```sh
npm ci
node build-classic-userscript.mjs > aws-console-classic.user.js
```

The old token values come from [`@cloudscape-design/design-tokens`](https://www.npmjs.com/package/@cloudscape-design/design-tokens) (Apache-2.0).

## Troubleshooting

In DevTools, select the frame that holds the page content and run:

```js
document.documentElement.dataset.awsClassic
```

`applied found=… css=…` means the overrides are active.

#!/usr/bin/env bash
set -euo pipefail

cd "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"

: "${CAPTURE_URL:?Set CAPTURE_URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"

run_timed() {
  /usr/bin/time -p "$@"
}

RUNTIME_PROFILE="${HOME}/.local/share/omgithub-playwright"

run_timed mkdir -p "$CAPTURE_DIR"

if [[ -f "$RUNTIME_PROFILE/node_modules/playwright/package.json" ]]; then
  export CAPTURE_URL CAPTURE_DIR RUNTIME_PROFILE
  run_timed node <<'NODE'
const fs = require('fs');
const path = require('path');
const { createRequire } = require('node:module');

const url = process.env.CAPTURE_URL;
const output = process.env.CAPTURE_DIR;
const runtime = process.env.RUNTIME_PROFILE;
const requireFromProfile = createRequire(path.join(runtime, 'package.json'));
let browser;

(async () => {
  let chromium;
  try {
    ({ chromium } = requireFromProfile('playwright'));
  } catch (error) {
    console.error(`Browser module unavailable: ${error.message}`);
    process.exit(75);
  }

  let config = {};
  try {
    const configPath = path.join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
    config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (error) {
    console.error(`Browser infrastructure config unavailable: ${error.message}`);
    process.exit(75);
  }

  if (process.platform === 'linux') {
    try {
      process.env.DISPLAY ||= ':' + fs.readFileSync(path.join(runtime, 'display'), 'utf8').trim();
    } catch (error) {
      console.error(`Browser display unavailable: ${error.message}`);
      process.exit(75);
    }
  }

  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 });
  } catch (error) {
    console.error(`Browser launch failed: ${error.message}`);
    process.exit(75);
  }

  try {
    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: name === 'mobile', hasTouch: name === 'mobile' });
      const page = await context.newPage();
      page.setDefaultTimeout(30000);

      let response;
      try {
        response = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
      } catch (error) {
        if (/Timeout|net::|Navigation/i.test(error.message)) {
          throw Object.assign(error, { captureExit: 75 });
        }
        throw error;
      }
      if (!response || !response.ok()) {
        const status = response?.status() || 0;
        const error = new Error(`HTTP ${status} loading ${url}`);
        error.captureExit = [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1;
        throw error;
      }

      await page.waitForFunction(() => {
        const c = document.querySelector('#canvas');
        return c && c.width > 0 && c.height > 0;
      }, null, { timeout: 30000 });
      await page.waitForTimeout(1200);

      const rendered = await page.evaluate(() => {
        const canvas = document.querySelector('#canvas');
        if (!canvas) return { ok: false, reason: 'canvas missing' };
        const rect = canvas.getBoundingRect?.() || canvas.getBoundingClientRect();
        const ctx = canvas.getContext('2d');
        if (!ctx || rect.width < 100 || rect.height < 100) return { ok: false, reason: 'canvas not visible' };
        const p = ctx.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data;
        return { ok: p[3] > 0, reason: 'canvas center not rendered', pixel: Array.from(p) };
      });
      if (!rendered.ok) throw new Error(`Rendering defect: ${rendered.reason}`);

      await page.screenshot({ path: path.join(output, `final-${name}.png`), type: 'png', timeout: 30000 });
      await context.close();
      console.log(`Captured ${name}: ${path.join(output, `final-${name}.png`)}`);
    }
  } catch (error) {
    console.error(error.message || error);
    process.exitCode = error.captureExit || 1;
  } finally {
    await browser.close().catch(error => {
      console.error(`Browser close failed: ${error.message}`);
      process.exitCode ||= 75;
    });
  }
})().catch(error => {
  console.error(error.message || error);
  process.exitCode = error.captureExit || 1;
  if (browser) browser.close().catch(() => {});
});
NODE
else
  echo "Capture infrastructure missing: $RUNTIME_PROFILE/package.json" >&2
  exit 75
fi

if [[ -e "${CAPTURE_DIR}/final-desktop.png" && -e "${CAPTURE_DIR}/final-mobile.png" ]]; then
  exit 0
fi
exit 1

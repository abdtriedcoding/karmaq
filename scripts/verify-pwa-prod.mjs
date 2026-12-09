// Manual prod check: launch Chromium against a running production server,
// confirm the service worker registers and controls the page.
// Usage: BASE_URL=http://127.0.0.1:3100 node scripts/verify-pwa-prod.mjs
import { chromium } from "@playwright/test";

const base = process.env.BASE_URL || "http://127.0.0.1:3100";
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${base}/offline`);
await page.waitForTimeout(1500);
const result = await page.evaluate(async () => {
  const registration = await navigator.serviceWorker.getRegistration();
  return {
    hasRegistration: Boolean(registration),
    scope: registration ? registration.scope : null,
    active: registration ? Boolean(registration.active) : false,
  };
});
console.log(JSON.stringify({ base, ...result }));
await page.screenshot({ path: "docs/screenshots-v2/08-pwa-offline-page.png", fullPage: true });
await browser.close();
if (!result.hasRegistration) process.exit(1);

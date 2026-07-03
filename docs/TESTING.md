# Browser and Integration Tests

Search Toolkit currently has a dependency-free syntax check. Browser tests are the next useful layer because most risk lives in Chrome extension wiring and Google Search DOM behavior.

## Recommended tool

Use Playwright with Chromium. It can launch a persistent Chromium profile with the unpacked extension loaded, intercept Google Search requests, and test the popup via the `chrome-extension://` URL.

Install it when you are ready to add automated browser tests:

```sh
npm install --save-dev @playwright/test
npx playwright install chromium
```

Then add scripts like:

```json
{
  "scripts": {
    "test:browser": "playwright test",
    "test": "npm run check && npm run test:browser"
  }
}
```

## Suggested structure

```text
tests/
  fixtures/
    google-search.html
    sample-page.html
  extension.spec.mjs
playwright.config.mjs
```

Keep fixtures local and deterministic. For Google Search behavior, route `https://www.google.com/search*` to a fixture instead of depending on the live Google page.

## Minimal Playwright pattern

```js
import { chromium, expect, test } from "@playwright/test";
import { resolve } from "node:path";

const extensionPath = resolve(process.cwd());

test("popup opens", async () => {
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: false,
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`
    ]
  });

  const serviceWorker = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker");
  const extensionId = serviceWorker.url().split("/")[2];
  const page = await context.newPage();

  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.locator("text=Search Toolkit")).toBeVisible();
  await context.close();
});
```

## High-value tests to add first

1. Popup renders an unsupported-page state for `chrome://` or blank tabs.
2. Popup renders current-site metrics after loading a local fixture page.
3. Saving, clearing, and exporting a profile works.
4. Google result rows render on a routed Google Search fixture.
5. Filter toolbar hides/shows result entries without losing badge alignment.
6. Custom Google background keeps autocomplete hover and arrow-key selection visible.
7. RDAP lookup remains disabled by default and only fires when both the setting and domain-age field are enabled.

## Caveats

- Chrome extensions do not run in normal incognito-like browser contexts; use `launchPersistentContext`.
- MV3 service workers can start lazily. Wait for the service worker before deriving the extension ID.
- Some extension APIs behave differently in headless mode. Use headed Chromium first, then evaluate headless once tests are stable.
- Google class names are private implementation details. Fixtures should model the selectors the extension supports and be updated when production selectors change.

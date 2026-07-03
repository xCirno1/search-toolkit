# Privacy Notes

Search Toolkit is designed to be local-first.

## Data stored locally

The extension stores these values in `chrome.storage.local`:

- Settings.
- Per-origin tracked visit counts gathered while the extension is installed.
- Per-domain profiles: trust status, category, tags, notes, and optional search-click context.
- Optional RDAP domain-age cache.
- Optional Google background image setting. If a local image is selected, it is stored as a data URL.

## Browser data read

The extension uses the Chrome history API to summarize exact URL and domain visits. It does not upload this history.

When the popup is opened, the extension uses `activeTab` and `scripting` to collect page metadata such as title, meta tags, resource counts, cookie names, and local/session storage key counts. It does not read cookie values or local/session storage values.

On Google Search pages, the content script reads result URLs so the background worker can calculate local stats for those URLs.

## Network requests

There are no analytics or telemetry calls.

Optional RDAP lookup is disabled by default. When enabled and the domain-age field is also enabled, the extension requests `https://rdap.org/domain/<domain>` and caches the parsed age data locally.

If a remote URL is used for the Google background image, the browser loads that image URL while rendering the Google Search page.

## Export and deletion

The export button downloads all extension-local data as JSON. Profile clearing removes a domain profile. Clear site stats removes tracked stats for the current origin, but Chrome browser history remains unchanged.

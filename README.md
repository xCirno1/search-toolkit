# Search Toolkit

Search Toolkit is a local-first Manifest V3 Chrome extension that adds a configurable website memory layer to Google Search results and the active tab.

## Features

- Google Search inline rows with configurable fields.
- Exact URL visits, domain visits, tracked visits, first visit, last visit, and visit frequency.
- Known/new domain indicator and most visited page for a domain.
- Per-domain profile data: trust status, category, tags, and private notes.
- Search-click memory for the last Google query that led to a domain.
- Risk/context flags for HTTP, punycode, deep subdomains, long URLs, redirect parameters, sensitive paths, new domains, and domains marked avoid.
- Optional RDAP domain age lookup, disabled by default and controlled in settings.
- Popup site report with history, metadata, storage, cookies, structured data, recent tracked pages, and export to JSON.
- Settings panel to toggle or modify every inline Google feature.
- Optional Google Search background image with image opacity and readability tint controls.

## Install From Source

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select this repository folder.
5. Reload the extension after changing files.
6. Refresh any open Google Search page.

## Development

Search Toolkit has no build step and no runtime package dependencies. Use Node 18 or newer for the repository checks:

```sh
npm run check
```

Create a clean extension ZIP in `dist/`:

```sh
npm run package
```

Project notes:

- `background.js` and `background/` handle storage, history summaries, profiles, risk scoring, and optional RDAP lookup.
- `popup.js` and `popup/` handle the extension popup UI.
- `google-results.js`, `google-results/`, and `google-results.css` handle Google Search result annotations.
- `docs/ARCHITECTURE.md` explains the runtime contexts and data flow.
- `docs/PRIVACY.md` explains what data is read, stored, exported, and optionally requested over the network.
- `docs/TESTING.md` explains how to add Playwright browser/integration tests.

## Permissions

The extension requests `history`, `tabs`, `activeTab`, `scripting`, and `storage` so it can read local browser history, inspect the active page after you open the popup, and keep local settings/profiles. It declares `https://rdap.org/*` as a host permission for optional domain age lookups when enabled.

There are no analytics or telemetry calls. See `docs/PRIVACY.md` for details.

## Contributing

See `CONTRIBUTING.md` for setup, checks, coding guidelines, and manual QA.

## License

No license has been selected yet. Choose a license and add a `LICENSE` file before publishing this repository as open source.

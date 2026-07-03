# Architecture

Search Toolkit is a plain Manifest V3 Chrome extension. It has no build step and no runtime dependencies.

## Runtime contexts

- `background.js` is the service worker. It handles messages, reads Chrome history, stores settings/profiles/stats, tracks completed tab loads, and performs optional RDAP lookups.
- `popup.js` is the popup entrypoint. Files under `popup/` are ES modules for state, DOM bindings, rendering, messaging, handlers, and utilities.
- `google-results.js` is the Google Search content-script coordinator. Files under `google-results/` are loaded in manifest order and share globals.
- `google-results.css` styles injected result rows, the filter toolbar, hover detail panels, custom Google backgrounds, and autocomplete highlight recovery.

## Data flow

1. Google result content scripts find result URLs and ask the background worker for local stats.
2. The background worker combines Chrome history, extension-tracked stats, saved profiles, risk flags, categories, reputation, and optional RDAP age data.
3. Content scripts render compact inline rows and optional hover panels.
4. The popup requests the current-tab summary and optional page metadata, then renders settings/profile/metadata views.

## Storage keys

- `siteLensSettings`
- `siteLensStats`
- `siteLensProfiles`
- `siteLensDomainAgeCache`

## Google Search selectors

Google Search DOM class names are private implementation details and can change. Keep selector changes small, scoped, and manually tested. The autocomplete helper exists because custom transparent backgrounds can override Google's built-in selected-row highlight.

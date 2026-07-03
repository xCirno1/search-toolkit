# Contributing

Thanks for helping with Search Toolkit. The project is intentionally dependency-light: it is a plain Manifest V3 extension with ES modules in the popup and ordered content/background scripts elsewhere.

## Local setup

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Choose Load unpacked and select this repository folder.
4. After code changes, reload the extension and refresh any open Google Search tab.

## Checks

Run the syntax check before sharing changes:

```sh
npm run check
```

The check has no package dependencies. It walks the repository and runs `node --check` against every JavaScript file.

Create a clean extension ZIP with:

```sh
npm run package
```

For browser and integration testing guidance, see `docs/TESTING.md`.

## Coding guidelines

- Keep runtime dependencies at zero unless a feature really needs one.
- Prefer DOM APIs with `textContent` over HTML string injection.
- Keep content-script selectors scoped to Google Search and document any brittle selectors.
- Keep data local-first. Any new network request needs a setting, documentation, and a privacy note.
- Preserve user data migrations when changing storage shapes.
- Avoid broad refactors in the same change as a behavior change.

## Manual QA

Before publishing a change, verify:

- Popup opens on normal websites and unsupported pages.
- Profile save, clear, export, and settings reset still work.
- Google Search result rows render, filter, and show the hover panel.
- Google autocomplete hover and arrow-key selection remain visible with a custom background enabled.
- Optional RDAP lookup stays disabled by default.

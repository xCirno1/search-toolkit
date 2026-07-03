# Release Checklist

Before making the repository public or packaging a release:

- Choose a license and add a `LICENSE` file.
- Review `docs/PRIVACY.md` and update it for any new data collection or network access.
- Run `npm run check`.
- Load the unpacked extension in Chrome and complete the manual QA list in `CONTRIBUTING.md`.
- Verify icon sizes: 16, 32, 48, and 128 px.
- Review `manifest.json` permissions and host permissions.
- Run `npm run package` to create `dist/search-toolkit-<version>.zip`.
- Inspect the release archive and confirm it only contains extension runtime files.

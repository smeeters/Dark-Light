# Black Is Black

🇫🇷 [Version française](README.md)

Penpot plugin: generates the **Light version of a Dark swatch** (library colors or color tokens), edits the Dark / Light token table, and checks completeness and text/background contrast in both modes.

## What it does

- **Generate**: converts a Dark swatch into Light with three OKLCH methods (balanced inversion, strict inversion, scale mirror), a saturation slider and an option to keep vivid accent colors.
- **Table**: Dark and Light tokens side by side; click a cell to type a value, pick a color or enter an alias (`{` opens autocomplete). Missing values can be created in one click.
- **Checks**: completeness (tokens present in one mode only) and WCAG contrast of every text/background pair, in Dark and Light.
- **Sync from Penpot** button to re-read colors and tokens.
- Settings stay local (Penpot `localStorage`), with JSON export/import.
- Works with older Penpot token versions (token editing is attempted and verified by re-reading).
- English or French interface (EN/FR switch, remembered; browser language detected on first use).

## Installation

In Penpot: **Main menu → Plugins → Manage plugins**, then paste:

```
https://smeeters.github.io/Dark-Light/manifest.json
```

> `manifest.json` lives in the repository's **`docs/`** folder, not at the top level: GitHub Pages is set to **main / docs**. That is why the URL above works without `/docs` in it.

## Development

```
npm install
npm test        # tests, build, plugin.js check
npm run build   # output in docs/ (GitHub Pages, main branch, /docs folder)
```

The build runs in two passes: the interface (`index.html`, ES modules) and `src/plugin.js` alone, as a standalone script with no `import`/`export` (Penpot runs it through a restricted `eval`).

Layout: `src/plugin.js` (sandbox), `src/main.js` (interface), `src/engine.js` (shared conversion engine), `src/tokens.js` (aliases, table, checks), `src/i18n.js` (EN/FR), `public/` (manifest, icon, fonts), `hub-assets/` (Penpot Hub icon and screenshots).

---

Version 2.1.0

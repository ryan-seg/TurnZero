# TurnZero

Just-in-time board game rules: pick a game and a player count, then follow setup,
turn phases and edge-case answers at the table. The Game Studio lets you write or
import your own guides.

It is a static site. There is no server or account: custom games, edits and games in
progress are stored in the visitor's browser (localStorage).

## Develop

```sh
npm install
npm run dev      # local site with live reload
npm test         # rules-data and logic tests
npm run build    # production site in dist/
```

## Deploy

Any static host works (Cloudflare Pages, Netlify, Vercel…).
Build command: `npm run build`. Output folder: `dist`. No other settings are needed.

## Add a built-in game

Export a game from the app (or copy a file in `src/games/`) and save it as
`src/games/<id>.json`. It appears in the library on the next build, and `npm test`
checks it.

## Layout

| Path | What it does |
| --- | --- |
| `src/games/*.json` | The built-in rule guides |
| `src/schema.js` | Validation, clean-up, outline parser, placeholders (no DOM) |
| `src/state.js` | App state and localStorage |
| `src/actions.js` | Everything a button can do |
| `src/views/` | One HTML template file per screen |
| `src/router.js` | Links such as `#/play/catan`, and Back/Forward |

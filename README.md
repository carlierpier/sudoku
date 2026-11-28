# Good Grid

A calm, phone-friendly Sudoku game built with Angular 20. Play with touch or a
keyboard, add pencil notes, undo moves, use hints, and start a randomized puzzle.

## Run locally

```bash
npm install
npm start
```

Open [http://localhost:4200](http://localhost:4200).

## Install as an app

The production build includes an Angular service worker and web app manifest.
Build and serve the `dist/sudoku/browser` output over HTTPS (or localhost), then
use your browser's **Install app** or **Add to Home Screen** option. The app
shell and game assets are cached for offline play after the first visit.

```bash
npm run build
```

## Checks

```bash
npm test -- --watch=false
npm run build
```

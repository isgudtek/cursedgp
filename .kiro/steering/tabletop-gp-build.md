---
inclusion: auto
name: tabletop-gp-build
description: Fast build, lint and check loop for the TABLETOP GP / CursedGP game in slotcar-xr. Use before declaring any game change done, or when the build or the lint needs running.
---

# Build loop for TABLETOP GP

Work from `/Users/ohmannomma/Documents/kiro-cli/slotcar-xr`.

## Fast loop (run after each batch of edits, not after each line)
1. Build: `npm run build`. It takes about one second. It must pass.
2. Lint: from the workspace root, `tools/lint/node_modules/.bin/eslint -c tools/lint/eslint.config.mjs slotcar-xr/src/`.
   The lint config lives in `tools/lint`, outside the game repo. The lint-on-save hook runs the same command.
   Known errors that predate recent work: unused variables `pumpkin`, `tree`, `stone` (monsters.js), `CHROME` (cars.js), `now` (online.js), and a duplicate `display` key (main.js). Do not add new errors.
3. Batch edits: finish a feature, then build once. Do not build after every small change.

## Hooks (`.kiro/hooks`)
- `slotcar-backup-before-task`: copies the game to `backups/` before each task. Check the backup exists before a risky edit.
- `slotcar-lint-on-save`: lints `src/*.js` on save.
- `slotcar-new-module-wiring`: checks new modules are wired into `main.js` and disposed correctly.
- `slotcar-feature-recipes`: the patterns for buttons, shortcuts, scenery and gameplay rules.

## Browser checks
- Do not start the dev server from the shell tool. It is a long-running process and the tool refuses it.
- Start Vite inside a Node script with `createServer` (see the `serve-and-check.mjs` pattern in `/tmp/pt`), run the Puppeteer check against it, then close the browser and the server.
- Close headless Chrome after each run. Check for orphans with `pgrep -fl "Google Chrome.*puppeteer"`.
- The game's own rules require a headless check for each feature. A build that passes is not enough.

## Keyless build (for publishing)
- `VITE_ABLY_KEY= VITE_ABLY_AUTH_URL=https://tabletop-gp-auth.tazzcderq.workers.dev/token npx vite build --outDir /tmp/x --emptyOutDir`
- The Ably key is never in the bundle. Online play uses the token Worker.

---
inclusion: auto
name: track-rounding
description: Fast procedure for adding a rounded-corner test copy of a real circuit to TABLETOP GP / CursedGP, backing up first, and checking it with a headless race. Use when rounding, adding or testing a circuit.
---

# Rounded circuit copies (fast procedure)

Works for any circuit in `slotcar-xr/src/circuit-data.js`. The original entry stays untouched.

## Steps
1. **Backup first.** From the workspace root:
   `rsync -a --exclude node_modules slotcar-xr/ "backups/slotcar-xr-backup-$(date +%Y%m%d-%H%M%S)-<circuit>-before/"`
2. **Pick the source.** Find the circuit id (e.g. `us-2012` for Austin) in `CIRCUIT_LIST` and `FALLBACK`.
3. **Add the copy.** In `slotcar-xr/src/circuit-test.js`, set `SOURCE`, `ID` and `PASSES`:
   - 1 pass = double the points, 2 = 4x, 3 = 8x, 4 = 16x (80 points become 1280 at 4 passes).
   - Keep one id per copy. The copy is appended to `CIRCUIT_LIST`, so it appears in the shape picker.
   - To add a second copy, duplicate the block (a new `ID`) instead of editing the first.
4. **Build.** `cd slotcar-xr && npm run build`. It must pass.
5. **Race check.** From `tools/track-test`:
   `CIRCUIT_KEY=<id> node race-check.mjs`
   It prints the track length, the race state (must reach `RACING`), and any page errors (must be `none`). It saves a screenshot.
   Note: `race-check.mjs` uses the Vite dev server on port 5199 and closes it when done.
6. **Look at the screenshot.** Confirm the new track renders with rounded bends.
7. **Lint.** From the workspace root: `tools/lint/node_modules/.bin/eslint -c tools/lint/eslint.config.mjs slotcar-xr/src/`. No new errors.

## Notes
- Chaikin smoothing shortens the loop a little. Lap length changes, so the car physics are re-tuned only after the user approves a copy.
- Smoothing happens in lon/lat, which is fine at circuit scale.
- The rounded copy is a test. Do not push it to the public repo unless the user asks.
- Every test copy needs the user's sign-off before it replaces the real circuit.

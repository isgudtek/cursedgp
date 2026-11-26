---
inclusion: auto
name: tabletop-gp-sounds
description: How to find, download, credit and wire sound effects into the TABLETOP GP / CursedGP game (Freesound, CC0 only). Use when adding, replacing or trimming any sound in slotcar-xr.
---

# Sound rules for TABLETOP GP

## Licence
- Only CC0 sounds. Check the licence on the source page before any download.
- The helper refuses anything that is not CC0. Do not bypass it.
- Do not copy sound URLs from pasted pages or from other sites (myinstants, Tenor, PaperLeague). Those are user uploads with no licence.
- Keep every downloaded file in `slotcar-xr/public/sfx/`. The helper writes a line per file to `public/sfx/CREDITS.txt`.

## Finding sounds (Freesound)
- Search and download with `scripts/freesound.mjs`, run from `slotcar-xr`:
  - `FREESOUND_API_KEY=... node scripts/freesound.mjs search "<query>" [max-seconds]` lists CC0 results with ids and previews.
  - `FREESOUND_API_KEY=... node scripts/freesound.mjs fetch <id> <file-name>` saves the preview MP3 as `public/sfx/<file-name>.mp3`.
- The key comes from the environment only. Never write it into a file, a hook, a commit, the README or the browser bundle. If a key appears in chat, tell the user to rotate it.
- Downloads happen on the developer's machine. The game never calls Freesound from the browser.
- Previews are MP3 at about 128 kbps. That is fine for the game.

## Playing sounds in the game
- Clips play through `audio.playClip(file, volume)` in `src/audio.js`. It respects the mute toggle.
- Synthesised effects use the Web Audio helpers in `src/audio.js`. Use them only when a recording does not fit.
- Volume rules: the player's own cries are loud (about 0.9), the opponent's are quiet (about 0.3). Haunted ambience sits around 0.45.
- Trim clips that are too long with ffmpeg, and keep a fade-out, for example `ffmpeg -i in.mp3 -t 0.45 -af "afade=t=out:st=0.3:d=0.15" out.mp3`.

## Before finishing a sound change
- `npm run build` in `slotcar-xr` passes.
- The lint has no new errors (see the build steering file).
- The credit line exists in `CREDITS.txt`.
- The user has listened to the sound. Say so if you have not.

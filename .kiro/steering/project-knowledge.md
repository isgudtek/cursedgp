---
inclusion: auto
name: project-knowledge
description: Working knowledge of the TABLETOP GP / CursedGP game (slotcar-xr): where things live, how the systems fit together, the test and publish routine, and the open items. Use at the start of any game task.
---

# CursedGP working knowledge

Game source: `slotcar-xr/` (Vite + Three.js). Public copy: github.com/isgudtek/cursedgp, published to isgudtek.github.io/cursedgp.
Workspace tooling (not published): `.kiro/`, `tools/lint`, `tools/track-test`, `backups/`, `blog/`.

## Where things live (`slotcar-xr/src`)
- `main.js`: wiring. Frame loop, race start and finish, camera modes, key handling, HUD placement, title screen actions.
- `track.js`: builds the circuit from a Catmull-Rom curve, arc-length LUT, safe speed and curvature lookups, and the start line. Imports `circuit-smooth.js` first.
- `circuit-data.js`: the circuit list (`CIRCUIT_LIST`) and embedded points (`FALLBACK`, 80 points per circuit, from bacinger/f1-circuits, MIT).
- `circuit-smooth.js`: smooths every embedded circuit to 2560 points with five Chaikin passes at load time. The source data is unchanged.
- `car.js`: car state (`u` along the track = the position of the guide PEG, lane, speed, derail, lane-change `swap`), `_run` physics, and the body pose: `applyChassisPose()` hangs the body from the peg. `CAR_SCALE` sets car size (1.1 for the current test). Derail: speed over the safe speed for `OVER_GRACE` (0.12 s), or over it by `OVER_HARD` (1.3x) at once, or a spin-out from the chassis.
- `chassis.js`: the front-peg chassis model (pure maths, no three.js). See "Car chassis model" below.
- `cars.js`: procedural car models and the Kenney models. Wheels are baked into each body mesh.
- `monsters.js`: all haunted hazards (see below). Positions come from track curvature, so each circuit gets its own layout.
- `atmosphere.js`: sky, fog, lights, palettes, storms, the random howls and the 10-second clock tick.
- `audio.js`: procedural engine, squeal, clatter, impact, beeps, the howl synth, and `playClip(file, volume)` for CC0 recordings in `public/sfx/`.
- `effects.js`: pooled sparks and blood.
- `replay.js`: winner replay, follow camera, FINAL LAP caption (arcade font).
- `signals.js`: start lights and the finish chequered flag (top of screen).
- `tips.js`: title tips (rotating in the demo), the logo above the circuit box (`wideLogo`), SHIFT key badge.
- `menu.js`: title screen, circuit box (`#title .card`), play, rival and rules rows, garage.
- `hud.js`, `dock.js`, `locator.js`: race HUD, round buttons, the car finder arrow (Z key).
- `corner.js`: next-corner preview in the top third (BRAKE, LEFT/RIGHT/STRAIGHT, arrowhead at the far end). The canvas is 240x230 px but the picture is 120 px tall: the rest is transparent room (ABOVE 30, BELOW 80, pulled back with negative margins so nothing moves), sized from a measurement over all 41 circuits (arrow tip at most 84 px below the car, 109 above, 106 sideways). Re-measure with `CIRCUIT_KEYS=all node tools/track-test/corner-extent.mjs` and check cut-off with `CIRCUIT_KEY=us-2012 node tools/track-test/corner-clip-check.mjs` (must report 0) after changing SCALE, AHEAD or the arrow size.
- `amenities.js`: the amenities screen (A key on the title), 10 hazards with icons.
- `cockpit.js`: cockpit TV (player always on in a race, rival on the COCKPIT TV toggle). Shares its camera pose with the replay.
- `online.js`, `netsync.js`, `lobby.js`: online 1v1. The host decides every event; the guest replays them.

## Hazards (amenities) in `monsters.js`
Kaiju (stomp, de-slots at the centre, jolts the ring), Spider (web patches, pounce), Phantom (beam lifts cars), Gargoyle (ectoplasm, direct hit de-slots, near miss boosts), Claws (one lane closes after a rumble), Bats (swarm hunts a car, slows it, then flies up and away), Portal (opens, slides cars across lanes), Skeletons (reach out and pull a car off), Pumpkins (hop onto the track), Ghosts (catch the car and slow it 2.5 s; shows "GHOST! SLOWED").
Shift (haunted) gives 3 shields per lap; hazards check `_shielded(car)`.

## Rules that must hold
- Visual changes never change the race. Physics runs on the track curve. Skew, bats, camera, lights and sound are visual or audio only.
- Online: the host decides hazard events; the guest only replays them.
- Haunted hazards live under the haunted root and show only in haunted mode. Dark scenery shows in every mode.
- No secrets in the browser or the repo. The Freesound key comes only from `FREESOUND_API_KEY` in the environment. The Ably key stays on the token Worker.
- No web storage for player data. No `console.*` logging.
- Lint: 0 errors is the target. The stricter local config reports pre-existing unused variables (`pumpkin`, `tree`, `stone` in monsters.js, `CHROME` in cars.js, `now` in online.js, a duplicate `display` in main.js). Do not add new errors.

## Sounds
- Only CC0 sounds. Search and fetch with `slotcar-xr/scripts/freesound.mjs` (`search`, `fetch <id> <name>`). The helper refuses non-CC0 and writes `public/sfx/CREDITS.txt`.
- Current clips: scream-male-short.mp3 (derail cry), dark-laugh-short.mp3 (skeleton knock-off), wolf-howl-cc0.mp3, wolf-night-howl.mp3, wolf-lone-howl.mp3, wolf-far-howl.mp3 (haunted howls, muffled), clock-tower-bell.mp3 (10 s tick), crowd-cheer.mp3 (finish), car-horn-win.mp3 (win horn and the pot-pot meeting horn), scream-cursed-cc0.ogg (unused).
- Trim with ffmpeg and a fade-out. Note any processing in CREDITS.txt.

## Test and publish routine
1. Backup before any change: `rsync -a --exclude node_modules slotcar-xr/ "backups/slotcar-xr-backup-$(date +%Y%m%d-%H%M%S)-<label>-before/"`.
2. Build: `cd slotcar-xr && npm run build` (must pass, about one second).
3. Race check: `cd tools/track-test && CIRCUIT_KEY=us-2012 node race-check.mjs` (expects `raceState: RACING`, `errors: none`). Wait about 30 s; the headless browser is slow.
4. Lint: `tools/lint/node_modules/.bin/eslint -c tools/lint/eslint.config.mjs slotcar-xr/src/`.

## Car chassis model (peg at the front axle) - `chassis.js`, used by `car.js`
- The guide peg is at the middle of the FRONT axle. `u` and the lane offset place the peg on the slot. The body hangs from it: `track.frameAt` puts the peg pose in the mesh, then `applyChassisPose()` turns the body by the chassis angle about the vertical axis and moves it so the front axle stays on the slot. The centre of the car sits behind the peg.
- The rest is a planar rigid body pinned at the peg. The rear tyres give a lateral force that follows a slip angle (tanh, `slipScale` 0.2 rad) and saturates at the game's own grip limit, shared by the weight on the rear tyres: `aLimit = track.aMax * (spec.grip * hazardGrip)^2`. So the rear is at its limit exactly when the car reaches the safe speed of the bend.
- Moment about the peg: `I_F * omega_dot = -L * F_rear + a * (accel * sin(delta) + speed^2 * kappa * cos(delta))`. `delta` = path heading - body heading, positive to the right of the path tangent. Positive `kappa` = left bend.
- What it does: at a crawl the rear tucks inside the bend (`delta = asin(kappa * L)`); as the speed rises the rear swings outward and `delta` falls through zero and goes negative; at the limit it lets go. Left and right bends mirror.
- `CHASSIS.lever` (0.55) is the share of the real wheelbase used for the swing geometry. 1 = the true body, which wags up to +-35 degrees in the game's tightest S-bends (they are tighter than the car is long). Lower = calmer. The pivot and the tyre limits do not change. `CHASSIS.maxDelta` 0.65 rad is the rail limit.
- The curvature is signed and measured over `CURV_SPAN` (0.12 m, centred on the peg, about two wheelbases). The track's own `curvatureAt` is UNSIGNED and spiky below that span, so do not use it for the direction of a bend.
- The cockpit TV and the replay camera use the camera frame (`car.camPoint`, `framePos`, `frameQuat`: the car with its body in line with the slot), so they do not swing with the drift. The recorder stores that frame.
- Online: the remote car calls `visualChassis(dt)` after `track.frameAt` in `online.js`; the guest's own car calls `applyChassisPose()`. The host still decides derails.
- Tests (no guessing, run them after any change here):
  - `cd tools/track-test && node chassis-sim.mjs`: the model against the analytic steady state (must print a largest difference of 0.000 deg) and a corner-entry table.
  - `CIRCUIT_KEY=us-2012 node peg-check.mjs`: in the game, front axle off the slot must be 0.0000 mm, part throttle must lap without derailing, full throttle must show the rear swinging out before the derail.
  - `node curv-probe.mjs`: how rough the curvature is along a circuit for different spans.
  - `RATIO=1.0 node bend-shot.mjs`: a frozen chase-camera picture in the tightest bend.
  - "Page is blank / broken" checklist, all in `tools/track-test`, all against the real server on :5173 unless noted:
    - `node live-load.mjs`: loads the page, prints every console error, page error and failed request.
    - `SECONDS=30 REAL=1 node live-click.mjs`: clicks the splash and runs the demo; frames must keep advancing.
    - `node live-play.mjs`: a whole one-lap session with the throttle held, through derails, finish, replay and Esc.
    - `node all-circuits.mjs`: builds all 41 circuits and runs a car round each (no error, no NaN, no timeout).
    - `node dist-load.mjs`: serves the built `dist` with vite preview and loads it.
    - Headless Chrome reports itself as automated, which switches the idle demo loop off. Hide that (`REAL=1`, or `evaluateOnNewDocument` on `navigator.webdriver`) to run the same code a real browser runs.

## Tuning state (as of the last session)
- Cars: `CAR_SCALE = 1.1` (test, revert to 1 if clipping).
- Chassis: lever 0.55, slipScale 0.2, spinOut 0.55 rad, OVER_GRACE 0.12 s, OVER_HARD 1.3. Body angle range on Austin at part throttle about -16 to +23 degrees. At full throttle in the first hairpin the rear swings from +9 to -30 degrees in about 0.1 s before the derail.
- Bats: black, 2.2x size. They hunt from the camera, then fly up and away from the car on scatter. A Shift sends them away at once; with no Shift the attack lasts 1 s longer.
- Clock tick: every 10 seconds.
- Horn: pot-pot (two honks) when the cars come within 10 cm, once per meeting.
- Title: logo above the circuit box, z-index 60. Circuit box height fixed (the rival row keeps its space).
- Demo: overview camera for 5 s, then TV, then rotating every 12 s. Two racers; the second one's top speed swells and eases.
- Amenity notes: arcade yellow text on top of the screen (no box) when a hazard hits the player's car.
- Lane change: X key and an on-screen X button in a race, with a synthesized "check" click.
- Chequered flag: moves to the middle of the screen while it shows.

## Open items (not done at the time of writing)
- Amenity tour camera (demo only; the race camera toggle keeps TV, CHASE and OVERVIEW).
- README with screenshots, controls, enemies and the Kiro setup, then the push to `main` and the Pages check.
- Not yet watched on screen: bats flying away, demo camera rotation, two demo racers, amenity notes, the X lane change, the chassis drift in a live race with input.
- Online two-player run with the chassis (code is wired, not run).
- Hook paths: the lint hook points at `tools/lint`, which is outside the repo.

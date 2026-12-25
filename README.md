# HELLDRIVE — Playable Prototype

3D movement FPS / arena shooter built for Android (and desktop browsers).
VEX-09's Energy is both health and ammunition. No regeneration. Kill to survive.

## What's in here

- `index.html` — UI, HUD, touch controls
- `three.min.js` — Three.js r128 (bundled, no network needed)
- `audio.js` — procedural WebAudio soundtrack + SFX
- `world.js` — THE FACTORY arena, colliders, conveyors, crushers, grapple anchors, particles
- `enemies.js` — HOUND, WATCHER, BRUTE, MIMIC, EXECUTOR, THE CHOIR
- `player.js` — movement chain, 4 weapons, Energy, Style, OVERDRIVE
- `game.js` — input, HUD, 5-wave director
- `android/` — minimal Android WebView wrapper
- `.github/workflows/build-apk.yml` — builds the APK on every push

## Controls

**Desktop:** WASD move · mouse look · LMB fire · RMB alt · Space jump / double jump ·
C slide · Shift air dash · E grapple · Q ground slam · F JUDGMENT melee / parry ·
1-4 weapons · O OVERDRIVE · Esc pause

**Touch:** left stick move · drag right side to look · on-screen action buttons

## Build the APK

1. Push this folder to a new GitHub repository (main branch).
2. Open **Actions → Build HELLDRIVE APK** (runs automatically on push, or trigger manually).
3. Download the `HELLDRIVE-APK` artifact → `app-debug.apk`.
4. Install on Android (allow "Install unknown apps").

The workflow runs `node --check` on every JS file first, then copies the game into
`android/app/src/main/assets/` and runs `gradle assembleDebug`.

## Local testing

Open `index.html` in any modern browser (no server required).

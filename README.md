# TIDELINE — Breakwater Grand Prix

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/wanesnow/best-racing-game-20261202-2000/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/wanesnow/best-racing-game-20261202-2000/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

An original, entirely offline coastal racing game for the [make.fun racing bounty](https://make.fun/bounty/best-racing-game-20261202-2000). Six drivers, two handcrafted island circuits, three genuinely different chassis, and a three-lap race to the checkered tideline. Every illustration, car, particle effect and synthesized sound is authored for this entry. No engines, asset packs, external fonts, network calls or build step.

## Play

With Node.js 22.18 or newer, run `node serve.ts --port 8087`, then open `http://localhost:8087`. Or serve `game/` with any static HTTP server. Choose a circuit, a car and a rival pace, then click **Lights Out** (or press Enter).

| Key | Action |
| --- | --- |
| ↑ / W | Accelerate |
| ↓ / S | Brake; reverse when stopped |
| ← → / A D | Steer |
| Space | Handbrake / drift |
| Shift | Spend drift-earned surge |
| R | Recover to the track, with a two-second penalty |
| C | Switch overview / chase camera |
| P / Escape | Pause / resume |
| M | Toggle synthesized sound |
| Enter | Start or race again |

Brake **before** a yellow corner marker. Turn in, briefly hold Space to rotate the rear, then accelerate out. Clean on-road slides charge Surge; contact interrupts charging, so hold your line and hold Shift on a straight to spend it. Recovery imposes a real two-second stop while rivals keep moving, not just a cosmetic timer penalty. Cutting across the island cannot complete a lap: eight ordered checkpoints and a real finish crossing are required.

## Coastal Cup

- **Saltglass Harbor:** dry, flowing double-lobed loop around a conservatory and lighthouse lagoon.
- **Lantern Reach:** wet asphalt, tighter hooks, lower grip and original rainlight atmosphere.
- **Kestrel:** balanced coupe, forgiving slides and quick recovery.
- **Skiff:** short, grippy hatch with strong acceleration and precise corner exits.
- **Needle:** slender open-wheel sprinter, faster straights and less forgiving braking.
- Five named rivals anticipate corners, choose passing lanes and use modest bounded catch-up (never teleporting or changing your position). Their chassis influence straight speed and cornering; wet-track pace is independently balanced. Contact and off-road excursions cost momentum. Learning, Club and Pro adjust rival pace.
- Follow closely on a straight to **slipstream**: a small speed/acceleration advantage and extra Surge charge reward a clean approach. Move out to pass before contact costs the gain.
- Lantern Reach runs after dark: warm quayside lamps, moving lighthouse light, rain, puddles and car headlight beams are all procedural, local Canvas art.
- Three laps lead to a classified finish with race time, best lap and saved per-car/per-circuit personal lap records. Records work without an account or a network.
- Finishers behind you still cross the line and receive their real race times. **Watch Your Race** replays the recorded car poses, including passes and slides; press C to change camera or P to pause. Replay never changes results or records. Enter starts a new race.

## Source and deterministic hand-in

`game/main.js` handles input and the fixed-step loop; `race.js` owns race state, classification and checkpoints; `vehicles.js` owns handling and rivals; `rival-tactics.js` owns drafting and passing-lane choices; `replay.js` owns recorded-race playback; `tracks.js` owns the original spline circuits; `harbor-art.js` draws the original harbor; `renderer.js` draws cars, cameras and effects; `audio.js` synthesizes audio; `math.js` contains shared math. The only vendored code is the required, unchanged `vendor/makefun-game.ts` dossier library.

Run `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` to copy static game files and real browser screenshots and write the deterministic dossier. The entry requires no package installation and performs no network request. Screenshots are unedited browser captures of this game's own code.

MIT licensed. Built for a speculative coding competition: a development-round score is not a final place or a promised prize.

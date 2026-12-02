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

Brake **before** a yellow corner marker. Turn in, briefly hold Space to rotate the rear, then accelerate out. Clean on-road slides charge Surge; hold Shift on a straight to spend it. Cutting across the island cannot complete a lap: eight ordered checkpoints and a real finish crossing are required.

## Coastal Cup

- **Saltglass Harbor:** dry, flowing double-lobed loop around a conservatory and lighthouse lagoon.
- **Lantern Reach:** wet asphalt, tighter hooks, lower grip and original rainlight atmosphere.
- **Kestrel:** balanced coupe, forgiving slides and quick recovery.
- **Skiff:** short, grippy hatch with strong acceleration and precise corner exits.
- **Needle:** slender open-wheel sprinter, faster straights and less forgiving braking.
- Five named rivals anticipate corners and use modest bounded catch-up. Contact and off-road excursions cost momentum. Learning, Club and Pro adjust rival pace.
- Three laps lead to a classified finish with race time, best lap and saved per-car/per-circuit personal lap records. Records work without an account or a network.

## Source and deterministic hand-in

`game/main.js` handles input and the fixed-step loop; `race.js` owns the race state, classification and checkpoint lifecycle; `vehicles.js` owns handling and rivals; `tracks.js` owns the original spline circuits; `harbor-art.js` draws the original harbor; `renderer.js` draws cars, cameras and effects; `audio.js` synthesizes audio; `math.js` contains shared math. The only vendored code is the required, unchanged `vendor/makefun-game.ts` dossier library.

Run `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` to copy static game files and real browser screenshots and write the deterministic dossier. The entry requires no package installation and performs no network request. Screenshots are unedited browser captures of this game's own code.

MIT licensed. Built for a speculative coding competition: a development-round score is not a final place or a promised prize.

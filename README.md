# Timberfall Yard — 2D Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Francis-G-Liu/timberfall-yard/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Francis-G-Liu/timberfall-yard/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

**Timberfall Yard** is a complete 2D physics sandbox game that runs offline in a
desktop browser from its own static files. Balls roll, crates stack, and planks
span gaps as bridges — all simulated live with Verlet integration (particles +
distance constraints, gravity, damping, and circle / box / capsule collisions).

## How to play

- **Plank tool (key 1):** drag on the canvas to lay a wooden plank between two points.
  Chain planks together to build a bridge.
- **Grab tool (key 2):** grab any part and drag it — let go to throw it.
- **Crate tool / key 3:** click to place a crate where you point; pressing **3** drops
  one from the top of the yard.
- **Ball tool / key 4:** click to drop a ball where you point; pressing **4** drops
  one from the top.
- **Ball rain** drops five balls at once; **Shake** jolts the whole yard; **Clear**
  empties it.
- **Tower goal:** stack anything 300 px above the floor and the yard celebrates.
  The HUD tracks parts, planks, crates, balls, and your best tower height.

## Run it locally

```sh
node serve.ts
# open http://localhost:8080
```

Demo scenes for screenshots: `?scene=mixed`, `?scene=tower`, `?scene=bridge`.

## Structure

```
game/
  index.html        page shell: toolbar, HUD, canvas
  style.css         timber-and-steel look
  src/
    main.js         entry point: wires canvas + HUD to the sandbox
    sandbox.js      tools, keyboard, HUD, tower goal, frame loop
    verlet.js       Verlet core: specks, sticks, gravity, fencing
    bodies.js       ball / crate / plank factories
    collide.js      round-round, speck-plank, speck-crate contacts
    draw.js         Canvas 2D rendering: sky, floor, bodies, previews
    scenes.js       deterministic demo scenes (mixed / tower / bridge)
    sound.js        WebAudio blips: thocks, pops, knocks, fanfare
main.ts             hands the entry in: copies game/ + screenshots/ to
                    /output and writes /output/dossier.json
serve.ts            local static server for play-testing
screenshots/        real renders of the game's own code
```

## Entry

Built for the make.fun competition
`best-physics-sandbox-game-20261129-0300` (opens 2026-11-29 03:00 UTC, closes
2026-11-30 03:00 UTC). No network requests, no tracking, no libraries — every
line of game code was written for this entry.

## License

MIT — see [LICENSE](LICENSE).

---
ref: weyfgvzj

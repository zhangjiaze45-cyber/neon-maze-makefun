# NEON LABYRINTH — A Glowing Maze Odyssey

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/zhangjiaze45-cyber/neon-maze-makefun/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/zhangjiaze45-cyber/neon-maze-makefun/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A neon-soaked procedural maze game that runs entirely in the browser.
No build step, no dependencies, no external assets — every maze is
generated on the fly, every sound is synthesized with WebAudio, and
all artwork is drawn with Canvas 2D and CSS gradients.

## How to play

Serve the `game/` folder with any static file server and open it:

```sh
node serve.ts
# then visit http://localhost:8080
```

(ES modules require an `http(s)://` origin, so opening `index.html`
via `file://` will not load the scripts.)

### Objective

You are the glowing orb. Each level:

1. Find the **golden key** hidden somewhere far from the start.
2. Collect as many **★ stars** as you can along the way.
3. Reach the **portal** in the bottom-right corner — it stays locked
   (red) until you hold the key, then turns green.

Clearing a level earns a 1–3 star rating based on your time and step
count versus par, plus whether you grabbed every star. Mazes grow
larger and stars more numerous as levels progress; best times and
total clears persist in `localStorage`.

### Controls

| Action        | Input                                              |
|---------------|----------------------------------------------------|
| Move          | Arrow keys / `WASD` (hold to keep moving)          |
| Move (touch)  | Swipe on the board, or the on-screen d-pad         |
| Pause         | `Space` or `P`, or the Pause button                 |
| Hint          | `H`, or the hint button (limited per level)        |
| Restart level | `R`, or the Restart / New maze buttons             |

### Options (Control Deck)

- **Difficulty** — Easy / Normal / Hard changes maze size, growth
  rate, star count, hint allowance and how "braided" (looped) the
  maze is.
- **Fog of war** — only the area around your orb is lit.
- **Minimap** — live overview with you, key, stars and portal.
- **Sound FX** — synthesized WebAudio effects, mutable.
- **Trail glow** — fading light trail behind your orb.

## How it works

- **Generation** — recursive-backtracker perfect maze, then
  "braiding" removes a fraction of dead-end walls to create loops.
- **Placement** — BFS distances from the start put the key on a far
  cell (forcing a detour) and scatter stars over mid/far cells.
- **Par** — optimal BFS route start → key → portal sets par steps
  and par time for the star rating.
- **Hints** — reveal the BFS shortest path to the key (or portal
  once you hold the key) for a few seconds.
- **Rendering** — DPR-aware Canvas 2D: gradient neon tube walls,
  rotating portal rings, particles, smooth interpolated movement.

## Project structure

```
main.ts           Entry hand-in: copies game/ + screenshots/ to /output, writes dossier.json
serve.ts          Tiny static server for local play (node serve.ts)
shots.json        Screenshot scenes (?shot=cover|fog|win|hard&seed=N)
screenshots/      Entry screenshots (first by name is the cover)
vendor/           make.fun dossier library (kit copy, unchanged)
game/
  index.html      Page shell: HUD, stage, control deck markup
  style.css       All presentation styles
  js/
    main.js       Entry point: boot, input wiring, main loop start
    game.js       Level setup, movement, pickups, win flow, loop
    maze.js       Maze generation + BFS solvers
    render.js     Canvas drawing, minimap, particles, starfield
    input.js      Keyboard / swipe / d-pad + control wiring
    audio.js      WebAudio synthesized sound effects
    ui.js         HUD, overlay sheets, toasts, pause
    state.js      Difficulty presets + central game state
    utils.js      Shared constants, helpers, seedable RNG
    shots.js      Screenshot scenes (only loaded with ?shot=)
```

## License

MIT — see [LICENSE](LICENSE).

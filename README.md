# Planet Fates

A short 3D browser game: you are an astronaut who tries to land on other worlds and finds out what would *really* happen to you. Every outcome ("fate") is based on real science and links to its sources.

**Built so far:** Mars and the Moon, plus spacewalks: 21 fates. The other worlds come one at a time. See `docs/plan.md`.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5173.

## Controls

| Where | Keys |
|---|---|
| Ship | Drag to look, scroll to zoom, click a highlighted world (Mars or the Moon) |
| Spacewalk | `WASD` fly, `Space` up, `C` down, `T` clip or unclip your tether (at the hatch), `E` use the hatch or the antenna |
| Entry (Mars) | `W`/`↑` shallower, `S`/`↓` steeper. Keep the marker in the green band. |
| Descent | `P` parachute, hold `Space` for rockets |
| Surface | `WASD` walk, `Space` jump, drag to look, `H` helmet off, `E` use, `R` return to orbit; on Mars hold `T` to wait |
| Anywhere | Click **Fates found** to see your fate collection |

## Check it

```
npm test          # physics, rules, save, fate data, terrain (72 tests)
npm run playtest  # with `npm run dev` running: plays all 21 fates in headless Chrome, saves screenshots to artifacts/playtest/
npm run build     # production build in dist/
```

`npm run playtest` looks for Chrome automatically. Set `CHROME=/path/to/chrome` if it can't find it.

## Where things are

- `docs/plan.md`: the design and the world-by-world phases
- `docs/fates.md`: every fate, the fact behind it, and its sources
- `src/data/fates.ts`: the exact in-game text for each fate
- `src/physics/`: atmosphere, descent and entry models (real Mars numbers)
- `src/stages/`: ship, entry, descent, surface

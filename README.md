# When the Mountain Calls — The ASCII Roguelike

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/competitions/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/brianwang1226/mountain-roguelike/rank.svg)](https://make.fun/competitions/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/brianwang1226/mountain-roguelike/reward.svg)](https://make.fun/competitions/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser roguelike drawn in ASCII. One adventurer (@) crosses a seeded
mountain pass of nine connected regions, one keyboard turn at a time. Each seed sets a single
quest — recover a relic, break a curse, or drive out a beast. A true clue points the way, the
gear you find gets you past the danger, and the pass changes when you turn back through it.
Death ends the run.

## How it plays

- **Nine regions, one pass.** A seeded 3×3 mountain: meadow, pinewood, stream, snowfield, the
  Dark Hollow, the chasm, old ruins, and more, joined by gates. Every seed deals a new pass.
- **One quest per seed.** The signpost by the trailhead tells the truth: which region holds
  the relic, the shrine, or the Beast — and which gear the road needs.
- **Gear gates danger.** Lantern lights the Dark Hollow, rope crosses the chasm, a warm cloak
  keeps out the cold, a torch burns the bramble ring, and the Iron Edge (past the chasm) makes
  your blade strike for 2.
- **No foe strikes without warning.** Every wolf, warden, and the Beast declares its next
  move — lunge, bite, slam, rear up — so an ordinary encounter is a choice: step aside, trade
  blows, or spend the turn eating. Exact costs are on screen: damage, HP, and intent.
- **The pass changes behind you.** Finish the quest and a rockfall seals a gate, a goat trail
  opens, and wolves pad in, drawn by the noise. The way back is not the way in.
- **Death ends the run.** The run reports its outcome: turns, foes slain, regions seen.

## Controls

Arrows / WASD to move (one turn each), `.` to wait, `E` to eat rations (+4 HP), `N` for a new
mountain (new seed). Click a tile to walk toward it. `?seed=N` fixes the mountain;
`?shot=start|play|return|end&seed=N` stages a screenshot scene.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries — just static files under `game/`.

## Entry

Built for the [make.fun bounty](https://make.fun/competitions/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
"When the Mountain Calls: The ASCII Roguelike". `main.ts` hands the game in with the kit's
`buildDossier` library (`vendor/makefun-game.ts`, unchanged from the kit).

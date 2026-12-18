# Lantern Court — Duel of Four Suits

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hyj970/card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hyj970/card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete, original card duel for the desktop browser, built for the
[make.fun](https://make.fun) "Make the best card game" bounty.

## The game

You are the Lanternbearer. Across the felt sits the Keeper, whose hand lies
face-up and whose **intent** is telegraphed every round. Four suits, each with
its own colour, shape and job:

- **Ember ▲ Strike** — direct damage, and burn at high values
- **Tide ◆ Guard** — shield that halves each round, plus card draw
- **Thorn ✿ Venom** — poison that ticks down, and healing at high values
- **Star ★ Wild** — damage with energy refunds and combo growth

The counter cycle decides duels: Ember burns Thorn, Thorn drinks Tide, Tide
quenches Ember, and Star answers to no one. Playing the counter suit against
the Keeper's intent adds +3; chaining one suit builds a combo worth +2 a step.
You have 3 energy a turn, a five-card hand, a discard-and-draw, and 30 life
against the Keeper's 34. The Keeper finishes you when it can, shields when
hurt, and counters the suit you chained last.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Click a card, click again to play it. Keys `1`–`5` select, `Enter` plays,
`E` ends the turn, `D` discards and redraws. No network, no build step, no
libraries: plain static files under `game/`, with synthesized WebAudio sound.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — suits, counter cycle, card names and descriptions
- `game/src/cards.js` — deck building, seeded shuffle, drawing
- `game/src/ai.js` — the Keeper's intent and turn planning
- `game/src/render.js` — the lantern-lit table, cards, portraits and overlays
- `game/src/audio.js` — synthesized sound effects
- `game/src/main.js` — game state, turn flow, input, screenshot states
- `main.ts` — hands `game/` and `screenshots/` to `/output` with a dossier
- `screenshots/` — battle cover, title, victory and defeat

MIT licensed.

# The Clockwork Orchard

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/2091608355-hub/clockwork-orchard/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/2091608355-hub/clockwork-orchard/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

You are the last gardener-automaton. The clockwork orchard has wound itself
into a frenzy of hostile fruit-machines — apple bots, grape clusters, a
sawmill tree, a hive queen — and at the crown of the tree waits the Orchard
Mother. Prune your way up eleven branching floors, grow your deck one draft
at a time, and put the orchard back to sleep.

A complete roguelike deckbuilder in plain HTML/CSS/JavaScript. No build
step, no dependencies, no network: every sprite is hand-drawn SVG in code,
every sound is synthesized with WebAudio.

## How to play

- **Climb the map.** Each floor you choose a reachable node: battle, elite
  (harder fight, guaranteed relic), mystery event, rest site (heal 30% or
  upgrade a card), shop (buy cards/relics/potions, remove a card), or
  treasure. Floor 6 is all treasure, the floor before the boss is all rest
  sites, and the boss waits at the top.
- **Battle.** You draw 5 cards and gain 3 Energy each turn. Click a card to
  play it; when several enemies stand, attack cards then ask you to click a
  target. Number keys **1–9** play cards, **E** or **Space** ends the turn,
  **Esc** cancels targeting. The bubble above each enemy shows its intent —
  attack damage, defending, buffing, or debuffing — so plan your Block.
- **Grow.** After each battle, draft 1 of 3 cards (or skip to stay lean).
  33 distinct cards with rarity, upgrades, multi-hit, poison, weak,
  vulnerable, strength, dexterity, thorns, regen, exhaust, retain and
  powers; 10 relics; 6 potions you can drink mid-battle from the top bar.
- **Seeds.** Add `?seed=123` to the address to replay the same orchard.
  Your run auto-saves in the browser between nodes.

## Run it

Open `game/index.html` in any desktop browser — that is the whole game.

To build the make.fun entry dossier instead (copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`):

```sh
node main.ts            # writes to /output, or $MAKEFUN_OUTPUT_DIR
```

## Layout

- `game/index.html`, `game/style.css` — page shell and all styling
- `game/src/cards.js` — 33 cards, 10 relics, 6 potions as data
- `game/src/enemies.js` — 11 fruit-machines plus the boss, intent cycles
- `game/src/art.js` — SVG backdrop, enemy and hero sprites, icon set
- `game/src/audio.js` — WebAudio-synthesized effects and music loop
- `game/src/map.js` — seeded RNG, branching map generation, events
- `game/src/battle.js` — the rules engine (pure logic, event list out)
- `game/src/main.js` — screens: title, map, battle, draft, shop, rest
- `main.ts` — entry builder using the vendored make.fun game library

---

Entered on [make.fun](https://make.fun/?ref=dm27hy8w) — build games, win bounties.

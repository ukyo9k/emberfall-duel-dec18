# Emberfall Duel 🏮

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/ukyo9k/emberfall-duel-dec18/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/ukyo9k/emberfall-duel-dec18/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original card duel for the make.fun bounty
[Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

Vesper, the Lantern Thief, stole the last lantern of the valley. Win it back
one hand of cards at a time.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No build step, no network requests, no assets — art is CSS/emoji,
sound is generated WebAudio.

- Spend **◆ energy** (grows each round, 3 → 8) to play creatures and spells
  from your hand into **3 lanes**.
- Creatures attack the creature opposite them, or Vesper herself if that lane
  is empty. First lantern to 0 ♥ goes dark.
- Keywords: **🛡 Guard** (must be attacked first), **⚡ Swift** (attacks the
  turn it is played), **🌵 Thorns** (bites attackers), **🩸 Drain** (heals you).
- Four suits, told apart by colour *and* shape: **▲ Ember** (burn),
  **● Tide** (heal/draw), **◆ Thorn** (shield/grow), **☾ Moon** (tricks/energy).
  Play two cards of one suit in a turn to trigger its **Resonance** bonus.
- Vesper telegraphs her plan in the **👁 Intent** banner — read it and counter
  it (hold a bolt for her summon, drop a Guard before her big swing…).
- Three difficulties, targeted spells, shields, fatigue, a duel log, and
  keyboard play (`1`–`8` select, `Enter` play, `Space` end turn, `R` restart).

## Structure

| File | Job |
| --- | --- |
| `game/index.html` | The table: hero bars, lanes, hands, title/end overlays |
| `game/style.css` | All look and animation (deal, summon flip, lunge, pulse) |
| `game/js/cards.js` | The four suits, the 23-card pool, deck building |
| `game/js/ai.js` | Vesper's brain: plays, attacks, and the readable Intent |
| `game/js/render.js` | Draws the whole table from state; floating numbers, toasts, confetti |
| `game/js/audio.js` | Generated WebAudio sound effects, no audio files |
| `game/js/main.js` | Duel state and turn flow: energy, lanes, Resonance, combat |
| `main.ts` | Hand-in program: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |

## Hand-in check

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see `LICENSE`.

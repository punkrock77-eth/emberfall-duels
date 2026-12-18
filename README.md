# emberfall-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/punkrock77-eth/emberfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/punkrock77-eth/emberfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall Duels** is a complete, original card duel that runs offline in a
desktop browser from static files. Command ember, tide, grove and star spirits
across three shrines against five rivals on the lantern road — Warden Vex,
the Mire Mother, Sable Cartographer, the Ash King and the Ninth Lantern
itself: matching a shrine grants +1 Power, a rotating
Omen empowers one suit each round, the counter wheel (Ember &gt; Grove &gt;
Tide &gt; Ember) rewards readable matchups, playing two cards of one suit in a
turn triggers Resonance for +1 mana and a third card triggers Combo x3 to draw,
Guards must be attacked before the hero behind
them, and Swift, Pierce, Kindle, Drain, Thorns, Bloom, Spark, Aegis, Echo,
Chill, Rally, Venom and Harvest effects make every hand a decision. Every
rival has a boss phase: at half Life they enrage, their spirits gain +1 Power
and they draw a card. Before every duel you draft 1 of 3
boons (nine in the pool, including relics that grant Venom, Rally or Harvest
to your whole side) that bend the rules; fallen spirits fill your Lantern
Charge, which flares to burn the strongest enemy and mend you; spirits that
kill or survive twice evolve into golden +1/+2 versions of themselves. The
Lantern Road campaign tracks which of the five rival stages you have cleared
between visits. 40 cards, 47-card decks, Story and Challenge duels, keyboard
and mouse play, synthesized sound, animated attacks, a battle log, and
victory and defeat screens with duel statistics.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

No build step and no network requests: `game/index.html` plus the ES modules
and stylesheets under `game/` are the whole game. `main.ts` hands the entry
in by copying `game/` and `screenshots/` to the output directory and writing
`dossier.json` with the vendored make.fun library.

## Layout

- `game/src/cards.js` — suits, shrines, the card catalog and both decks
- `game/src/state.js` — game state and rules (combat, keywords, Resonance, Evolution, Lantern Charge)
- `game/src/ai.js` — Warden Vex's readable, greedy decision scoring
- `game/src/render.js` — table, lanes, hands, hero bars and card faces
- `game/src/input.js` — mouse and keyboard controls
- `game/src/audio.js` — synthesized WebAudio sound, no audio files
- `game/src/effects.js` — drifting embers, damage numbers, toast banner
- `game/src/main.js` — screens and turn flow
- `game/src/campaign.js` — Lantern Road stages, the boon draft, saved progress

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>

# Fold the Floorplan

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/testheroku000012-hub/fold-the-floorplan-frey-20261221/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/testheroku000012-hub/fold-the-floorplan-frey-20261221/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

![Fold the Floorplan cover screenshot](screenshots/1-start.jpg)

An original escape room for the desktop browser, drawn on a single sheet of
blueprint paper. You are locked in the architect's study — one room, one
frame, three locks. The twist: **you cannot walk. You fold the floorplan.**
The brass key sits behind glass on the far panel, the poster's code is torn
in half, and the crank socket is stranded away from the door. Three folds
along the dashed creases bring each of them within reach.

Built for make.fun's **best-escape-room-game** bounty. Plain static files,
no build step, no network requests, no libraries and no image or audio
assets: the room is hand-drawn canvas 2D (blueprint grid, crease shadows,
folded-paper flaps, lamplight) and every sound — paper whoosh, keypad beep,
bolt clunk — is procedural WebAudio.

## Play

Serve the `game/` folder with any static server and open it in a desktop
browser:

```sh
node serve.ts        # then open http://localhost:8080
```

## How to escape

1. **FOLD 1** flips the left panel over the desk; the cased brass key slides
   into the reach tray. Take it.
2. The key opens the desk drawer (**LOCK 1**) — inside is a torn note about
   the poster.
3. **FOLD 2** flips the top strip down, aligning the torn halves of the
   poster digits. Read the four-digit code (the clue in plain sight) and
   enter it on the safe keypad (**LOCK 2**) to get the crank handle.
4. **FOLD 3** flips the right panel so the crank socket lands on the door
   mechanism. Attach the crank and turn it three times to draw the three
   bolts (**LOCK 3**) — the door swings open.

A wrong code buzzes and shakes the safe; nothing can soft-lock. The
objective line always names the current goal, and hints are progressive.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Fold tabs, take items, open locks, keypad, crank |
| 1 / 2 / 3 | Fold the left panel / top strip / right panel |
| 0–9, C / ⌫, Enter | Safe keypad (once fold 2 aligns the code, digits type it) |
| → or ↑ | Turn the attached crank |
| H | Progressive hint |
| R | Restart on a fresh sheet |
| M | Mute |

## Screenshots

| | |
| --- | --- |
| ![The study on one sheet: key case, torn poster, safe, bolted door](screenshots/1-start.jpg) | ![Fold 1 done, drawer open, key and note in the inventory](screenshots/2-fold1-drawer.jpg) |
| ![Fold 2 aligns the poster code 4173, safe open, crank taken](screenshots/3-fold2-safe.jpg) | ![Fold 3 done, crank turned, bolts drawn, escaped](screenshots/4-escaped.jpg) |

Deterministic screenshot scenes are built in: `?shot=1..4&seed=1`
(see `shots.json`).

## Source layout

- `game/index.html` — page shell and canvas
- `game/src/config.js` — sheet geometry, creases, palette, the code
- `game/src/state.js` — game state, objective line, progressive hints
- `game/src/folds.js` — fold animation, flipping panels, paper flaps, dust
- `game/src/puzzles.js` — the three-lock puzzle chain and all hotspots
- `game/src/draw-room.js` — the blueprint room, furniture, locks, fold tabs
- `game/src/draw-ui.js` — top bar, inventory, toast, title and win cards
- `game/src/input.js` — keyboard and mouse, action sounds
- `game/src/audio.js` — procedural WebAudio paper, clicks and clunks
- `game/src/main.js` — game loop, layer order, screenshot scenes, test hooks
- `main.ts` — hands `game/` and `screenshots/` in with the vendored make.fun library

## License

MIT — see [LICENSE](LICENSE).

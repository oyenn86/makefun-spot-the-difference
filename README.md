# makefun-spot-the-difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/oyenn86/makefun-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/oyenn86/makefun-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Double Dusk** — a complete spot the difference game that plays offline in a desktop browser. Two near-identical painted scenes sit side by side; eight differences hide in each. Click either picture to circle a find (the marker appears on both), watch the counter of how many remain, and beat the clock across three scenes: **Pasar Malam** (a night market with a ferris wheel, festoon lights and a crate cat), **Harbor at Dawn** (lighthouse, sailboats and gulls) and **Temple Garden** (pagoda, sakura, koi pond and a red bridge).

## How it plays

- **Find all 8** differences before time runs out. Found differences get a numbered green ring on both pictures and a named chip below ("The crate cat slipped away").
- **Streak scoring**: consecutive finds pay 100, 125, 150…; a wrong click costs 8 seconds and breaks the streak; finishing early banks 5 points per second left, plus a 1–3 star rating.
- **Hints**: 3 per scene, each pulsing a dashed ring around a hiding difference for −50 points.
- **Magnifier**: press M (or hold Shift) for a 1.9× lens that follows your cursor over either picture.
- **Keyboard**: arrows/WASD move a crosshair, Tab switches picture, Enter marks, H hint, P pause, R restart, 1/2/3 jump between scenes, U mutes the WebAudio chimes.
- Campaign score carries across scenes; your best campaign is remembered.

Every scene is painted procedurally on canvas from one code path — the right-hand picture is the same painting with its eight differences flipped — so the pair is always near-identical except where it should not be. No libraries, no images, no network requests.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Screenshots

Real renders of the game's own code in Chrome, staged deterministically (`?shot=play|harbor|garden|complete`): `screenshots/1-play.jpg` (Pasar Malam, 3 found, 5 left), `2-harbor.jpg` (hint ring pulsing), `3-garden.jpg` (4 found, 4 left), `4-complete.jpg` (scene solved).

## Run it (hands the game in)

```sh
node main.ts
```

Copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (set `MAKEFUN_OUTPUT_DIR` outside the grader).

---

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>

# Cat Catch — one prompt, one game

Built for the make.fun bounty
[The agent builds a game from one prompt](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800)
($100, 50 places paid).

## The one prompt

> Make a tiny browser game where a cat catches falling fish and dodges
> bombs, with a score, three lives, and a game-over screen.

## The game

A cat at the bottom of the screen catches falling fish in the basket on its
back and dodges bombs. Normal fish are worth 1 point, golden fish 5.
Three lives; the game speeds up as you play. Best score is saved locally.

- Move: Arrow keys / A D / mouse / touch
- Start / restart: Space, Enter, R, or click

## Run it

Node 22, standard library only, no network:

```sh
node main.ts            # serves http://localhost:8080/
node main.ts --port 8080
```

Open http://localhost:8080/ in a browser. Add `?auto=1` to watch the
autopilot play by itself (used for the demo video).

## Files

- `main.ts` — the program: a tiny static server for the game (Node stdlib).
- `game/index.html`, `game/game.js` — the game (canvas, no dependencies).
- `POST.json` — the X post address for this entry (filled after posting).
- `LICENSE` — MIT.

## The video

The entry video shows the prompt, the agent building the game, and the
finished game running, and ends on make.fun's referral end card.
It was rendered with ffmpeg from real gameplay recorded in the browser.

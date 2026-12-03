# Hook a Duck

Rubber ducks float round a stream in a loop. Hook them as they pass.

## How to play

- Move the mouse to hold the hook over the stream, and click to lower it.
- The hook takes half a second to reach the water, so lower it where a duck is
  about to be. It catches a duck within 30 px of where it lands.
- You have 10 casts. The round ends when the last cast has landed.
- A caught duck leaves the stream for 2 seconds, then floats back in.
- Click again on the game over screen to play another round.

## Scoring

Each duck has a number on its base, and catching it scores that number. The
ten ducks are numbered 10, 20, 10, 50, 10, 20, 10, 100, 20 and 10. A cast that
lands on open water scores nothing.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `cast`, `step`, `duckAt`,
  `duckPosition`) and the `hookADuck` entry, the default export the midway finds.
- `game.test.ts`: tests for the game logic.

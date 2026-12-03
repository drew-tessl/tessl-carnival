# Ring Toss

Land rings over the necks of the bottles at the back of the booth.

## How to play

- Move the mouse to aim. The cross shows where the next ring will land: your
  hand sways from side to side, so time your throw.
- Click to throw a ring. It lands where the cross was when you clicked.
- You have 8 rings. The round ends when you run out and the last ring has landed.
- Click again on the game over screen to play another round.

## Scoring

A ring scores when it lands close enough to a bottle's neck to go over it.
Bottles further back are smaller, so their necks are harder to hit, and they
score more:

| Row    | Points |
| ------ | ------ |
| Back   | 30     |
| Middle | 20     |
| Front  | 10     |

A bottle with a ring on it takes no more rings for the rest of the round.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `throwRing`, `step`, `landRing`,
  `bottleAt`, `swayAt`) and the `ringToss` entry, the default export the midway
  finds.
- `game.test.ts`: tests for the game logic.

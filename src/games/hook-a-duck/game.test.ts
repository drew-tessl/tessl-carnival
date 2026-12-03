import { describe, expect, it } from 'vitest';
import {
  CASTS,
  CAST_TIME,
  CATCH_RADIUS,
  DUCK_SPEED,
  DUCK_VALUES,
  RETURN_TIME,
  cast,
  createState,
  duckAt,
  duckPosition,
  step,
} from './game';

describe('hook a duck', () => {
  it('starts with every cast left, no score and a duck for each number', () => {
    const state = createState();
    expect(state.castsLeft).toBe(CASTS);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(state.ducks.map((d) => d.value)).toEqual([...DUCK_VALUES]);
  });

  it('floats the ducks round the stream in a loop', () => {
    const state = createState();
    const start = state.ducks[0].angle;
    step(state, 1);
    expect(state.ducks[0].angle).toBeCloseTo(start + DUCK_SPEED);
    step(state, (Math.PI * 2) / DUCK_SPEED - 1);
    expect(duckPosition(state.ducks[0]).x).toBeCloseTo(
      duckPosition({ ...state.ducks[0], angle: start }).x,
    );
  });

  it('uses one cast per drop of the hook', () => {
    const state = createState();
    expect(cast(state, 100, 100)).toBe(true);
    expect(state.castsLeft).toBe(CASTS - 1);
  });

  it('cannot cast again while the hook is still dropping', () => {
    const state = createState();
    cast(state, 100, 100);
    expect(cast(state, 100, 100)).toBe(false);
    expect(state.castsLeft).toBe(CASTS - 1);
  });

  it('scores the number on the duck the hook lands on', () => {
    const state = createState();
    const duck = state.ducks[3];
    state.ducks = [duck];
    const landing = { ...duck, angle: duck.angle + DUCK_SPEED * CAST_TIME };
    const { x, y } = duckPosition(landing);
    cast(state, x, y);
    step(state, CAST_TIME);
    expect(state.score).toBe(duck.value);
    expect(state.cast).toBeNull();
    expect(duck.away).toBe(RETURN_TIME);
  });

  it('scores nothing when the hook lands on open water', () => {
    const state = createState();
    cast(state, 400, 280);
    step(state, CAST_TIME);
    expect(state.score).toBe(0);
    expect(state.cast).toBeNull();
  });

  it('only catches a duck within reach of the hook', () => {
    const state = createState();
    const { x, y } = duckPosition(state.ducks[0]);
    expect(duckAt(state, x + CATCH_RADIUS - 1, y)).toBe(state.ducks[0]);
    expect(duckAt(state, x + CATCH_RADIUS + 1, y)).toBeUndefined();
  });

  it('cannot catch a duck that is out of the stream', () => {
    const state = createState();
    state.ducks[0].away = RETURN_TIME;
    const { x, y } = duckPosition(state.ducks[0]);
    expect(duckAt(state, x, y)).toBeUndefined();
  });

  it('ends the round once the last cast has landed', () => {
    const state = createState();
    state.castsLeft = 1;
    cast(state, 400, 280);
    step(state, CAST_TIME / 2);
    expect(state.phase).toBe('playing');
    step(state, CAST_TIME);
    expect(state.phase).toBe('over');
    expect(cast(state, 400, 280)).toBe(false);
  });
});

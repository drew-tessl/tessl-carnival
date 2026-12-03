import { describe, expect, it } from 'vitest';
import {
  FLIGHT_TIME,
  RINGS_PER_ROUND,
  SWAY,
  THROWER,
  bottleAt,
  createState,
  step,
  swayAt,
  throwRing,
} from './game';

describe('ring toss', () => {
  it('starts with a full set of rings, a grid of bottles and no score', () => {
    const state = createState();
    expect(state.ringsLeft).toBe(RINGS_PER_ROUND);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(state.bottles).toHaveLength(15);
    expect(state.bottles.every((b) => !b.ringed)).toBe(true);
  });

  it('uses one ring per throw', () => {
    const state = createState();
    expect(throwRing(state, 400, 200)).toBe(true);
    expect(state.ringsLeft).toBe(RINGS_PER_ROUND - 1);
    expect(state.rings).toHaveLength(1);
  });

  it('cannot throw once the rings run out', () => {
    const state = createState();
    state.ringsLeft = 0;
    expect(throwRing(state, 400, 200)).toBe(false);
    expect(state.rings).toHaveLength(0);
  });

  it('never throws a ring behind the thrower', () => {
    const state = createState();
    throwRing(state, 400, THROWER.y + 100);
    expect(state.rings[0].toY).toBeLessThan(THROWER.y);
  });

  it('pushes the ring sideways by the sway, never further than SWAY', () => {
    const state = createState();
    state.time = 0.7;
    throwRing(state, 400, 200);
    expect(state.rings[0].toX).toBeCloseTo(400 + swayAt(0.7));
    for (let t = 0; t < 10; t += 0.1) expect(Math.abs(swayAt(t))).toBeLessThanOrEqual(SWAY);
  });

  it('scores a ring that lands on a bottle neck once it has flown', () => {
    const state = createState();
    const bottle = state.bottles[0];
    // At time 0 the sway is 0, so the ring lands where it is aimed.
    throwRing(state, bottle.x, bottle.y);
    step(state, FLIGHT_TIME / 2);
    expect(state.score).toBe(0);
    step(state, FLIGHT_TIME / 2);
    expect(state.score).toBe(bottle.points);
    expect(bottle.ringed).toBe(true);
    expect(state.rings).toHaveLength(0);
  });

  it('scores nothing for a ring that misses every bottle', () => {
    const state = createState();
    throwRing(state, 20, 400);
    step(state, FLIGHT_TIME);
    expect(state.score).toBe(0);
    expect(state.misses).toHaveLength(1);
  });

  it('scores a ringed bottle only once', () => {
    const state = createState();
    const bottle = state.bottles[0];
    bottle.ringed = true;
    expect(bottleAt(state, bottle.x, bottle.y)).toBeUndefined();
  });

  it('scores bottles further back higher than those in front', () => {
    const state = createState();
    const back = state.bottles.reduce((a, b) => (b.y < a.y ? b : a));
    const front = state.bottles.reduce((a, b) => (b.y > a.y ? b : a));
    expect(back.points).toBeGreaterThan(front.points);
  });

  it('ends the round when the rings run out and the last ring has landed', () => {
    const state = createState();
    state.ringsLeft = 1;
    throwRing(state, 400, 200);
    step(state, FLIGHT_TIME / 2);
    expect(state.phase).toBe('playing');
    step(state, FLIGHT_TIME / 2);
    expect(state.phase).toBe('over');
  });
});

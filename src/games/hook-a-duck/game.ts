import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const CASTS = 10;
/** Seconds the hook takes to drop from the rod to the water. */
export const CAST_TIME = 0.5;
/** How close, in pixels, the hook must land to a duck to catch it. */
export const CATCH_RADIUS = 30;
/** Seconds a caught duck stays out of the stream before it floats back. */
export const RETURN_TIME = 2;
/** Radians per second the ducks travel round the stream. */
export const DUCK_SPEED = 0.6;
export const STREAM = { x: WIDTH / 2, y: 280, rx: 300, ry: 130 } as const;
/** The number on each duck's base, in order round the stream. */
export const DUCK_VALUES = [10, 20, 10, 50, 10, 20, 10, 100, 20, 10] as const;
const HOOK_RAISED = 60;

export interface Duck {
  /** Where the duck is round the stream, in radians. */
  angle: number;
  value: number;
  /** Seconds until a caught duck is back in the stream; 0 while floating. */
  away: number;
}

export interface Cast {
  x: number;
  y: number;
  /** Seconds since the hook started to drop. */
  time: number;
}

export interface Catch {
  x: number;
  y: number;
  value: number;
  age: number;
}

export interface HookADuckState {
  ducks: Duck[];
  cast: Cast | null;
  catches: Catch[];
  castsLeft: number;
  score: number;
  phase: 'playing' | 'over';
}

export function createState(): HookADuckState {
  const ducks = DUCK_VALUES.map((value, i) => ({
    angle: (i / DUCK_VALUES.length) * Math.PI * 2,
    value,
    away: 0,
  }));
  return { ducks, cast: null, catches: [], castsLeft: CASTS, score: 0, phase: 'playing' };
}

export function duckPosition(duck: Duck): { x: number; y: number } {
  return {
    x: STREAM.x + Math.cos(duck.angle) * STREAM.rx,
    y: STREAM.y + Math.sin(duck.angle) * STREAM.ry,
  };
}

/** The floating duck nearest the point, if one is within reach of the hook. */
export function duckAt(state: HookADuckState, x: number, y: number): Duck | undefined {
  let nearest: Duck | undefined;
  let nearestDistance = CATCH_RADIUS;
  for (const duck of state.ducks) {
    if (duck.away > 0) continue;
    const pos = duckPosition(duck);
    const distance = Math.hypot(pos.x - x, pos.y - y);
    if (distance <= nearestDistance) {
      nearest = duck;
      nearestDistance = distance;
    }
  }
  return nearest;
}

/** Lowers the hook towards a point. Returns false if the hook can't drop now. */
export function cast(state: HookADuckState, x: number, y: number): boolean {
  if (state.phase !== 'playing' || state.castsLeft === 0 || state.cast) return false;
  state.cast = { x, y, time: 0 };
  state.castsLeft -= 1;
  return true;
}

/** Advances the game by `dt` seconds. */
export function step(state: HookADuckState, dt: number): void {
  for (const duck of state.ducks) {
    duck.angle = (duck.angle + DUCK_SPEED * dt) % (Math.PI * 2);
    duck.away = Math.max(0, duck.away - dt);
  }

  if (state.cast) {
    state.cast.time += dt;
    if (state.cast.time >= CAST_TIME) {
      const duck = duckAt(state, state.cast.x, state.cast.y);
      if (duck) {
        state.score += duck.value;
        state.catches.push({ ...duckPosition(duck), value: duck.value, age: 0 });
        duck.away = RETURN_TIME;
      }
      state.cast = null;
    }
  }

  for (const caught of state.catches) caught.age += dt;
  state.catches = state.catches.filter((c) => c.age < 1);

  if (state.castsLeft === 0 && !state.cast) state.phase = 'over';
}

function draw(ctx: CanvasRenderingContext2D, state: HookADuckState, aim: { x: number; y: number }) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  // The stream: a ring of water inside a wooden trough.
  ctx.lineWidth = 70;
  ctx.strokeStyle = colors.wood;
  ctx.beginPath();
  ctx.ellipse(STREAM.x, STREAM.y, STREAM.rx, STREAM.ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 56;
  ctx.strokeStyle = colors.water;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = canvasFont('small', 'bold');
  for (const duck of state.ducks) {
    if (duck.away > 0) continue;
    const { x, y } = duckPosition(duck);
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.ellipse(x, y, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 10, y - 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.stripeA;
    ctx.fillRect(x + 16, y - 13, 7, 4);
    ctx.fillStyle = colors.background;
    ctx.fillText(String(duck.value), x - 2, y + 5);
  }

  // Rod and line, with the hook dropping during a cast.
  const hookX = state.cast ? state.cast.x : aim.x;
  const targetY = state.cast ? state.cast.y : aim.y;
  const drop = state.cast ? Math.min(state.cast.time / CAST_TIME, 1) : 0;
  const hookY = targetY - HOOK_RAISED * (1 - drop);
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hookX - 120, 40);
  ctx.lineTo(hookX, 50);
  ctx.stroke();
  ctx.strokeStyle = colors.muted;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hookX, 50);
  ctx.lineTo(hookX, hookY);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(hookX - 5, hookY, 5, 0, Math.PI);
  ctx.stroke();

  ctx.fillStyle = colors.accent;
  ctx.font = canvasFont('body', 'bold');
  for (const caught of state.catches) {
    ctx.globalAlpha = 1 - caught.age;
    ctx.fillText(`+${caught.value}`, caught.x, caught.y - 30 - caught.age * 40);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Casts ${state.castsLeft}/${CASTS}`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Out of casts! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const hookADuck: CarnivalGame = {
  id: 'hook-a-duck',
  name: 'Hook a Duck',
  description: 'Hook the rubber ducks as they float by. The number on each duck is its score.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;
    const aim = { x: WIDTH / 2, y: STREAM.y + STREAM.ry };

    const toCanvas = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * WIDTH,
        y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
      };
    };
    const onMove = (event: PointerEvent) => Object.assign(aim, toCanvas(event));
    const onDown = (event: PointerEvent) => {
      Object.assign(aim, toCanvas(event));
      if (state.phase === 'over') {
        state = createState();
        scoreRecorded = false;
      } else {
        cast(state, aim.x, aim.y);
      }
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't teleport everything.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      step(state, dt);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(hookADuck.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state, aim);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
    };
  },
};

export default hookADuck;

import type { Game, GameDef, Input, Theme } from "./engine";
import type { Sfx } from "./sfx";

type Pt = { x: number; y: number };

const DIRS: Record<string, Pt> = {
  ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 },
};
const TICK_START = 0.17, TICK_MIN = 0.06, TICK_STEP = 0.006;

const toward = (dx: number, dy: number): Pt =>
  Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) || 1 };

class Snake implements Game {
  score = 0;
  over = false;
  sfx?: Sfx;
  W = 0; H = 0; cell = 16; cols = 0; rows = 0; ox = 0; oy = 0;
  snake: Pt[] = [];
  dir: Pt = { x: 1, y: 0 };
  queue: Pt[] = [];
  food: Pt = { x: 0, y: 0 };
  tick = TICK_START; acc = 0; t = 0; eaten = 0;
  prevKeys = new Set<string>();
  swipe: { x: number; y: number; used: boolean } | null = null;

  resize(W: number, H: number) {
    this.W = W; this.H = H;
    this.cell = Math.max(12, Math.min(20, Math.floor(H / 14)));
    this.cols = Math.floor(W / this.cell);
    this.rows = Math.floor(H / this.cell);
    this.ox = (W - this.cols * this.cell) / 2;
    this.oy = (H - this.rows * this.cell) / 2;
    const mx = Math.floor(this.cols / 2), my = Math.floor(this.rows / 2);
    this.snake = [{ x: mx, y: my }, { x: mx - 1, y: my }, { x: mx - 2, y: my }];
    this.placeFood();
  }

  /** keep food out from under the Games button (top-left) and the HUD (top-right) */
  blocked(p: Pt) {
    return p.y < 3 && (p.x < Math.ceil(150 / this.cell) || p.x >= this.cols - Math.ceil(170 / this.cell));
  }

  placeFood() {
    for (let n = 0; n < 500; n++) {
      const p = { x: Math.floor(Math.random() * this.cols), y: Math.floor(Math.random() * this.rows) };
      if (!this.blocked(p) && !this.snake.some((s) => s.x === p.x && s.y === p.y)) { this.food = p; return; }
    }
  }

  /** queue a turn; up to two buffered so quick double-taps (e.g. ↑ then ←) both land */
  turn(d: Pt) {
    const last = this.queue[this.queue.length - 1] ?? this.dir;
    if ((d.x === last.x && d.y === last.y) || (d.x === -last.x && d.y === -last.y)) return;
    if (this.queue.length < 2) { this.queue.push(d); this.sfx?.("turn"); }
  }

  input(i: Input) {
    for (const k of i.keys) if (!this.prevKeys.has(k) && DIRS[k]) this.turn(DIRS[k]);
    this.prevKeys = new Set(i.keys);

    // swipe: once the finger travels far enough, steer that way
    if (i.down) {
      // only a fresh press counts — not the tap that dismissed the how-to card
      if (!this.swipe && i.tapped) this.swipe = { x: i.px, y: i.py, used: false };
      if (!this.swipe) return;
      const dx = i.px - this.swipe.x, dy = i.py - this.swipe.y;
      if (!this.swipe.used && Math.hypot(dx, dy) > 24) { this.turn(toward(dx, dy)); this.swipe.used = true; }
    } else if (this.swipe) {
      // a plain tap (no swipe) aims at the tapped spot relative to the head
      if (!this.swipe.used) {
        const h = this.snake[0];
        const cx = this.ox + (h.x + 0.5) * this.cell, cy = this.oy + (h.y + 0.5) * this.cell;
        const dx = this.swipe.x - cx, dy = this.swipe.y - cy;
        const d = this.queue[this.queue.length - 1] ?? this.dir;
        // only the perpendicular axis makes sense as a turn
        this.turn(d.x !== 0 ? { x: 0, y: Math.sign(dy) || 1 } : { x: Math.sign(dx) || 1, y: 0 });
      }
      this.swipe = null;
    }
  }

  update(dt: number, i: Input) {
    this.t += dt;
    this.input(i);
    this.acc += dt;
    while (this.acc >= this.tick && !this.over) {
      this.acc -= this.tick;
      this.step();
    }
  }

  step() {
    if (this.queue.length) this.dir = this.queue.shift()!;
    const h = this.snake[0], head = { x: h.x + this.dir.x, y: h.y + this.dir.y };
    const tailMoves = !(head.x === this.food.x && head.y === this.food.y);
    const body = tailMoves ? this.snake.slice(0, -1) : this.snake;
    if (head.x < 0 || head.y < 0 || head.x >= this.cols || head.y >= this.rows || body.some((s) => s.x === head.x && s.y === head.y)) {
      this.over = true;
      this.sfx?.("hit");
      return;
    }
    this.snake.unshift(head);
    if (tailMoves) { this.snake.pop(); return; }
    this.eaten++;
    this.score += 10;
    this.tick = Math.max(TICK_MIN, this.tick - TICK_STEP);
    this.sfx?.(this.eaten % 10 === 0 ? "level" : "eat");
    this.placeFood();
  }

  draw(ctx: CanvasRenderingContext2D, _W: number, _H: number, th: Theme) {
    const { cell, ox, oy } = this;
    ctx.fillStyle = th.c(0.06);
    for (let x = 0; x < this.cols; x++) for (let y = 0; y < this.rows; y++) ctx.fillRect(ox + x * cell + cell / 2 - 0.5, oy + y * cell + cell / 2 - 0.5, 1, 1);

    const pulse = 1 + Math.sin(this.t * 6) * 0.08;
    ctx.fillStyle = th.c(0.9);
    ctx.beginPath();
    ctx.arc(ox + (this.food.x + 0.5) * cell, oy + (this.food.y + 0.5) * cell, (cell / 2 - 3) * pulse, 0, Math.PI * 2);
    ctx.fill();

    this.snake.forEach((s, n) => {
      ctx.fillStyle = th.c(n === 0 ? 0.92 : Math.max(0.2, (1 - n / this.snake.length) * 0.7));
      ctx.beginPath();
      ctx.roundRect(ox + s.x * cell + 1, oy + s.y * cell + 1, cell - 2, cell - 2, n === 0 ? 4 : 2);
      ctx.fill();
    });
  }
}

const def: GameDef = {
  id: "snake",
  title: "Snake",
  hint: "arrows · WASD · swipe",
  touchHint: "swipe to turn",
  touchInstructions: [
    "swipe to turn, or tap beside the head",
    "each bite +10, gets faster",
  ],
  instructions: [
    "↑ ↓ ← → · W A S D = turn",
    "touch: swipe, or tap beside the head",
    "each bite +10, gets faster",
  ],
  create: () => new Snake(),
};
export default def;

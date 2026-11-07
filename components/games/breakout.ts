import { clamp, lives, rand, type Game, type GameDef, type Input, type Theme } from "./engine";
import type { Sfx } from "./sfx";

const LIVES = 3;

class Breakout implements Game {
  score = 0;
  over = false;
  sfx?: Sfx;
  lives = LIVES;
  level = 1;
  W = 0; H = 0;
  px = 0; pw = 0; ph = 0; py = 0;
  bx = 0; by = 0; vx = 0; vy = 0; r = 0; speed = 0; wait = 0;
  /** bricks start below the Games button so none hide under it */
  cols = 0; rows = 4; bw = 0; bh = 0; top = 44;
  bricks: boolean[] = [];

  get hud() { return lives(this.lives, LIVES); }

  resize(W: number, H: number) {
    this.W = W; this.H = H;
    this.pw = Math.max(48, W * 0.12);
    this.ph = Math.max(5, H * 0.035);
    this.py = H - this.ph - 6;
    this.px = W / 2;
    this.r = Math.max(3, H * 0.025);
    this.cols = Math.max(6, Math.floor(W / 60));
    this.bw = (W - 16) / this.cols;
    this.bh = Math.max(8, Math.min(H * 0.065, (H * 0.45 - this.top) / this.rows));
    this.speed = H * 1.0;
    this.fill();
    this.stick();
  }

  fill() { this.bricks = new Array(this.cols * this.rows).fill(true); }
  stick() { this.bx = this.px; this.by = this.py - this.r - 1; this.vx = this.vy = 0; this.wait = 0.8; }

  brickAt(): number {
    for (let n = 0; n < this.bricks.length; n++) {
      if (!this.bricks[n]) continue;
      const x = 8 + (n % this.cols) * this.bw, y = this.top + Math.floor(n / this.cols) * this.bh;
      const cx = clamp(this.bx, x, x + this.bw), cy = clamp(this.by, y, y + this.bh);
      if (Math.hypot(this.bx - cx, this.by - cy) < this.r) return n;
    }
    return -1;
  }

  /** top rows are worth more: 40 / 30 / 20 / 10 */
  smash(n: number) {
    const row = Math.floor(n / this.cols);
    this.bricks[n] = false;
    this.score += (this.rows - row) * 10;
    this.sfx?.("brick", this.rows - row);
  }

  update(dt: number, i: Input) {
    const { W, pw } = this;
    if (i.moved) this.px = i.px;
    if (i.keys.has("ArrowLeft") || i.keys.has("a")) this.px -= W * 0.9 * dt;
    if (i.keys.has("ArrowRight") || i.keys.has("d")) this.px += W * 0.9 * dt;
    this.px = clamp(this.px, pw / 2, W - pw / 2);

    if (this.wait > 0) {
      this.wait -= dt;
      this.bx = this.px;
      this.by = this.py - this.r - 1;
      if (this.wait <= 0) {
        const a = -Math.PI / 2 + rand(-0.4, 0.4);
        this.vx = Math.cos(a) * this.speed;
        this.vy = Math.sin(a) * this.speed;
      }
      return;
    }

    this.bx += this.vx * dt;
    if (this.bx < this.r) { this.bx = this.r; this.vx = Math.abs(this.vx); this.sfx?.("wall"); }
    if (this.bx > W - this.r) { this.bx = W - this.r; this.vx = -Math.abs(this.vx); this.sfx?.("wall"); }
    let n = this.brickAt();
    if (n >= 0) { this.smash(n); this.vx = -this.vx; this.bx += this.vx * dt; }

    this.by += this.vy * dt;
    if (this.by < this.r) { this.by = this.r; this.vy = Math.abs(this.vy); this.sfx?.("wall"); }
    n = this.brickAt();
    if (n >= 0) { this.smash(n); this.vy = -this.vy; this.by += this.vy * dt; }

    if (this.vy > 0 && this.by + this.r >= this.py && this.by - this.r <= this.py + this.ph && Math.abs(this.bx - this.px) <= pw / 2 + this.r) {
      const t = clamp((this.bx - this.px) / (pw / 2), -1, 1);
      const a = -Math.PI / 2 + t * 1.0;
      // each return gets a touch quicker, capped so it stays playable
      const sp = Math.min(this.H * 1.8, Math.hypot(this.vx, this.vy) * 1.015);
      this.vx = Math.cos(a) * sp;
      this.vy = Math.sin(a) * sp;
      this.by = this.py - this.r;
      this.sfx?.("paddle");
    }

    if (this.by > this.H + this.r) {
      this.lives--;
      if (this.lives <= 0) { this.over = true; this.sfx?.("hit"); }
      else { this.sfx?.("life"); this.stick(); }
    }
    if (!this.bricks.some(Boolean)) {
      this.score += 100 * this.level;
      this.level++;
      this.speed *= 1.08;
      this.sfx?.("level");
      this.fill();
      this.stick();
    }
  }

  draw(ctx: CanvasRenderingContext2D, _W: number, _H: number, t: Theme) {
    this.bricks.forEach((alive, n) => {
      if (!alive) return;
      const row = Math.floor(n / this.cols);
      ctx.fillStyle = t.c(0.78 - row * 0.15);
      ctx.fillRect(8 + (n % this.cols) * this.bw + 1, this.top + row * this.bh + 1, this.bw - 2, this.bh - 2);
    });
    ctx.fillStyle = t.c(0.85);
    ctx.beginPath();
    ctx.roundRect(this.px - this.pw / 2, this.py, this.pw, this.ph, 3);
    ctx.fill();
    ctx.fillStyle = t.c(0.95);
    ctx.beginPath();
    ctx.arc(this.bx, this.by, this.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

const def: GameDef = {
  id: "breakout",
  title: "Breakout",
  hint: "mouse · touch · ← → A D",
  touchHint: "drag to move the paddle",
  touchInstructions: [
    "drag anywhere to move the paddle",
    "top rows score more · 3 lives",
  ],
  instructions: [
    "move paddle: mouse · finger · ← → A D",
    "top rows score more  ·  3 lives",
  ],
  create: () => new Breakout(),
};
export default def;

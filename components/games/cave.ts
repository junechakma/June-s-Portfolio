import { clamp, rand, type Game, type GameDef, type Input, type Theme } from "./engine";
import type { Sfx } from "./sfx";

type Seg = { top: number; bot: number };
type Block = { x: number; y: number; w: number; h: number };
type Orb = { x: number; y: number; got: boolean };

/** Hold to climb, let go to drop. The cave narrows and twists the further you go. */
class Cave implements Game {
  score = 0;
  over = false;
  sfx?: Sfx;
  W = 0; H = 0; segW = 0; off = 0;
  px = 0; py = 0; vy = 0; r = 0;
  t = 0; dist = 0; bonus = 0; thrustT = 0;
  c = 0; cv = 0;
  segs: Seg[] = [];
  blocks: Block[] = [];
  orbs: Orb[] = [];
  nextBlock = 0; nextOrb = 0;
  trail: number[] = [];

  get speed() { return Math.min(this.W * 0.7, this.W * 0.33 + this.t * this.W * 0.006); }
  get gap() { return Math.max(this.H * 0.36, this.H * 0.8 - this.dist / this.W * this.H * 0.025); }

  resize(W: number, H: number) {
    this.W = W; this.H = H;
    this.segW = Math.max(8, W / 48);
    this.r = Math.max(3, H * 0.028);
    this.px = W * 0.2;
    this.py = H / 2;
    this.c = H / 2;
    this.segs = [];
    for (let n = 0; n < Math.ceil(W / this.segW) + 3; n++) this.segs.push(this.gen());
    this.nextBlock = W * 0.9;
    this.nextOrb = W * 0.5;
  }

  /** next wall column: centre wanders with momentum, bounces off the edges */
  gen(): Seg {
    const { H } = this, g = this.gap;
    this.cv = clamp(this.cv + rand(-1, 1) * H * 0.012, -H * 0.03, H * 0.03);
    this.c += this.cv;
    const lo = g / 2 + 4, hi = H - g / 2 - 4;
    if (this.c < lo) { this.c = lo; this.cv = Math.abs(this.cv); }
    if (this.c > hi) { this.c = hi; this.cv = -Math.abs(this.cv); }
    return { top: this.c - g / 2, bot: this.c + g / 2 };
  }

  /** wall heights at screen x, interpolated between columns */
  wallsAt(x: number) {
    const f = (x + this.off) / this.segW, k = Math.floor(f), m = f - k;
    const a = this.segs[k] ?? this.segs[0], b = this.segs[k + 1] ?? a;
    return { top: a.top + (b.top - a.top) * m, bot: a.bot + (b.bot - a.bot) * m };
  }

  update(dt: number, i: Input) {
    const { H, W } = this;
    this.t += dt;
    const sp = this.speed;
    const hold = i.down || i.keys.has(" ") || i.keys.has("ArrowUp") || i.keys.has("w");

    this.vy = clamp(this.vy + (hold ? -H * 2.4 : H * 2.1) * dt, -H * 1.05, H * 1.05);
    this.py += this.vy * dt;
    if (hold) {
      this.thrustT -= dt;
      if (this.thrustT <= 0) { this.sfx?.("thrust"); this.thrustT = 0.11; }
    }

    this.dist += sp * dt;
    this.off += sp * dt;
    while (this.off >= this.segW) { this.off -= this.segW; this.segs.shift(); this.segs.push(this.gen()); }

    const last = this.segs[this.segs.length - 1], edge = (this.segs.length - 1) * this.segW - this.off;
    this.nextBlock -= sp * dt;
    if (this.nextBlock <= 0 && this.t > 3) {
      const g = last.bot - last.top, h = g * rand(0.22, 0.32);
      this.blocks.push({ x: edge, y: last.top + rand(0.05, 0.95) * (g - h), w: this.segW * 1.3, h });
      this.nextBlock = W * rand(0.45, 0.85) * (1 - Math.min(0.4, this.t / 200));
    }
    this.nextOrb -= sp * dt;
    if (this.nextOrb <= 0) {
      this.orbs.push({ x: edge, y: (last.top + last.bot) / 2 + rand(-0.25, 0.25) * (last.bot - last.top), got: false });
      this.nextOrb = W * rand(0.9, 1.6);
    }
    for (const b of this.blocks) b.x -= sp * dt;
    for (const o of this.orbs) o.x -= sp * dt;
    this.blocks = this.blocks.filter((b) => b.x + b.w > -10);
    this.orbs = this.orbs.filter((o) => o.x > -10 && !o.got);

    this.trail.unshift(this.py);
    if (this.trail.length > 24) this.trail.pop();

    for (const o of this.orbs) {
      if (Math.hypot(o.x - this.px, o.y - this.py) < this.r * 2.6) { o.got = true; this.bonus += 50; this.sfx?.("collect"); }
    }
    const prev = this.score;
    this.score = Math.floor(this.dist / (W * 0.033)) + this.bonus;
    if (Math.floor(this.score / 250) > Math.floor(prev / 250)) this.sfx?.("point");

    // hitbox a bit smaller than the sprite: near-misses feel fair
    const r = this.r * 0.8, { px, py } = this, w = this.wallsAt(px);
    let dead = py - r < w.top || py + r > w.bot;
    for (const b of this.blocks) {
      const cx = clamp(px, b.x, b.x + b.w), cy = clamp(py, b.y, b.y + b.h);
      if (Math.hypot(px - cx, py - cy) < r) dead = true;
    }
    if (dead) { this.over = true; this.sfx?.("explode"); }
  }

  draw(ctx: CanvasRenderingContext2D, W: number, H: number, th: Theme) {
    const { segW, off } = this;
    // walls
    ctx.fillStyle = th.c(0.22);
    ctx.beginPath();
    ctx.moveTo(-off, 0);
    this.segs.forEach((s, k) => ctx.lineTo(k * segW - off, s.top));
    ctx.lineTo((this.segs.length - 1) * segW - off, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-off, H);
    this.segs.forEach((s, k) => ctx.lineTo(k * segW - off, s.bot));
    ctx.lineTo((this.segs.length - 1) * segW - off, H);
    ctx.closePath();
    ctx.fill();
    // wall edge highlight
    ctx.strokeStyle = th.c(0.45);
    ctx.lineWidth = 1;
    for (const key of ["top", "bot"] as const) {
      ctx.beginPath();
      this.segs.forEach((s, k) => (k ? ctx.lineTo(k * segW - off, s[key]) : ctx.moveTo(-off, s[key])));
      ctx.stroke();
    }

    ctx.fillStyle = th.c(0.6);
    for (const b of this.blocks) { ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 2); ctx.fill(); }

    ctx.strokeStyle = th.c(0.8);
    ctx.lineWidth = 1.5;
    for (const o of this.orbs) {
      const rr = this.r * (0.7 + Math.sin(this.t * 6 + o.x * 0.05) * 0.12);
      ctx.beginPath();
      ctx.arc(o.x, o.y, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = th.c(0.5);
      ctx.fillRect(o.x - 1, o.y - 1, 2, 2);
    }

    // smoke trail, spaced by scroll speed
    const step = this.speed / 60;
    this.trail.forEach((y, k) => {
      if (k % 2) return;
      ctx.fillStyle = th.c(0.35 * (1 - k / this.trail.length));
      ctx.fillRect(this.px - this.r - k * step, y - 1, 2, 2);
    });

    // little ship, nose tilts with vertical speed
    const tilt = clamp(this.vy / (H * 1.05), -1, 1) * 0.5, s = this.r * 1.3;
    ctx.save();
    ctx.translate(this.px, this.py);
    ctx.rotate(tilt);
    ctx.fillStyle = th.c(0.95);
    ctx.beginPath();
    ctx.moveTo(s, 0);
    ctx.lineTo(-s * 0.8, s * 0.7);
    ctx.lineTo(-s * 0.4, 0);
    ctx.lineTo(-s * 0.8, -s * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    void W;
  }
}

const def: GameDef = {
  id: "cave",
  title: "Cave Flyer",
  hint: "hold to climb · let go to drop",
  touchHint: "hold to climb · let go to drop",
  touchInstructions: [
    "hold finger = climb, let go = drop",
    "dodge walls + blocks, rings +50",
  ],
  instructions: [
    "hold Space · ↑ · finger = climb, let go = drop",
    "dodge walls + blocks, grab rings for +50",
  ],
  create: () => new Cave(),
};
export default def;

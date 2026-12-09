import { type Game, type GameDef, type Input, type Theme } from "./engine";
import type { Sfx } from "./sfx";
import { ERAS, drawEraHud, eraAt, layer, type View } from "./dino-eras";

/** `era` is fixed at spawn, so old-era obstacles scroll out while new ones arrive */
type Obs = { x: number; n: number; bird: boolean; low: boolean; era: number; passed?: boolean };
type Snap = {
  score: number; h: number; vy: number; t: number; dist: number; next: number;
  ducking: boolean; seed: number; obs: Obs[]; dx: number; era: number;
};

class Dino implements Game {
  score = 0;
  over = false;
  auto = false;
  sfx?: Sfx;
  W = 0; H = 0; u = 0; gy = 0; dx = 0;
  h = 0; vy = 0; t = 0; dist = 0; next = 0; ducking = false;
  era = 0;
  obs: Obs[] = [];
  seed = (Math.random() * 2 ** 32) >>> 0;

  /** seeded rng (mulberry32) so a demo can be rewound and replayed identically */
  rnd() {
    let t = (this.seed = (this.seed + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  snapshot(): Snap {
    return {
      score: this.score, h: this.h, vy: this.vy, t: this.t, dist: this.dist, next: this.next,
      ducking: this.ducking, seed: this.seed, obs: this.obs.map((o) => ({ ...o })), dx: this.dx, era: this.era,
    };
  }
  restore(s: unknown) {
    const v = s as Snap;
    Object.assign(this, v, { over: false });
    this.obs = v.obs.map((o) => ({ ...o }));
  }

  resize(W: number, H: number) {
    this.W = W; this.H = H;
    this.u = H * 0.014;
    this.gy = H * 0.8;
    this.dx = W * 0.1;
    this.next = W * 0.6;
  }

  get speed() {
    if (this.auto) return this.W * 0.4; // demo keeps a steady pace
    return Math.min(this.W * 0.75, this.W * 0.4 + this.t * this.W * 0.01);
  }
  get exactScore() { return this.dist / (this.u * 8); }
  get obsW() { return 7 * this.u; }
  get obsH() { return 11 * this.u; }
  /** top of a bird's sprite: high birds are ducked, low ones jumped */
  birdY(o: Obs) { return this.gy - (o.low ? 5.5 : 12.5) * this.u; }
  width(o: Obs) { return o.bird ? 8 * this.u : o.n * this.obsW; }

  /** Demo pilot: jumps cacti, ducks under birds. */
  pilot(sp: number) {
    const front = this.dx + 9 * this.u;
    const o = this.obs.find((ob) => ob.x + this.width(ob) > this.dx);
    let jump = false, duck = false;
    if (o) {
      const d = o.x - front;
      if (o.bird && o.low) jump = d < sp * 0.24 && d > -4 * this.u;
      else if (o.bird) duck = d < sp * 0.55 && o.x + this.width(o) > this.dx - 2 * this.u;
      else jump = d < sp * 0.22 && d > -4 * this.u;
    }
    return { jump, duck };
  }

  update(dt: number, i: Input) {
    const { u, H } = this;
    this.t += dt;
    const sp = this.speed;

    let jump: boolean, duck: boolean;
    if (this.auto) {
      ({ jump, duck } = this.pilot(sp));
    } else {
      duck = i.keys.has("ArrowDown") || i.keys.has("s") || (i.down && i.py > H * 0.55);
      jump = i.tapped && !(i.down && i.py > H * 0.55);
      // ← / → (or A / D) shuffles the dino back and forth
      const k = i.keys, mv = (k.has("ArrowRight") || k.has("d") ? 1 : 0) - (k.has("ArrowLeft") || k.has("a") ? 1 : 0);
      this.dx = Math.min(this.W * 0.55, Math.max(this.W * 0.04, this.dx + mv * this.W * 0.4 * dt));
    }
    if (duck && !this.ducking && this.h === 0) this.sfx?.("duck");
    this.ducking = duck;

    const g = H * 5 * (duck && this.h > 0 ? 3 : 1), v0 = H * 1.9;
    if (jump && !duck && this.h === 0) { this.vy = v0; this.sfx?.("jump"); }
    if (this.h > 0 || this.vy > 0) {
      this.vy -= g * dt;
      this.h += this.vy * dt;
      if (this.h <= 0) { this.h = 0; this.vy = 0; this.sfx?.("land"); }
    }

    this.dist += sp * dt;
    const prev = this.score;
    this.score = Math.floor(this.dist / (u * 8));
    const eraNow = eraAt(this.exactScore).dominant;
    if (eraNow !== this.era) { this.era = eraNow; this.sfx?.("era", eraNow); }
    else if (Math.floor(this.score / 100) > Math.floor(prev / 100)) this.sfx?.("point");
    for (const o of this.obs) {
      o.x -= sp * (o.bird ? 1.1 : 1) * dt;
      // a bird flapping past overhead (or just cleared) gets a whoosh
      if (o.bird && !o.passed && o.x + this.width(o) < this.dx) { o.passed = true; this.sfx?.("whoosh"); }
    }
    this.obs = this.obs.filter((o) => o.x + this.width(o) > -10);
    this.next -= sp * dt;
    if (this.next <= 0) {
      const bird = this.t > 6 && this.rnd() < 0.4;
      const n = !bird && this.rnd() < 0.3 ? 2 : 1;
      const o: Obs = { x: this.W + 10, n, bird, low: bird && this.rnd() < 0.45, era: eraAt(this.exactScore).dominant };
      this.obs.push(o);
      this.next = this.width(o) + sp * (1.0 + this.rnd() * 0.9);
    }

    const duckOn = this.ducking && this.h === 0;
    const hx = this.dx + u, hw = (duckOn ? 11 : 8) * u;
    const hh = (duckOn ? 6.5 : 13) * u, hy = this.gy - this.h - hh;
    for (const o of this.obs) {
      if (o.bird) {
        const bx = o.x + u, bw = 6 * u, by = this.birdY(o), bh = 5 * u;
        if (hx < bx + bw && hx + hw > bx && hy < by + bh && hy + hh > by) { this.over = true; this.sfx?.("hit"); return; }
      } else {
        const ox = o.x + u, ow = o.n * this.obsW - 2 * u, oy = this.gy - this.obsH;
        if (hx < ox + ow && hx + hw > ox && hy < oy + this.obsH && hy + hh > oy + u) { this.over = true; this.sfx?.("hit"); return; }
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, W: number, H: number, th: Theme) {
    const { u, gy, dx } = this;
    const v: View = { ctx, W, H, gy, u, dist: this.dist, t: this.t, th };
    const score = this.exactScore;
    const { a, b, f } = eraAt(score);

    // background scenery + ground, crossfading between eras
    layer(ctx, 1 - f, () => ERAS[a].scene(v));
    layer(ctx, f, () => ERAS[b].scene(v));
    ctx.fillStyle = th.c(0.35);
    ctx.fillRect(0, gy, W, 1);
    layer(ctx, 1 - f, () => ERAS[a].ground(v));
    layer(ctx, f, () => ERAS[b].ground(v));

    ctx.fillStyle = th.c(0.85);
    const step = this.h > 0 ? 0 : Math.floor(this.t * 10) % 2;
    if (this.ducking && this.h === 0) {
      ctx.fillRect(dx + 7 * u, gy - 6.5 * u, 6 * u, 4.5 * u);
      ctx.clearRect(dx + 11 * u, gy - 5.5 * u, u, u);
      ctx.fillRect(dx, gy - 5.5 * u, 8 * u, 3.5 * u);
      ctx.fillRect(dx - u, gy - 5 * u, u, 2 * u);
      ctx.fillRect(dx + u, gy - 2 * u, 2 * u, step ? 2 * u : u);
      ctx.fillRect(dx + 5 * u, gy - 2 * u, 2 * u, step ? u : 2 * u);
    } else {
      const top = gy - this.h - 13 * u;
      ctx.fillRect(dx + 4 * u, top, 6 * u, 5 * u);
      ctx.clearRect(dx + 8 * u, top + u, u, u);
      ctx.fillRect(dx, top + 5 * u, 8 * u, 5 * u);
      ctx.fillRect(dx - u, top + 5 * u, u, 2 * u);
      ctx.fillRect(dx + 6 * u, top + 6 * u, 3 * u, u);
      ctx.fillRect(dx + u, top + 10 * u, 2 * u, step ? 2 * u : 3 * u);
      ctx.fillRect(dx + 5 * u, top + 10 * u, 2 * u, step ? 3 * u : 2 * u);
    }

    for (const o of this.obs) {
      const era = ERAS[o.era ?? 0];
      if (o.bird) { era.flyer(v, o.x, this.birdY(o)); continue; }
      for (let c = 0; c < o.n; c++) era.obstacle(v, o.x + c * this.obsW, gy - this.obsH);
    }

    drawEraHud(v, score);
  }
}

const def: GameDef = {
  id: "dino",
  title: "Dino Run",
  hint: "↑ jump  ·  ↓ duck  ·  ← → move",
  touchHint: "tap to jump · hold bottom half to duck",
  touchInstructions: [
    "tap = jump (cacti, low birds)",
    "hold the bottom half = duck (high birds)",
  ],
  attract: true,
  instructions: [
    "↑ · Space · tap = jump (cacti, low birds)",
    "↓ · hold lower half of the cover = duck (high birds)",
    "← → · A D = run back and forth",
  ],
  create: () => new Dino(),
};
export default def;

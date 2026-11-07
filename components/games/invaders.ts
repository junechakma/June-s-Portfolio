import { clamp, lives, type Game, type GameDef, type Input, type Theme } from "./engine";
import type { Sfx } from "./sfx";

const SPRITES = [
  ["00111100", "01111110", "11011011", "11111111", "00100100", "01000010"],
  ["00111100", "01111110", "11011011", "11111111", "01011010", "10000001"],
];
const LIVES = 3;
type Alien = { x: number; y: number; row: number; alive: boolean };
type Shot = { x: number; y: number };
type Boom = { x: number; y: number; t: number };

class Invaders implements Game {
  score = 0;
  over = false;
  sfx?: Sfx;
  lives = LIVES;
  W = 0; H = 0; cell = 0; iw = 0; ih = 0; shipW = 0; shipH = 0; sy = 0;
  sx = 0; wave = 1; dir = 1; t = 0; fire = 0; efire = 1;
  /** classic stepped march: one hop per beat, beat speeds up as the swarm thins */
  beat = 0; beatN = 0; frame = 0;
  hurt = 0;
  aliens: Alien[] = [];
  shots: Shot[] = [];
  bombs: Shot[] = [];
  booms: Boom[] = [];
  cols = 8; rows = 3;

  get hud() { return `W${this.wave} ${lives(this.lives, LIVES)}`; }

  resize(W: number, H: number) {
    this.W = W; this.H = H;
    this.cell = Math.max(1.5, Math.min(H * 0.01, W / 90));
    this.iw = 8 * this.cell; this.ih = 6 * this.cell;
    this.shipW = this.iw * 1.1; this.shipH = this.ih * 0.8;
    this.sy = H - this.shipH - 6;
    this.sx = W / 2;
    this.spawn();
  }

  spawn() {
    const gapX = this.iw * 0.7, gapY = this.ih * 0.6;
    const total = this.cols * this.iw + (this.cols - 1) * gapX;
    const ox = (this.W - total) / 2;
    this.aliens = [];
    for (let r = 0; r < this.rows; r++)
      for (let c = 0; c < this.cols; c++)
        this.aliens.push({ x: ox + c * (this.iw + gapX), y: 42 + r * (this.ih + gapY), row: r, alive: true });
    this.dir = 1;
    this.shots = [];
    this.bombs = [];
    this.beat = 0.6;
  }

  march(alive: Alien[]) {
    const step = this.iw * 0.3 * this.dir;
    const hitsEdge = alive.some((a) => a.x + step < 4 || a.x + this.iw + step > this.W - 4);
    if (hitsEdge) {
      this.dir = -this.dir;
      for (const a of alive) a.y += this.ih * 0.6;
    } else {
      for (const a of alive) a.x += step;
    }
    this.frame ^= 1;
    this.sfx?.("march", this.beatN++);
  }

  update(dt: number, i: Input) {
    const { W, H } = this;
    this.t += dt;
    this.hurt = Math.max(0, this.hurt - dt);
    for (const b of this.booms) b.t += dt;
    this.booms = this.booms.filter((b) => b.t < 0.3);

    if (i.moved) this.sx = i.px;
    if (i.keys.has("ArrowLeft") || i.keys.has("a")) this.sx -= W * 0.7 * dt;
    if (i.keys.has("ArrowRight") || i.keys.has("d")) this.sx += W * 0.7 * dt;
    this.sx = clamp(this.sx, this.shipW / 2, W - this.shipW / 2);

    this.fire -= dt;
    if (this.fire <= 0 && this.hurt <= 0) { this.shots.push({ x: this.sx, y: this.sy }); this.fire = 0.42; this.sfx?.("shoot"); }
    for (const s of this.shots) s.y -= H * 1.4 * dt;
    this.shots = this.shots.filter((s) => s.y > -10);

    const alive = this.aliens.filter((a) => a.alive);
    if (!alive.length) {
      this.score += 100 * this.wave;
      this.wave++;
      this.sfx?.("level");
      this.spawn();
      return;
    }
    const frac = 1 - alive.length / (this.cols * this.rows);
    this.beat -= dt;
    if (this.beat <= 0) {
      this.march(alive);
      this.beat = Math.max(0.07, 0.55 - frac * 0.45 - this.wave * 0.03);
    }

    this.efire -= dt;
    if (this.efire <= 0) {
      const shooter = alive[Math.floor(Math.random() * alive.length)];
      this.bombs.push({ x: shooter.x + this.iw / 2, y: shooter.y + this.ih });
      this.efire = Math.max(0.35, 1.1 - this.wave * 0.1) * (0.6 + Math.random() * 0.8);
    }
    for (const b of this.bombs) b.y += H * 0.6 * dt;
    this.bombs = this.bombs.filter((b) => b.y < H + 10);

    for (const s of this.shots) {
      for (const a of alive) {
        if (a.alive && s.x > a.x && s.x < a.x + this.iw && s.y > a.y && s.y < a.y + this.ih) {
          a.alive = false; s.y = -100;
          // front row 10, middle 20, back 30
          this.score += (this.rows - a.row) * 10;
          this.booms.push({ x: a.x + this.iw / 2, y: a.y + this.ih / 2, t: 0 });
          this.sfx?.("pop");
        }
      }
    }
    if (this.hurt <= 0) {
      for (const b of this.bombs) {
        if (b.x > this.sx - this.shipW / 2 && b.x < this.sx + this.shipW / 2 && b.y > this.sy && b.y < this.sy + this.shipH) {
          b.y = H + 100;
          this.loseLife();
          break;
        }
      }
    }
    if (alive.some((a) => a.alive && a.y + this.ih >= this.sy)) { this.over = true; this.sfx?.("explode"); }
  }

  loseLife() {
    this.lives--;
    this.booms.push({ x: this.sx, y: this.sy + this.shipH / 2, t: 0 });
    if (this.lives <= 0) { this.over = true; this.sfx?.("explode"); return; }
    this.sfx?.("life");
    this.hurt = 1.8;
    this.bombs = [];
  }

  draw(ctx: CanvasRenderingContext2D, _W: number, _H: number, th: Theme) {
    const c = this.cell;
    const sprite = SPRITES[this.frame];
    ctx.fillStyle = th.c(0.75);
    for (const a of this.aliens) {
      if (!a.alive) continue;
      sprite.forEach((row, ry) => {
        for (let rx = 0; rx < 8; rx++) if (row[rx] === "1") ctx.fillRect(a.x + rx * c, a.y + ry * c, c + 0.4, c + 0.4);
      });
    }
    // ship blinks while invulnerable
    if (this.hurt <= 0 || Math.floor(this.t * 10) % 2) {
      ctx.fillStyle = th.c(0.9);
      ctx.fillRect(this.sx - this.shipW / 2, this.sy + this.shipH * 0.4, this.shipW, this.shipH * 0.6);
      ctx.fillRect(this.sx - this.shipW * 0.15, this.sy, this.shipW * 0.3, this.shipH * 0.5);
    }
    ctx.fillStyle = th.c(0.9);
    for (const s of this.shots) ctx.fillRect(s.x - 1, s.y, 2, 8);
    ctx.fillStyle = th.c(0.5);
    for (const b of this.bombs) ctx.fillRect(b.x - 1, b.y, 2, 8);
    ctx.fillStyle = th.c(0.6);
    for (const b of this.booms) {
      const d = b.t * this.iw * 2;
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        ctx.fillRect(b.x + Math.cos(ang) * d - c / 2, b.y + Math.sin(ang) * d - c / 2, c, c);
      }
    }
  }
}

const def: GameDef = {
  id: "invaders",
  title: "Invaders",
  hint: "mouse · touch · ← → · auto-fire",
  touchHint: "drag to move · fires on its own",
  touchInstructions: [
    "drag anywhere to move · fires on its own",
    "back 30 · middle 20 · front 10 · 3 lives",
  ],
  instructions: [
    "move: mouse · finger · ← → A D  ·  fires on its own",
    "back row 30 · middle 20 · front 10  ·  3 lives",
  ],
  create: () => new Invaders(),
};
export default def;

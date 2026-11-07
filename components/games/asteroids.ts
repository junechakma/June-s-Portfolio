import { lives, rand, type Game, type GameDef, type Input, type Theme } from "./engine";
import type { Sfx } from "./sfx";

const LIVES = 3;

type Rock = { x: number; y: number; vx: number; vy: number; r: number; verts: number[]; rot: number; spin: number };
type Bullet = { x: number; y: number; vx: number; vy: number; life: number };

class Asteroids implements Game {
  score = 0;
  over = false;
  sfx?: Sfx;
  lives = LIVES;
  /** seconds of post-respawn invulnerability */
  safe = 2;
  thrustT = 0; t = 0;
  W = 0; H = 0;
  x = 0; y = 0; vx = 0; vy = 0; a = -Math.PI / 2; fire = 0; wave = 0; thrusting = false;
  get hud() { return lives(this.lives, LIVES); }
  rocks: Rock[] = [];
  bullets: Bullet[] = [];

  resize(W: number, H: number) {
    this.W = W; this.H = H;
    this.x = W / 2; this.y = H / 2;
    this.nextWave();
  }

  rock(x: number, y: number, r: number): Rock {
    const ang = rand(0, Math.PI * 2), sp = this.H * rand(0.08, 0.22) * (1 + this.wave * 0.06);
    return {
      x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r,
      verts: Array.from({ length: 10 }, () => rand(0.75, 1.2)), rot: 0, spin: rand(-1, 1),
    };
  }

  nextWave() {
    this.wave++;
    if (this.wave > 1) { this.score += 100 * (this.wave - 1); this.sfx?.("level"); }
    for (let n = 0; n < 2 + this.wave; n++) {
      let x = 0, y = 0;
      do { x = rand(0, this.W); y = rand(0, this.H); } while (Math.hypot(x - this.x, y - this.y) < this.H * 0.6);
      this.rocks.push(this.rock(x, y, this.H * 0.11));
    }
  }

  update(dt: number, i: Input) {
    const { W, H } = this;
    const k = i.keys;
    this.t += dt;
    this.safe = Math.max(0, this.safe - dt);
    if (k.has("ArrowLeft") || k.has("a")) this.a -= 4.2 * dt;
    if (k.has("ArrowRight") || k.has("d")) this.a += 4.2 * dt;
    this.thrusting = k.has("ArrowUp") || k.has("w");
    if (i.hasPointer && (i.down)) {
      const target = Math.atan2(i.py - this.y, i.px - this.x);
      let d = target - this.a;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.a += Math.max(-6 * dt, Math.min(6 * dt, d));
      if (Math.hypot(i.px - this.x, i.py - this.y) > H * 0.15) this.thrusting = true;
    }
    if (this.thrusting) {
      this.thrustT -= dt;
      if (this.thrustT <= 0) { this.sfx?.("thrust"); this.thrustT = 0.12; }
      this.vx += Math.cos(this.a) * H * 0.9 * dt;
      this.vy += Math.sin(this.a) * H * 0.9 * dt;
    }
    const drag = Math.exp(-0.6 * dt);
    this.vx *= drag; this.vy *= drag;
    this.x = (this.x + this.vx * dt + W) % W;
    this.y = (this.y + this.vy * dt + H) % H;

    this.fire -= dt;
    if (this.fire <= 0) {
      const sp = H * 1.4;
      this.bullets.push({ x: this.x, y: this.y, vx: Math.cos(this.a) * sp + this.vx, vy: Math.sin(this.a) * sp + this.vy, life: 0.9 });
      this.fire = 0.3;
      this.sfx?.("shoot");
    }
    for (const b of this.bullets) {
      b.x = (b.x + b.vx * dt + W) % W;
      b.y = (b.y + b.vy * dt + H) % H;
      b.life -= dt;
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);

    for (const r of this.rocks) {
      r.x = (r.x + r.vx * dt + W) % W;
      r.y = (r.y + r.vy * dt + H) % H;
      r.rot += r.spin * dt;
    }

    const survivors: Rock[] = [];
    const born: Rock[] = [];
    for (const r of this.rocks) {
      const hit = this.bullets.find((b) => b.life > 0 && Math.hypot(b.x - r.x, b.y - r.y) < r.r);
      if (!hit) { survivors.push(r); continue; }
      hit.life = 0;
      // classic values: big 20, medium 50, small 100
      const big = r.r > H * 0.08, mid = r.r > H * 0.045;
      this.score += big ? 20 : mid ? 50 : 100;
      this.sfx?.(big ? "explode" : "pop");
      if (r.r > H * 0.04) {
        born.push(this.rock(r.x, r.y, r.r * 0.55), this.rock(r.x, r.y, r.r * 0.55));
      }
    }
    this.rocks = survivors.concat(born);
    this.bullets = this.bullets.filter((b) => b.life > 0);

    if (this.safe <= 0) {
      for (const r of this.rocks) {
        if (Math.hypot(this.x - r.x, this.y - r.y) < r.r * 0.85 + H * 0.025) { this.crash(); return; }
      }
    }
    if (!this.rocks.length) this.nextWave();
  }

  crash() {
    this.lives--;
    if (this.lives <= 0) { this.over = true; this.sfx?.("hit"); return; }
    this.sfx?.("life");
    this.x = this.W / 2; this.y = this.H / 2; this.vx = this.vy = 0; this.a = -Math.PI / 2;
    this.safe = 2.5;
  }

  draw(ctx: CanvasRenderingContext2D, W: number, H: number, th: Theme) {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = th.c(0.7);
    for (const r of this.rocks) {
      ctx.beginPath();
      r.verts.forEach((v, n) => {
        const ang = r.rot + (n / r.verts.length) * Math.PI * 2;
        const px = r.x + Math.cos(ang) * r.r * v, py = r.y + Math.sin(ang) * r.r * v;
        if (n) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
    }
    const s = H * 0.035;
    const blink = this.safe > 0 && Math.floor(this.t * 10) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha *= 0.25;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.a);
    ctx.strokeStyle = th.c(0.95);
    ctx.beginPath();
    ctx.moveTo(s, 0); ctx.lineTo(-s * 0.8, s * 0.7); ctx.lineTo(-s * 0.4, 0); ctx.lineTo(-s * 0.8, -s * 0.7);
    ctx.closePath();
    ctx.stroke();
    if (this.thrusting) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, s * 0.3); ctx.lineTo(-s * 1.2, 0); ctx.lineTo(-s * 0.5, -s * 0.3);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = th.c(0.9);
    for (const b of this.bullets) ctx.fillRect(b.x - 1, b.y - 1, 2.5, 2.5);
    void W;
  }
}

const def: GameDef = {
  id: "asteroids",
  title: "Asteroids",
  hint: "← → rotate · ↑ thrust · auto-fire",
  touchHint: "hold to fly toward your finger",
  touchInstructions: [
    "hold = turn + fly toward your finger",
    "fires on its own · 3 lives",
  ],
  instructions: [
    "← → rotate · ↑ thrust  ·  touch: hold to fly at finger",
    "fires on its own  ·  small rocks score most  ·  3 lives",
  ],
  create: () => new Asteroids(),
};
export default def;

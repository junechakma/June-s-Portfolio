import type { Theme } from "./engine";

/** Everything an era needs to paint itself. All sizes are in units of `u`. */
export type View = {
  ctx: CanvasRenderingContext2D;
  W: number; H: number; gy: number; u: number;
  dist: number; t: number; th: Theme;
};

export type Era = {
  name: string;
  when: string;
  /** sky + far + mid parallax layers, drawn behind everything */
  scene(v: View): void;
  /** decoration below the ground line */
  ground(v: View): void;
  /** one ground obstacle unit: 7u wide, 11u tall, top-left at (x, y) */
  obstacle(v: View, x: number, y: number): void;
  /** one flying obstacle: 8u wide, 5u tall, top-left at (x, y) */
  flyer(v: View, x: number, y: number): void;
};

/** score units per era; transition occupies the last TRANS fraction */
export const ERA_LEN = 250;
export const TRANS = 0.28;

/** deterministic 0..1 noise, so scenery is identical on rewind / replay */
const hash = (i: number, s = 0) => {
  let h = Math.imul((i | 0) ^ Math.imul(s + 1, 0x9e3779b1), 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

/** repeat `cb` every `gap` px across the screen, scrolled by `scroll` */
function tile(W: number, scroll: number, gap: number, cb: (i: number, x: number) => void) {
  for (let i = Math.floor(scroll / gap) - 1; i * gap - scroll < W + gap; i++) cb(i, i * gap - scroll);
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx: CanvasRenderingContext2D, pts: number[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]);
  ctx.closePath();
  ctx.fill();
}

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

/** like tile(), but sparse and jittered so nothing lines up in rows */
function scatter(W: number, scroll: number, gap: number, seed: number, keep: number, cb: (i: number, x: number) => void) {
  tile(W, scroll, gap, (i, x) => {
    if (hash(i, seed) > keep) return;
    cb(i * 31 + seed, x + (hash(i, seed + 1) - 0.5) * gap * 0.9);
  });
}

type Ctx = CanvasRenderingContext2D;

/** tree fern: curved trunk, crown of drooping feathery fronds */
function treeFern(ctx: Ctx, x: number, gy: number, U: number, i: number, t: number) {
  const h = (6 + hash(i, 50) * 9) * U, lean = (hash(i, 51) - 0.5) * 3 * U;
  const tx = x + lean, ty = gy - h;
  ctx.lineWidth = Math.max(1, 0.8 * U);
  ctx.beginPath();
  ctx.moveTo(x, gy);
  ctx.quadraticCurveTo(x + lean * 0.2, gy - h * 0.5, tx, ty);
  ctx.stroke();
  const n = 5 + Math.floor(hash(i, 52) * 4);
  const sway = Math.sin(t * 0.8 + i) * 0.3 * U;
  ctx.lineWidth = Math.max(1, 0.45 * U);
  for (let k = 0; k < n; k++) {
    const a = (k / (n - 1)) * 2 - 1 + (hash(i * 7 + k, 54) - 0.5) * 0.25;
    const L = (3 + hash(i * 7 + k, 53) * 2.5) * U;
    const ex = tx + a * L + sway, ey = ty + Math.abs(a) * L * 0.85 - (1 - Math.abs(a)) * L * 0.35;
    const cx = tx + a * L * 0.5, cy = ty - L * 0.45;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    for (let q = 0.3; q < 1; q += 0.17) {
      const m = 1 - q;
      const px = m * m * tx + 2 * m * q * cx + q * q * ex, py = m * m * ty + 2 * m * q * cy + q * q * ey;
      ctx.moveTo(px, py);
      ctx.lineTo(px + a * 0.3 * U, py + 0.9 * U * (1 - q * 0.5));
    }
    ctx.stroke();
  }
}

/** monkey-puzzle conifer: tall bare trunk, layered umbrella crown */
function conifer(ctx: Ctx, x: number, gy: number, U: number, i: number) {
  const h = (10 + hash(i, 55) * 10) * U, top = gy - h, tiers = 3 + Math.floor(hash(i, 56) * 3);
  ctx.fillRect(x - 0.4 * U, top + U, 0.8 * U, h - U);
  for (let j = 0; j < tiers; j++) {
    const w = (1.2 + j * 1.1 + hash(i * 5 + j, 57)) * U;
    oval(ctx, x + (hash(i * 5 + j, 58) - 0.5) * 1.2 * U, top + j * 1.3 * U, w, 0.65 * U);
    ctx.fill();
  }
}

/** cycad: stubby trunk, stiff fan of leaves */
function cycad(ctx: Ctx, x: number, gy: number, U: number, i: number) {
  const h = (1 + hash(i, 60) * 2.5) * U, top = gy - h;
  ctx.fillRect(x - 0.7 * U, top, 1.4 * U, h);
  const n = 6 + Math.floor(hash(i, 62) * 4);
  ctx.lineWidth = Math.max(1, 0.5 * U);
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const ang = -Math.PI / 2 + (k / (n - 1) - 0.5) * 2.8, L = (2.2 + hash(i * 3 + k, 61) * 1.8) * U;
    const ex = x + Math.cos(ang) * L, ey = top + Math.sin(ang) * L;
    ctx.moveTo(x, top);
    ctx.quadraticCurveTo((x + ex) / 2, (top + ey) / 2 - 0.6 * U, ex, ey + Math.abs(Math.cos(ang)) * 0.8 * U);
  }
  ctx.stroke();
}

/** horsetail clump: thin jointed stems with cone tips */
function horsetail(ctx: Ctx, x: number, gy: number, U: number, i: number) {
  const n = 3 + Math.floor(hash(i, 64) * 3);
  for (let k = 0; k < n; k++) {
    const sx = x + (k - n / 2) * 0.9 * U + (hash(i * 4 + k, 65) - 0.5) * 0.6 * U;
    const h = (2.5 + hash(i * 4 + k, 63) * 4.5) * U;
    ctx.fillRect(sx, gy - h, 0.35 * U, h);
    for (let y = gy - h + 1.1 * U; y < gy - 0.5 * U; y += 1.2 * U) ctx.fillRect(sx - 0.3 * U, y, 0.95 * U, 0.25 * U);
    ctx.fillRect(sx - 0.15 * U, gy - h - 0.8 * U, 0.65 * U, 0.8 * U);
  }
}

/** acacia: forked trunk, lumpy flat-topped canopy */
function acacia(ctx: Ctx, x: number, gy: number, U: number, i: number) {
  const h = (5 + hash(i, 71) * 6) * U, top = gy - h, w = (4 + hash(i, 72) * 4) * U, lean = (hash(i, 73) - 0.5) * 2 * U;
  const fx = x + lean * 0.5, fy = top + h * 0.45;
  ctx.lineWidth = Math.max(1, 0.7 * U);
  ctx.beginPath();
  ctx.moveTo(x, gy);
  ctx.quadraticCurveTo(x, fy + h * 0.2, fx, fy);
  ctx.lineTo(x + lean - w * 0.4, top + 0.6 * U);
  ctx.moveTo(fx, fy);
  ctx.lineTo(x + lean + w * 0.45, top + 0.4 * U);
  if (hash(i, 74) > 0.5) { ctx.moveTo(fx, fy); ctx.lineTo(x + lean + w * 0.05, top); }
  ctx.stroke();
  const lumps = 3 + Math.floor(hash(i, 75) * 3);
  for (let k = 0; k < lumps; k++) {
    const cx = x + lean + (k / (lumps - 1) - 0.5) * w * 1.1 + (hash(i * 6 + k, 76) - 0.5) * U;
    oval(ctx, cx, top - hash(i * 6 + k, 77) * 0.9 * U, w * (0.25 + hash(i * 6 + k, 78) * 0.2), (0.6 + hash(i * 6 + k, 79) * 0.5) * U);
    ctx.fill();
  }
}

function bush(ctx: Ctx, x: number, gy: number, U: number, i: number) {
  const n = 2 + Math.floor(hash(i, 81) * 3);
  for (let k = 0; k < n; k++) {
    const r = (0.8 + hash(i * 3 + k, 82) * 1.2) * U;
    ctx.beginPath();
    ctx.arc(x + (k - n / 2) * 1.2 * U, gy, r, Math.PI, 0);
    ctx.fill();
  }
}

/** the original pebble dashes, used by the older eras */
function pebbles({ ctx, W, gy, u, dist, th }: View) {
  ctx.fillStyle = th.c(0.15);
  for (let k = 0; k < 14; k++) {
    const x = (((k * 137) % W) - dist * 0.6 + W * 10) % W;
    ctx.fillRect(x, gy + 5 + (k % 3) * 5, 2 * u, 1);
  }
}

function pterodactyl({ ctx, u, t, th }: View, x: number, y: number) {
  const up = Math.floor(t * 8) % 2 === 0;
  ctx.fillStyle = th.c(0.65);
  ctx.fillRect(x + u, y + 2 * u, 6 * u, 2 * u);
  ctx.fillRect(x, y + 2.5 * u, u, u);
  ctx.fillRect(x + 7 * u, y + 2 * u, u, u);
  ctx.fillRect(x + 3 * u, up ? y : y + 4 * u, 3 * u, up ? 2 * u : u);
}

/* ───────────────────────── 1. Cretaceous ───────────────────────── */

const cretaceous: Era = {
  name: "CRETACEOUS",
  when: "66M BC",
  scene(v) {
    const { ctx, W, gy, u, dist, t, th } = v;
    ctx.fillStyle = th.c(0.08);
    circle(ctx, W * 0.8, gy * 0.3, 6 * u);

    // volcanoes with rising smoke
    tile(W, dist * 0.08, W * 0.5, (i, x) => {
      if (hash(i) < 0.3) return;
      const bw = (16 + hash(i, 1) * 12) * u, hh = (9 + hash(i, 2) * 7) * u, top = gy - hh;
      ctx.fillStyle = th.c(0.09);
      poly(ctx, [x, gy, x + bw * 0.43, top, x + bw * 0.57, top, x + bw, gy]);
      for (let k = 0; k < 4; k++) {
        const p = (t * 0.2 + k / 4 + hash(i, 3)) % 1;
        ctx.fillStyle = th.c(0.1 * (1 - p));
        circle(ctx, x + bw / 2 + p * 4 * u, top - u - p * 9 * u, (0.8 + p * 2.2) * u);
      }
    });

    // prehistoric flora: one far layer only (small, faint, slow)
    ctx.lineCap = "round";
    const flora = (scroll: number, gap: number, U: number, alpha: number, seed: number, far: boolean) => {
      ctx.fillStyle = ctx.strokeStyle = th.c(alpha);
      scatter(W, scroll, gap, seed, 0.7, (i, x) => {
        const r = hash(i, 70);
        if (r < 0.4) treeFern(ctx, x, gy, U, i, t);
        else if (r < 0.62) conifer(ctx, x, gy, U, i);
        else if (far || r < 0.82) cycad(ctx, x, gy, U, i);
        else horsetail(ctx, x, gy, U, i);
      });
    };
    flora(dist * 0.18, W * 0.07, u * 0.6, 0.07, 100, true);
  },
  ground: pebbles,
  obstacle({ ctx, u, th }, x, y) {
    ctx.fillStyle = th.c(0.7);
    ctx.fillRect(x + 2 * u, y, 3 * u, 11 * u);
    ctx.fillRect(x, y + 3 * u, 2 * u, u);
    ctx.fillRect(x, y + 2 * u, u, 2 * u);
    ctx.fillRect(x + 5 * u, y + 4 * u, 2 * u, u);
    ctx.fillRect(x + 6 * u, y + 3 * u, u, 2 * u);
  },
  flyer: pterodactyl,
};

/* ───────────────────────── 2. Stone Age ───────────────────────── */

const stoneAge: Era = {
  name: "STONE AGE",
  when: "2M BC",
  scene(v) {
    const { ctx, W, gy, u, dist, t, th } = v;
    ctx.fillStyle = th.c(0.08);
    circle(ctx, W * 0.25, gy * 0.42, 4.5 * u);

    // a lazy flock
    ctx.strokeStyle = th.c(0.18);
    ctx.lineWidth = Math.max(1, u * 0.45);
    ctx.lineCap = "round";
    const span = W * 1.4;
    for (let k = 0; k < 5; k++) {
      const bx = W * 1.2 - ((t * W * 0.03 + k * 3 * u) % span);
      const by = gy * 0.22 + (k % 2) * 1.5 * u + Math.sin(t * 1.5 + k) * 0.5 * u;
      const f = Math.sin(t * 6 + k) * 0.5 * u;
      ctx.beginPath();
      ctx.moveTo(bx - u, by - 0.6 * u + f);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + u, by - 0.6 * u + f);
      ctx.stroke();
    }

    // rolling hills
    ctx.fillStyle = th.c(0.08);
    ctx.beginPath();
    ctx.moveTo(0, gy);
    const s = dist * 0.06;
    for (let x = 0; x <= W + 8; x += 8) {
      const X = x + s;
      ctx.lineTo(x, gy - (7 + 4 * Math.sin(X / (30 * u)) + 3 * Math.sin(X / (13 * u) + 1)) * u);
    }
    ctx.lineTo(W + 8, gy);
    ctx.closePath();
    ctx.fill();

    // savanna: acacias + scrub, randomly spaced
    ctx.lineCap = "round";
    ctx.fillStyle = ctx.strokeStyle = th.c(0.15);
    scatter(W, dist * 0.3, W * 0.13, 300, 0.75, (i, x) => {
      if (hash(i, 80) < 0.55) acacia(ctx, x, gy, u, i);
      else bush(ctx, x, gy, u, i);
    });
  },
  ground(v) {
    pebbles(v);
    const { ctx, W, gy, u, dist, th } = v;
    ctx.fillStyle = th.c(0.2);
    tile(W, dist, 11 * u, (i, x) => {
      if (hash(i, 40) < 0.5) return;
      ctx.fillRect(x, gy + 1, 1.5 * u, 0.8 * u);
    });
  },
  obstacle({ ctx, u, th }, x, y) {
    // a standing stone with a couple of rocks at its base
    ctx.fillStyle = th.c(0.7);
    ctx.fillRect(x + 1.5 * u, y + 1.5 * u, 4 * u, 9.5 * u);
    ctx.fillRect(x + 2 * u, y + 0.5 * u, 3 * u, u);
    ctx.fillRect(x + 2.5 * u, y, 2 * u, 0.5 * u);
    ctx.fillRect(x + 0.3 * u, y + 9 * u, 1.5 * u, 2 * u);
    ctx.fillRect(x + 5.5 * u, y + 9.5 * u, 1.2 * u, 1.5 * u);
    ctx.clearRect(x + 3.2 * u, y + 3 * u, 0.4 * u, 2.5 * u);
    ctx.clearRect(x + 3.6 * u, y + 5.3 * u, 0.4 * u, 2 * u);
  },
  flyer({ ctx, u, t, th }, x, y) {
    const up = Math.floor(t * 7) % 2 === 0;
    ctx.fillStyle = th.c(0.65);
    ctx.fillRect(x + 1.5 * u, y + 2 * u, 5 * u, 1.5 * u);
    ctx.fillRect(x + 0.5 * u, y + 1.5 * u, 1.5 * u, 1.5 * u);
    ctx.fillRect(x - 0.3 * u, y + 2 * u, 0.8 * u, 0.5 * u);
    ctx.fillRect(x + 6.5 * u, y + 2.3 * u, 1.5 * u, u);
    if (up) poly(ctx, [x + 3 * u, y + 2 * u, x + 4.5 * u, y, x + 5.5 * u, y + 2 * u]);
    else poly(ctx, [x + 3 * u, y + 3.5 * u, x + 4.5 * u, y + 5 * u, x + 5.5 * u, y + 3.5 * u]);
  },
};

/* ───────────────────────── 3. Industrial ───────────────────────── */

const industrial: Era = {
  name: "INDUSTRIAL",
  when: "1890s",
  scene(v) {
    const { ctx, W, gy, u, dist, t, th } = v;

    // smog
    ctx.fillStyle = th.c(0.05);
    tile(W, dist * 0.04 + t * u * 2, W * 0.35, (i, x) => {
      oval(ctx, x, gy * (0.15 + hash(i, 8) * 0.25), (8 + hash(i, 9) * 8) * u, 2 * u);
      ctx.fill();
    });

    // factories with chimneys
    tile(W, dist * 0.1, W * 0.33, (i, x) => {
      if (hash(i, 10) < 0.15) return;
      const bw = (10 + hash(i, 11) * 8) * u, bh = (5 + hash(i, 12) * 4) * u, top = gy - bh;
      ctx.fillStyle = th.c(0.1);
      ctx.fillRect(x, top, bw, bh);
      const teeth = Math.floor(bw / (3 * u));
      for (let k = 0; k < teeth; k++) poly(ctx, [x + k * 3 * u, top, x + k * 3 * u, top - 2 * u, x + (k + 1) * 3 * u, top]);
      const nch = 1 + Math.floor(hash(i, 13) * 2);
      for (let c = 0; c < nch; c++) {
        const cx = x + bw * (0.2 + 0.5 * c), ch = (6 + hash(i, 14 + c) * 5) * u;
        ctx.fillStyle = th.c(0.1);
        ctx.fillRect(cx, top - ch, 1.5 * u, ch);
        for (let k = 0; k < 5; k++) {
          const p = (t * 0.15 + k / 5 + hash(i, c + 20)) % 1;
          ctx.fillStyle = th.c(0.09 * (1 - p));
          circle(ctx, cx + 0.75 * u - p * 6 * u, top - ch - u - p * 7 * u, (0.8 + p * 2.5) * u);
        }
      }
      ctx.fillStyle = th.c(0.17);
      for (let wx = x + u; wx < x + bw - u; wx += 2.5 * u) ctx.fillRect(wx, top + 2 * u, u, 1.2 * u);
    });

    // telegraph poles + sagging wires
    const gap = W * 0.22, ptop = gy - 13 * u;
    ctx.fillStyle = th.c(0.16);
    ctx.strokeStyle = th.c(0.11);
    ctx.lineWidth = 1;
    tile(W, dist * 0.35, gap, (_i, x) => {
      ctx.fillRect(x, ptop, 0.6 * u, 13 * u);
      ctx.fillRect(x - 2 * u, ptop + u, 4.6 * u, 0.5 * u);
      for (const w of [-1.7 * u, 2.3 * u]) {
        ctx.beginPath();
        ctx.moveTo(x + w, ptop + u);
        ctx.quadraticCurveTo(x + w + gap / 2, ptop + 4 * u, x + w + gap, ptop + u);
        ctx.stroke();
      }
    });
  },
  ground({ ctx, W, gy, u, dist, th }) {
    // railway sleepers
    ctx.fillStyle = th.c(0.18);
    tile(W, dist, 4 * u, (_i, x) => ctx.fillRect(x, gy + 2, 2 * u, 0.7 * u));
    ctx.fillStyle = th.c(0.12);
    ctx.fillRect(0, gy + 2 + 0.7 * u, W, 1);
  },
  obstacle({ ctx, u, th }, x, y) {
    // two stacked barrels
    ctx.fillStyle = th.c(0.7);
    const bx = x + 1.2 * u, bw = 4.6 * u;
    for (let b = 0; b < 2; b++) {
      const by = y + b * 5.5 * u;
      ctx.fillRect(bx, by + 0.3 * u, bw, 5 * u);
      ctx.fillRect(bx + 0.4 * u, by, bw - 0.8 * u, 5.5 * u);
      ctx.clearRect(bx, by + 1.3 * u, bw, 0.35 * u);
      ctx.clearRect(bx, by + 3.9 * u, bw, 0.35 * u);
    }
  },
  flyer({ ctx, u, t, th }, x, y) {
    // zeppelin
    ctx.fillStyle = th.c(0.65);
    oval(ctx, x + 4 * u, y + 1.8 * u, 3.8 * u, 1.8 * u);
    ctx.fill();
    poly(ctx, [x + 6.8 * u, y + 1.8 * u, x + 8 * u, y + 0.2 * u, x + 8 * u, y + 3.4 * u]);
    ctx.fillRect(x + 3 * u, y + 3.9 * u, 2 * u, u);
    ctx.clearRect(x + 1.5 * u, y + 1.6 * u, 4.5 * u, 0.3 * u);
    const spin = Math.floor(t * 18) % 2;
    ctx.fillRect(x + 5.2 * u, y + (spin ? 3.7 : 4.1) * u, 0.4 * u, (spin ? 1.3 : 0.5) * u);
  },
};

/* ───────────────────────── 4. AI Age ───────────────────────── */

const BOARDS = ["AI", "LLM", "GPU", "</>", "AGI?"];

const aiAge: Era = {
  name: "AI AGE",
  when: "2020s",
  scene(v) {
    const { ctx, W, gy, u, dist, t, th } = v;

    // jet with contrail
    const px = W * 1.2 - ((t * W * 0.05) % (W * 1.8)), py = gy * 0.16;
    ctx.fillStyle = th.c(0.05);
    ctx.fillRect(px + 3 * u, py + 0.15 * u, W * 0.3, 0.4 * u);
    ctx.fillStyle = th.c(0.2);
    ctx.fillRect(px, py, 3.5 * u, 0.7 * u);
    poly(ctx, [px + 1.2 * u, py + 0.3 * u, px + 2.4 * u, py + 1.6 * u, px + 2.8 * u, py + 0.3 * u]);
    ctx.fillRect(px + 3 * u, py - 0.8 * u, 0.5 * u, 0.9 * u);

    // satellites
    for (let k = 0; k < 3; k++) {
      if ((t * 1.5 + k * 0.37) % 1 > 0.5) continue;
      ctx.fillStyle = th.c(0.3);
      const sx = W * (0.15 + 0.3 * k) + Math.sin(t * 0.1 + k) * W * 0.05, sy = gy * (0.08 + 0.07 * k);
      ctx.fillRect(sx, sy, Math.max(1, 0.5 * u), Math.max(1, 0.5 * u));
    }

    // skyline with flickering windows
    const flick = Math.floor(t / 2);
    tile(W, dist * 0.1, 6.5 * u, (i, x) => {
      const bw = (4 + hash(i, 20) * 2.5) * u, bh = (5 + hash(i, 21) ** 1.5 * 18) * u, top = gy - bh;
      ctx.fillStyle = th.c(0.08);
      ctx.fillRect(x, top, bw, bh);
      if (hash(i, 22) > 0.75) {
        ctx.fillRect(x + bw / 2 - 0.2 * u, top - 3 * u, 0.4 * u, 3 * u);
        if ((t + i * 0.3) % 1.2 < 0.6) {
          ctx.fillStyle = th.c(0.35);
          ctx.fillRect(x + bw / 2 - 0.3 * u, top - 3.4 * u, 0.6 * u, 0.6 * u);
        }
      }
      ctx.fillStyle = th.c(0.15);
      let row = 0;
      for (let wy = top + u; wy < gy - u; wy += 2 * u, row++) {
        let col = 0;
        for (let wx = x + 0.8 * u; wx < x + bw - u; wx += 1.6 * u, col++) {
          if (hash(i * 7 + row * 13 + col, 23 + (col === 1 && row % 4 === 0 ? flick : 0)) > 0.55) ctx.fillRect(wx, wy, 0.7 * u, 0.9 * u);
        }
      }
    });

    // street lamps + billboards
    tile(W, dist * 0.4, W * 0.24, (i, x) => {
      ctx.fillStyle = th.c(0.16);
      ctx.fillRect(x, gy - 12 * u, 0.5 * u, 12 * u);
      ctx.fillRect(x, gy - 12 * u, 2.5 * u, 0.5 * u);
      ctx.fillRect(x + 2 * u, gy - 11.6 * u, 1.2 * u, 0.6 * u);
      if (hash(i, 24) < 0.55) return;
      const bx = x + 6 * u, by = gy - 14 * u;
      ctx.fillRect(bx + 2 * u, by + 5 * u, 0.5 * u, 9 * u);
      ctx.fillRect(bx + 7 * u, by + 5 * u, 0.5 * u, 9 * u);
      ctx.strokeStyle = th.c(0.18);
      ctx.lineWidth = Math.max(1, 0.4 * u);
      ctx.strokeRect(bx, by, 9.5 * u, 5 * u);
      ctx.fillStyle = th.c(0.24);
      ctx.font = `bold ${2.4 * u}px monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(BOARDS[Math.floor(hash(i, 25) * BOARDS.length)], bx + 4.75 * u, by + 2.6 * u);
    });
  },
  ground({ ctx, W, gy, u, dist, th }) {
    // road lane markings
    ctx.fillStyle = th.c(0.16);
    tile(W, dist, 8 * u, (_i, x) => ctx.fillRect(x, gy + 6 * u, 4 * u, 0.5 * u));
    ctx.fillStyle = th.c(0.1);
    ctx.fillRect(0, gy + 2, W, 1);
  },
  obstacle({ ctx, u, t, th }, x, y) {
    // server rack with blinking LEDs
    ctx.fillStyle = th.c(0.7);
    ctx.fillRect(x + u, y, 5 * u, 11 * u);
    const tick = Math.floor(t * 4);
    for (let r = 0; r < 5; r++) {
      const sy = y + 0.8 * u + r * 2 * u;
      ctx.clearRect(x + 1.6 * u, sy, 3.8 * u, 1.2 * u);
      ctx.fillStyle = th.c(0.7);
      ctx.fillRect(x + 3.2 * u, sy + 0.4 * u, 1.8 * u, 0.3 * u);
      if (hash(r + tick, 26) > 0.35) ctx.fillRect(x + 1.9 * u, sy + 0.3 * u, 0.6 * u, 0.6 * u);
    }
  },
  flyer({ ctx, u, t, th }, x, y) {
    // quadcopter drone
    ctx.fillStyle = th.c(0.65);
    ctx.fillRect(x + 2.5 * u, y + 2 * u, 3 * u, 1.5 * u);
    ctx.fillRect(x + u, y + 1.5 * u, 6 * u, 0.5 * u);
    ctx.fillRect(x + 1.2 * u, y + u, 0.4 * u, 0.6 * u);
    ctx.fillRect(x + 6.4 * u, y + u, 0.4 * u, 0.6 * u);
    const spin = Math.floor(t * 20) % 2;
    for (const cx of [x + 1.4 * u, x + 6.6 * u]) {
      const rw = spin ? 2.6 * u : 1.4 * u;
      ctx.fillRect(cx - rw / 2, y + 0.6 * u, rw, 0.4 * u);
    }
    ctx.fillRect(x + 2.6 * u, y + 3.5 * u, 0.4 * u, u);
    ctx.fillRect(x + 5 * u, y + 3.5 * u, 0.4 * u, u);
    if (Math.floor(t * 3) % 2) ctx.clearRect(x + 3.8 * u, y + 2.4 * u, 0.5 * u, 0.5 * u);
  },
};

/* ───────────────────────── 5. Future ───────────────────────── */

const future: Era = {
  name: "FUTURE",
  when: "2150",
  scene(v) {
    const { ctx, W, gy, u, dist, t, th } = v;

    // twinkling stars
    const s = Math.max(1, 0.4 * u);
    for (let k = 0; k < 40; k++) {
      ctx.fillStyle = th.c(0.08 + 0.14 * (0.5 + 0.5 * Math.sin(t * 2 + k * 1.7)));
      ctx.fillRect(hash(k, 30) * W, hash(k, 31) * gy * 0.7, s, s);
    }

    // ringed planet
    const px = W * 0.18, py = gy * 0.3;
    ctx.fillStyle = th.c(0.1);
    circle(ctx, px, py, 5 * u);
    ctx.strokeStyle = th.c(0.16);
    ctx.lineWidth = Math.max(1, 0.5 * u);
    oval(ctx, px, py, 9 * u, 2 * u, -0.3);
    ctx.stroke();

    // floating islands with domes
    tile(W, dist * 0.18, W * 0.45, (i, x) => {
      if (hash(i, 35) < 0.4) return;
      const y = gy * (0.35 + hash(i, 36) * 0.2) + Math.sin(t * 0.8 + i) * u, w = (6 + hash(i, 37) * 6) * u;
      ctx.fillStyle = th.c(0.1);
      poly(ctx, [x, y, x + w, y, x + w * 0.6, y + 3 * u, x + w * 0.5, y + 4 * u, x + w * 0.4, y + 3 * u]);
      ctx.fillStyle = th.c(0.07);
      ctx.beginPath();
      ctx.arc(x + w / 2, y, w * 0.3, Math.PI, 0);
      ctx.fill();
    });

    // spires with halo rings
    tile(W, dist * 0.1, W * 0.17, (i, x) => {
      if (hash(i, 32) < 0.2) return;
      const hh = (10 + hash(i, 33) * 12) * u, w = (2 + hash(i, 34) * 2) * u, top = gy - hh;
      ctx.fillStyle = th.c(0.09);
      poly(ctx, [x, gy, x + w * 0.3, top + 3 * u, x + w / 2, top, x + w * 0.7, top + 3 * u, x + w, gy]);
      ctx.strokeStyle = th.c(0.12);
      ctx.lineWidth = Math.max(1, 0.35 * u);
      oval(ctx, x + w / 2, top + hh * 0.35, w * 1.3, 0.6 * u);
      ctx.stroke();
      if ((t * 0.8 + i * 0.41) % 1 < 0.5) {
        ctx.fillStyle = th.c(0.35);
        ctx.fillRect(x + w / 2 - 0.3 * u, top - 0.6 * u, 0.6 * u, 0.6 * u);
      }
    });

    // flying-car traffic lanes
    for (let k = 0; k < 4; k++) {
      const dir = k % 2 ? 1 : -1, sp = W * (0.08 + 0.03 * k), span = W + 10 * u;
      const run = ((t * sp + k * W * 0.37) % span) - 5 * u;
      const x = dir > 0 ? run : W - run, y = gy * (0.22 + 0.11 * k);
      ctx.fillStyle = th.c(0.06);
      ctx.fillRect(dir > 0 ? x - 4 * u : x + 3 * u, y + 0.3 * u, 4 * u, 0.3 * u);
      ctx.fillStyle = th.c(0.2);
      ctx.fillRect(x, y, 3 * u, 0.8 * u);
      ctx.fillRect(x + 0.8 * u, y - 0.6 * u, 1.4 * u, 0.6 * u);
    }
  },
  ground({ ctx, W, H, gy, u, dist, th }) {
    // perspective grid
    ctx.strokeStyle = th.c(0.09);
    ctx.lineWidth = 1;
    ctx.beginPath();
    tile(W, dist, 8 * u, (_i, x) => {
      ctx.moveTo(x, gy);
      ctx.lineTo(W / 2 + (x - W / 2) * 1.8, H);
    });
    for (const d of [2, 6, 12]) {
      const y = gy + d * u;
      if (y < H) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    }
    ctx.stroke();
  },
  obstacle({ ctx, u, t, th }, x, y) {
    // glowing energy crystal
    const pulse = 0.5 + 0.5 * Math.sin(t * 4 + x * 0.01);
    ctx.fillStyle = th.c(0.12 * pulse);
    poly(ctx, [x + 3.5 * u, y - u, x + 7 * u, y + 3 * u, x + 6.3 * u, y + 11 * u, x + 0.7 * u, y + 11 * u, x, y + 3 * u]);
    ctx.fillStyle = th.c(0.7);
    poly(ctx, [x + 3.5 * u, y, x + 6 * u, y + 3 * u, x + 5.5 * u, y + 11 * u, x + 1.5 * u, y + 11 * u, x + u, y + 3 * u]);
    ctx.clearRect(x + 3.3 * u, y + 2.5 * u, 0.35 * u, 7.5 * u);
  },
  flyer({ ctx, u, t, th }, x, y) {
    // saucer
    ctx.fillStyle = th.c(0.5);
    ctx.beginPath();
    ctx.arc(x + 4 * u, y + 2.2 * u, 1.9 * u, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = th.c(0.7);
    oval(ctx, x + 4 * u, y + 2.8 * u, 4 * u, 1.1 * u);
    ctx.fill();
    const blink = Math.floor(t * 6) % 3;
    for (let k = 0; k < 3; k++) if (k !== blink) ctx.clearRect(x + (2 + k * 1.7) * u, y + 2.6 * u, 0.6 * u, 0.5 * u);
    ctx.fillStyle = th.c(0.08);
    poly(ctx, [x + 3 * u, y + 3.9 * u, x + 5 * u, y + 3.9 * u, x + 6 * u, y + 5 * u, x + 2 * u, y + 5 * u]);
  },
};

export const ERAS: Era[] = [cretaceous, stoneAge, industrial, aiAge, future];

const smooth = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };

/** which era we're in at a given score, and how far into the fade to the next one (0..1) */
export function eraAt(score: number) {
  const k = Math.floor(score / ERA_LEN), p = score / ERA_LEN - k;
  const a = k % ERAS.length, b = (k + 1) % ERAS.length;
  const f = smooth((p - (1 - TRANS)) / TRANS);
  return { a, b, f, p, dominant: f < 0.5 ? a : b };
}

/** draw `fn` with an extra layer opacity on top of whatever the engine already set */
export function layer(ctx: CanvasRenderingContext2D, alpha: number, fn: () => void) {
  if (alpha < 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  fn();
  ctx.restore();
}

/** small era name + 5-stop timeline, top centre */
export function drawEraHud(v: View, score: number) {
  const { ctx, W, th } = v;
  const { a, b, f, p } = eraAt(score);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = "bold 10px monospace";
  // on narrow (phone) covers the top row is taken by the Games button and score
  const top = W < 600 ? 54 : 15;
  // label brightens for the first part of each era, then settles
  const fresh = 1 - smooth((p - 0.12) / 0.15);
  for (const [e, al] of [[a, 1 - f], [b, f]] as const) {
    if (al < 0.01) continue;
    ctx.fillStyle = th.c((0.3 + 0.3 * (e === a ? fresh : 1)) * al);
    ctx.fillText(`${ERAS[e].name} · ${ERAS[e].when}`, W / 2, top);
  }
  const gap = 12, x0 = W / 2 - gap * 2, y = top + 8;
  ctx.fillStyle = th.c(0.18);
  ctx.fillRect(x0, y, gap * 4, 1);
  for (let k = 0; k < ERAS.length; k++) {
    const on = k === a ? 1 - f : k === b ? f : 0;
    ctx.fillStyle = th.c(0.2 + 0.4 * on);
    const r = 1.5 + on * 1.2;
    ctx.fillRect(x0 + k * gap - r, y + 0.5 - r, r * 2, r * 2);
  }
  ctx.restore();
}

"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
  type TargetAndTransition,
} from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const DRAG_THRESHOLD = 8;
const EYE_RANGE = 5; // max eye offset in SVG units
const SPIN_SPEED = 0.8; // degrees of yaw per pixel dragged
const DIZZY_AFTER_DEG = 720; // total spin in one gesture that makes it dizzy
const RETURN_AFTER_MS = 2500; // time before it turns back to face you

// ── Geometry ──────────────────────────────────────────────────────────────
const R = 38; // body radius (SVG units)
const CX = 50; // body centre when rendering
const CY = 52;
// x of the face centre in the flat artwork (eyes sit at ~55 and ~75). Using the face centre here puts
// the face dead-centre on the front of the body. Lower it (e.g. 68) to nudge the face to the left.
const AX = 65;
const AY = 52;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const rad = (d: number) => (d * Math.PI) / 180;

// ── Expression model ──────────────────────────────────────────────────────
// Faces are drawn as flat shapes (SVG units, front view), converted to longitude/latitude on the
// sphere, and projected back to 2D every frame with the current rotation. Eyes and mouths
// therefore wrap around the body instead of just sliding across it.

type Pt = [number, number]; // [lon, lat] in radians
type Feature = {
  pts: Pt[];
  closed: boolean; // filled shape (true) or stroked line (false)
  stroke: number;
  eye: boolean; // squashes when blinking
  color?: string;
  opacity: number;
  cLon: number;
  cLat: number;
};
// Monochrome tones (see `.mascot[data-mood]` in globals.css): base, hot = harsh, cold = faded, sour = muddy.
type Tint = "base" | "hot" | "cold" | "sour";
type MouthKind = "smile" | "laugh" | "o" | "breath" | "wavy" | "smirk" | "flat" | "frown" | "tremble" | "grin" | "yawn";
type Fx = "tears" | "sweat" | "hearts" | "sparkles" | "question" | "vein" | "steam" | "zzz";
type Body = "wobble" | "pop" | "sleep" | "bounce" | "shake" | "droop" | "sway" | "scrollDown" | "scrollUp" | "skim";
type Expression = {
  name: string;
  tint: Tint;
  features: Feature[];
  mouth?: MouthKind;
  fx?: Fx[];
  look?: [number, number]; // where the eyes glance when this face is shown
  body?: Body;
  idle: boolean; // may be tried on at random while idle
  trigger: string;
};

// Colours come from CSS tokens so the mascot inverts with the site theme.
const INK = "var(--m-ink)";
const PAPER = "var(--m-2)";
const FX = "var(--m-fx)";
const HALO = "var(--m-halo)";

function toLonLat(x: number, y: number): Pt {
  const lat = Math.asin(clamp((AY - y) / R, -1, 1));
  const c = Math.cos(lat) || 1e-6;
  const lon = Math.asin(clamp((x - AX) / (R * c), -1, 1));
  return [lon, lat];
}

function makeFeature(
  art: [number, number][],
  closed: boolean,
  opts: { stroke?: number; eye?: boolean; color?: string; opacity?: number } = {}
): Feature {
  const pts = art.map(([x, y]) => toLonLat(x, y));
  const cLon = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cLat = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return {
    pts,
    closed,
    stroke: opts.stroke ?? 3.5,
    eye: opts.eye ?? true,
    color: opts.color,
    opacity: opts.opacity ?? 1,
    cLon,
    cLat,
  };
}

function place(local: [number, number][], cx: number, cy: number, rotDeg: number): [number, number][] {
  const a = rad(rotDeg);
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return local.map(([x, y]) => [cx + x * cos - y * sin, cy + x * sin + y * cos]);
}

/** Rounded capsule, w × h, rotated by rotDeg. */
function pillPts(cx: number, cy: number, w: number, h: number, rot: number): [number, number][] {
  let rotate = rot;
  let a = w;
  let b = h;
  if (w > h) {
    a = h;
    b = w;
    rotate += 90;
  }
  const r = a / 2;
  const L = (b - a) / 2;
  const local: [number, number][] = [];
  const n = 10;
  for (let i = 0; i <= n; i++) {
    const t = Math.PI - (Math.PI * i) / n;
    local.push([r * Math.cos(t), -L - r * Math.sin(t)]);
  }
  for (let i = 0; i <= n; i++) {
    const t = -(Math.PI * i) / n;
    local.push([r * Math.cos(t), L - r * Math.sin(t)]);
  }
  return place(local, cx, cy, rotate);
}

function ellipsePts(cx: number, cy: number, rx: number, ry: number, rot: number, n = 24): [number, number][] {
  const local: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * i) / n;
    local.push([rx * Math.cos(t), ry * Math.sin(t)]);
  }
  return place(local, cx, cy, rot);
}

function linePts(x1: number, y1: number, x2: number, y2: number, n = 10): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => [x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);
}

function arcPts(x1: number, y1: number, qx: number, qy: number, x2: number, y2: number, n = 14): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [u * u * x1 + 2 * u * t * qx + t * t * x2, u * u * y1 + 2 * u * t * qy + t * t * y2];
  });
}

function heartPts(cx: number, cy: number, size: number, n = 28): [number, number][] {
  const k = size / 17;
  return Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return [cx + x * k, cy + y * k];
  });
}

function starPts(cx: number, cy: number, r: number, rot = 0): [number, number][] {
  const local: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.46;
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    local.push([rr * Math.cos(a), rr * Math.sin(a)]);
  }
  return place(local, cx, cy, rot);
}

// Short builders
const P = (cx: number, cy: number, w: number, h: number, rot = 0) => makeFeature(pillPts(cx, cy, w, h, rot), true);
const O = (cx: number, cy: number, rx: number, ry: number, rot = 0) =>
  makeFeature(ellipsePts(cx, cy, rx, ry, rot), true);
const L = (x1: number, y1: number, x2: number, y2: number, sw = 3.6) =>
  makeFeature(linePts(x1, y1, x2, y2), false, { stroke: sw });
const A = (x1: number, y1: number, qx: number, qy: number, x2: number, y2: number, sw = 3.6) =>
  makeFeature(arcPts(x1, y1, qx, qy, x2, y2), false, { stroke: sw });
const brow = (x1: number, y1: number, x2: number, y2: number, sw = 3.2) =>
  makeFeature(linePts(x1, y1, x2, y2), false, { stroke: sw, eye: false });
const white = (cx: number, cy: number, rx: number, ry: number) => makeFeature(ellipsePts(cx, cy, rx, ry, 0), true);
const pupil = (cx: number, cy: number, rx: number, ry: number) =>
  makeFeature(ellipsePts(cx, cy, rx, ry, 0), true, { color: PAPER });
const heart = (cx: number, cy: number, size: number) => makeFeature(heartPts(cx, cy, size), true);
const star = (cx: number, cy: number, r: number) => makeFeature(starPts(cx, cy, r), true);
// Blush in monochrome: a soft wash of the face ink.
const blush = (cx: number, cy: number) =>
  makeFeature(ellipsePts(cx, cy, 5, 3, 0), true, { eye: false, opacity: 0.22 });
const blushBig = (cx: number, cy: number) =>
  makeFeature(ellipsePts(cx, cy, 6.5, 3.8, 0), true, { eye: false, opacity: 0.34 });

type Opts = {
  tint?: Tint;
  mouth?: MouthKind;
  fx?: Fx[];
  look?: [number, number];
  body?: Body;
  idle?: boolean;
  trigger?: string;
};
const E = (name: string, features: Feature[], o: Opts = {}): Expression => ({
  name,
  features,
  tint: o.tint ?? "base",
  mouth: o.mouth,
  fx: o.fx,
  look: o.look,
  body: o.body,
  idle: o.idle ?? false,
  trigger: o.trigger ?? (o.idle ? "Random idle face." : ""),
});

export const EXPRESSIONS: Expression[] = [
  // ── Everyday faces (also tried on at random while idle) ──
  E("Neutral", [P(55, 45, 8, 20, -7), P(75, 43, 8, 20, 7)], { idle: true, trigger: "Default." }),
  E("Calm", [P(54, 47, 7, 17, -10), P(72, 46, 7, 17, 10)], { idle: true, mouth: "smile" }),
  E("Wink", [P(53, 46, 7, 18, -8), P(74, 44, 13, 7, -12)], { idle: true, mouth: "smile" }),
  E("Small", [P(56, 47, 6, 13, 0), P(73, 46, 6, 12, 8)], { idle: true }),
  E("Round", [O(55, 47, 8, 9, -10), O(74, 46, 7, 9, 12)], { idle: true }),
  E("Big eye", [O(52, 45, 7, 10, -20), O(66, 44, 8, 10, 10)], { idle: true }),
  E("Drowsy", [L(46, 46, 62, 48, 4.2), L(70, 48, 85, 45, 4.2)], { idle: true }),
  E("Wary", [L(46, 39, 56, 49, 3.8), P(76, 40, 6, 14, 8)], { idle: true }),
  E("Worried", [P(55, 46, 6, 16, 22), P(75, 46, 6, 16, -22)], { idle: true }),
  E("Peek", [O(54, 50, 6, 6.5), P(76, 45, 4, 9, -10)], { idle: true, mouth: "o" }),
  E("Tall", [P(52, 46, 7, 18, -6), P(70, 46, 7, 18, 6)], { idle: true }),
  E("Wide", [P(52, 46, 12, 24, -12), P(70, 46, 12, 24, 6)], { idle: true }),
  E("Flat", [P(54, 48, 13, 6, -4), P(73, 46, 13, 6, -12)], { idle: true }),
  E("Alert", [P(56, 47, 8, 22, -4), P(76, 45, 8, 22, 12)], { idle: true }),
  E("Wink II", [P(50, 44, 5, 16, -8), L(62, 44, 72, 48)], { idle: true }),
  E("Tiny", [P(70, 44, 4, 10, -8), P(80, 45, 4, 9, 6)], { idle: true }),
  E("Squint", [L(44, 40, 52, 52), P(64, 48, 7, 14, 35)], { idle: true }),
  E("Doubt", [P(60, 46, 5, 13, -12), L(72, 44, 80, 52)], { idle: true }),
  E("Curious", [O(56, 44, 8, 10, -8), O(75, 47, 4, 6)], {
    idle: true,
    mouth: "o",
    trigger: "Hover over him or over a link or button.",
  }),
  E("Serious", [P(49, 46, 8, 20, -12), P(68, 46, 8, 20, -6)], { idle: true }),
  E("Stretch", [P(54, 46, 9, 24, -12), P(72, 47, 7, 22, 8)], { idle: true }),
  E("Dots", [O(50, 52, 7, 8, -10), O(65, 50, 8, 9)], { idle: true }),
  E("Bored", [P(55, 45, 14, 6, -6), P(75, 47, 12, 6, 10)], { idle: true }),
  E("Smirk", [P(58, 46, 6, 15, -14), L(70, 48, 82, 43, 3.8)], { idle: true, mouth: "smirk" }),
  E("Little", [P(56, 50, 5, 9), P(70, 50, 5, 9)], { idle: true }),
  E("Cool", [P(53, 44, 7, 18, -15), P(70, 48, 7, 16, 15)], { idle: true, tint: "cold", mouth: "smirk" }),

  // ── Reactions ──
  E("Happy", [A(49, 52, 55, 41, 61, 52, 4), A(69, 52, 75, 41, 81, 52, 4), blush(46, 62), blush(84, 62)], {
    mouth: "laugh",
    trigger: "Click him or the page (1–3 pats), tab return, or scroll back to the top.",
  }),
  E("Surprised", [O(55, 46, 6.5, 9), O(76, 46, 6.5, 9)], {
    mouth: "o",
    body: "pop",
    trigger: "Press the mouse, grab him, toggle the theme, or flick-scroll.",
  }),
  E("Dizzy", [L(50, 42, 60, 52, 4), L(60, 42, 50, 52, 4), L(70, 42, 80, 52, 4), L(80, 42, 70, 52, 4)], {
    mouth: "wavy",
    body: "wobble",
    trigger: "Spin him too much, or scroll very fast.",
  }),
  E("Sleepy", [L(50, 53, 60, 53, 3.8), L(70, 53, 80, 53, 3.8)], {
    mouth: "breath",
    body: "sleep",
    fx: ["zzz"],
    trigger: "No input for 9 seconds.",
  }),
  E("Looking", [P(55, 45, 8, 20, -7), P(75, 43, 8, 20, 7)], {
    mouth: "o",
    trigger: "Scroll the page. His eyes and head follow the direction.",
  }),

  E("Excited", [O(55, 44, 7.5, 10), O(75, 43, 7.5, 10), blush(46, 60), blush(84, 60)], {
    mouth: "grin",
    fx: ["sparkles"],
    body: "bounce",
    trigger: "Press Enter, mash the keyboard, click the page a lot, or at the greeting.",
  }),
  E("Suspicious", [P(54, 47, 12, 5, -3), P(74, 46, 12, 5, 3), brow(47, 40, 62, 43), brow(68, 40, 83, 38)], {
    mouth: "flat",
    look: [5, -1],
    idle: true,
    trigger: "Hover in and out of him quickly, or right-click.",
  }),
  E("Jealous", [P(54, 47, 11, 6, 10), P(74, 45, 11, 6, -10), brow(47, 38, 60, 43), brow(69, 43, 82, 38)], {
    tint: "sour",
    mouth: "frown",
    look: [5, 1],
    trigger: "Click a link or button instead of him.",
  }),
  E("Angry", [L(46, 38, 60, 50, 4.6), L(84, 38, 70, 50, 4.6)], {
    tint: "hot",
    mouth: "wavy",
    fx: ["vein"],
    body: "shake",
    trigger: "Pat him 8–9 times quickly.",
  }),
  E("Furious", [L(44, 35, 61, 51, 5.4), L(86, 35, 69, 51, 5.4)], {
    tint: "hot",
    mouth: "tremble",
    fx: ["vein", "steam"],
    body: "shake",
    trigger: "Keep patting him while he is angry.",
  }),
  E("Annoyed", [P(54, 46, 12, 6, 0), P(74, 46, 12, 6, 0), brow(46, 38, 62, 40), brow(68, 40, 84, 38)], {
    mouth: "flat",
    fx: ["vein"],
    trigger: "Pat him 6–7 times.",
  }),
  E("Sad", [P(54, 47, 6, 15, 24), P(74, 46, 6, 15, -24)], {
    tint: "cold",
    mouth: "frown",
    body: "droop",
    trigger: "Move the cursor out of the window for 2.5 seconds.",
  }),
  E("Crying", [P(54, 47, 6, 13, 24), P(74, 46, 6, 13, -24)], {
    tint: "cold",
    mouth: "tremble",
    fx: ["tears"],
    body: "droop",
    trigger: "Stay away from the window for 9 seconds.",
  }),
  E("Love", [heart(55, 45, 7), heart(75, 44, 7), blush(46, 60), blush(84, 60)], {
    mouth: "smile",
    fx: ["hearts"],
    body: "sway",
    trigger: "Pat him 4–5 times, or hover on him for 4 seconds.",
  }),
  E("Shy", [O(54, 50, 3.5, 4), O(74, 49, 3.5, 4), blushBig(46, 60), blushBig(84, 60)], {
    mouth: "smile",
    look: [-4, 4],
    trigger: "Hover on him for about 2 seconds.",
  }),
  E("Scared", [white(55, 45, 7.5, 10), pupil(55, 46, 2.6, 3.6), white(75, 44, 7.5, 10), pupil(75, 45, 2.6, 3.6)], {
    mouth: "tremble",
    fx: ["sweat"],
    body: "shake",
    trigger: "Press Escape.",
  }),
  E("Thinking", [P(54, 46, 7, 17, -6), P(74, 44, 7, 14, 6), brow(67, 35, 82, 32)], {
    mouth: "flat",
    fx: ["question"],
    look: [-3, -4],
    idle: true,
    trigger: "Press ⌘ / Ctrl + K.",
  }),
  E("Confused", [O(54, 46, 5, 7), P(75, 44, 6, 16, 12), brow(46, 38, 60, 41)], {
    mouth: "wavy",
    fx: ["question"],
    trigger: "Press Tab.",
  }),
  E("Proud", [A(49, 48, 55, 55, 61, 48, 4), A(69, 48, 75, 55, 81, 48, 4), blush(46, 60), blush(84, 60)], {
    mouth: "smile",
    fx: ["sparkles"],
    trigger: "Scroll to the bottom of the page.",
  }),
  E("Smug", [P(54, 47, 11, 6, -6), P(74, 46, 11, 6, 6), brow(66, 37, 83, 34)], {
    mouth: "smirk",
    idle: true,
  }),
  E("Mischievous", [L(47, 41, 60, 49, 4), L(83, 41, 70, 49, 4)], { mouth: "grin", idle: true }),
  E("Determined", [P(54, 46, 8, 18, 8), P(74, 45, 8, 18, -8), brow(45, 36, 62, 41, 4), brow(85, 36, 68, 41, 4)], {
    mouth: "flat",
    trigger: "Press and hold the mouse for 0.7 seconds.",
  }),
  E("Yawning", [A(49, 50, 55, 45, 61, 50, 4), A(69, 50, 75, 45, 81, 50, 4)], {
    mouth: "yawn",
    trigger: "No input for 6.5 seconds, just before he falls asleep.",
  }),
  E("Focused", [P(55, 49, 9, 8), P(75, 47, 9, 8)], {
    mouth: "flat",
    look: [0, 5],
    trigger: "Type letters or numbers.",
  }),
  E("Reading", [O(55, 45, 6, 8.5), O(75, 44, 6, 8.5)], {
    mouth: "o",
    trigger: "Select a short piece of text, or scroll slowly and steadily (he skims).",
  }),
  E("Impressed", [O(55, 44, 7, 10), O(75, 43, 7, 10)], {
    mouth: "o",
    fx: ["sparkles"],
    trigger: "Select a longer piece of text (60+ characters).",
  }),
  E("Tired", [P(54, 48, 11, 5, 12), P(74, 47, 11, 5, -12)], {
    mouth: "frown",
    fx: ["sweat"],
    body: "droop",
    idle: true,
  }),
  E("Sulking", [P(54, 48, 10, 6, 10), P(74, 47, 10, 6, -10)], {
    mouth: "frown",
    look: [-5, 2],
    body: "droop",
    trigger: "After he calms down from being angry.",
  }),
  E("Phew", [A(49, 52, 55, 43, 61, 52, 4), A(69, 52, 75, 43, 81, 52, 4)], {
    mouth: "smile",
    fx: ["sweat"],
    trigger: "Right after a scare.",
  }),
  E("Laughing", [L(48, 42, 58, 47, 4), L(58, 47, 48, 52, 4), L(82, 42, 72, 47, 4), L(72, 47, 82, 52, 4), blush(46, 62), blush(84, 62)], {
    mouth: "laugh",
    body: "bounce",
    trigger: "Double-click him for a flip.",
  }),
  E("Deadpan", [O(55, 46, 2.6, 2.8), O(75, 45, 2.6, 2.8)], { mouth: "flat", idle: true }),
  E("Starstruck", [star(55, 44, 10), star(75, 43, 10)], {
    mouth: "o",
    fx: ["sparkles"],
    trigger: "Select a very long piece of text (200+ characters).",
  }),
  E("Nervous", [O(55, 47, 4, 5.5), O(75, 46, 4, 5.5)], {
    mouth: "tremble",
    fx: ["sweat"],
    body: "shake",
    trigger: "Press Backspace or Delete.",
  }),
];

const BY_NAME = Object.fromEntries(EXPRESSIONS.map((e) => [e.name, e])) as Record<string, Expression>;

// ── Emotional model ───────────────────────────────────────────────────────
// How strongly a face holds the stage: a weaker reaction can't interrupt a stronger one, so a
// passing scroll never wipes out a tantrum, and hovering doesn't make an angry mascot curious.
const PRIORITY: Record<string, number> = {
  Furious: 9,
  Angry: 8,
  Scared: 8,
  Crying: 7,
  Dizzy: 6,
  Sad: 6,
  Annoyed: 6,
  Sulking: 5,
  Nervous: 5,
  Phew: 5,
  Love: 4,
  Laughing: 4,
  Reading: 2,
  Curious: 2,
  Focused: 2,
  Yawning: 2,
  Looking: 1,
  Sleepy: 1,
};
const prio = (name: string | null) => (name ? (PRIORITY[name] ?? 3) : 0);

// [valence, arousal] each reaction adds to the underlying mood. The mood decays slowly and
// colours everything else: resting face, idle faces, breathing rate, blink rate, sleepiness.
const AFFECT: Record<string, [number, number]> = {
  Happy: [0.25, 0.3],
  Excited: [0.3, 0.6],
  Love: [0.4, 0.3],
  Laughing: [0.35, 0.5],
  Proud: [0.25, 0.2],
  Shy: [0.15, 0.1],
  Starstruck: [0.3, 0.5],
  Impressed: [0.2, 0.3],
  Phew: [0.1, -0.2],
  Surprised: [0, 0.35],
  Curious: [0.05, 0.15],
  Thinking: [0, 0.1],
  Confused: [-0.05, 0.2],
  Determined: [0, 0.3],
  Jealous: [-0.15, 0.2],
  Suspicious: [-0.1, 0.15],
  Annoyed: [-0.3, 0.3],
  Angry: [-0.5, 0.6],
  Furious: [-0.7, 0.8],
  Sulking: [-0.15, -0.2],
  Sad: [-0.3, -0.2],
  Crying: [-0.5, 0],
  Scared: [-0.2, 0.7],
  Nervous: [-0.1, 0.4],
  Dizzy: [-0.1, 0.4],
  Yawning: [0, -0.3],
  Sleepy: [0, -0.5],
};

// Idle faces grouped by the feeling they express; the current mood weights which group is drawn.
const VIBES: Record<"bright" | "grumpy" | "low" | "high" | "plain", string[]> = {
  bright: ["Calm", "Wink", "Wink II", "Smirk", "Cool", "Mischievous", "Round", "Big eye", "Smug"],
  grumpy: ["Bored", "Doubt", "Wary", "Squint", "Deadpan", "Flat", "Serious", "Suspicious"],
  low: ["Drowsy", "Bored", "Little", "Tired", "Small", "Tiny"],
  high: ["Alert", "Wide", "Tall", "Stretch", "Curious", "Peek"],
  plain: ["Small", "Round", "Dots", "Little", "Thinking", "Peek", "Worried", "Tall"],
};

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

function pickIdle(v: number, a: number) {
  const w = {
    bright: Math.max(0, v) * 2 + 0.2,
    grumpy: Math.max(0, -v) * 2 + 0.08,
    low: Math.max(0, -a) * 2 + 0.1,
    high: Math.max(0, a) * 2 + 0.1,
    plain: 0.6,
  };
  let r = Math.random() * Object.values(w).reduce((s, x) => s + x, 0);
  for (const [k, x] of Object.entries(w) as [keyof typeof VIBES, number][]) {
    r -= x;
    if (r <= 0) return pick(VIBES[k]);
  }
  return "Neutral";
}

/** The face he settles into when nothing is happening: lingering feelings show here. */
function restFace(v: number, a: number) {
  if (v < -0.45) return "Sulking";
  if (v < -0.2) return "Bored";
  if (a < -0.45) return "Drowsy";
  if (v > 0.45) return "Calm";
  return "Neutral";
}

type Energy = "low" | "mid" | "high";
const energyOf = (a: number): Energy => (a > 0.35 ? "high" : a < -0.3 ? "low" : "mid");
const BREATH: Record<Energy, string> = { low: "4.6s", mid: "3.1s", high: "1.4s" };

// Long-term memory: how fond he is of you, across visits.
type Memory = { aff: number; visits: number; last: number };
const MEMORY_KEY = "mascot:v1";
function loadMemory(): Memory {
  try {
    const raw = localStorage.getItem(MEMORY_KEY);
    if (raw) {
      const j = JSON.parse(raw);
      return { aff: clamp(Number(j.aff) || 0, 0, 1), visits: Number(j.visits) || 0, last: Number(j.last) || 0 };
    }
  } catch {}
  return { aff: 0.2, visits: 0, last: 0 };
}
function saveMemory(m: Memory) {
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(m));
  } catch {}
}

// ── Projection ────────────────────────────────────────────────────────────
function project(lon: number, lat: number, yaw: number, pitch: number) {
  const l = lon + yaw;
  const cl = Math.cos(lat);
  const x0 = cl * Math.sin(l);
  const y0 = Math.sin(lat);
  const z0 = cl * Math.cos(l);
  let y = y0 * Math.cos(pitch) - z0 * Math.sin(pitch);
  const z = y0 * Math.sin(pitch) + z0 * Math.cos(pitch);
  let x = x0;
  if (z < 0) {
    // Points on the far side are pinned to the edge of the body so shapes stay continuous.
    const len = Math.hypot(x, y) || 1;
    x /= len;
    y /= len;
  }
  return { x: CX + R * x, y: CY - R * y, z };
}

// Body rotation plus a little cursor-follow over the surface.
const faceAngles = (v: number[]) => ({ yaw: rad(v[0]) + (v[2] * 2.4) / R, pitch: rad(v[1]) + (v[3] * 2) / R });

function featurePath(f: Feature, yaw: number, pitch: number, blink: number) {
  let d = "";
  for (let i = 0; i < f.pts.length; i++) {
    const [lon, lat0] = f.pts[i];
    const lat = f.eye && blink < 1 ? f.cLat + (lat0 - f.cLat) * blink : lat0;
    const p = project(lon, lat, yaw, pitch);
    d += `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  }
  return f.closed ? d + "Z" : d;
}

function artPath(art: [number, number][], closed: boolean, yaw: number, pitch: number) {
  let d = "";
  for (let i = 0; i < art.length; i++) {
    const [lon, lat] = toLonLat(art[i][0], art[i][1]);
    const p = project(lon, lat, yaw, pitch);
    d += `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  }
  return closed ? d + "Z" : d;
}

// ── Mouths ────────────────────────────────────────────────────────────────
const MOUTH_DUR: Record<MouthKind, number> = {
  smile: 1.4,
  laugh: 0.32,
  o: 0.7,
  breath: 1.6,
  wavy: 0.8,
  smirk: 1.6,
  flat: 2,
  frown: 1.8,
  tremble: 0.1,
  grin: 0.5,
  yawn: 2.2,
};
const FILLED_MOUTHS: MouthKind[] = ["laugh", "o", "breath", "grin", "yawn"];
const MOUTH_CENTER = toLonLat(65, 64);

/** Flat mouth outline (art coordinates) for an animation phase o in [0, 1]. */
function mouthGeom(kind: MouthKind, o: number): { pts: [number, number][]; closed: boolean; stroke: number } {
  switch (kind) {
    case "laugh": {
      const depth = 3 + 9 * o;
      return {
        pts: [...linePts(57, 61, 73, 61, 4), ...arcPts(73, 61, 65, 61 + depth * 2, 57, 61, 12)],
        closed: true,
        stroke: 0,
      };
    }
    case "grin": {
      const depth = 4 + 3 * o;
      return {
        pts: [...linePts(55, 61, 75, 61, 4), ...arcPts(75, 61, 65, 61 + depth * 2, 55, 61, 12)],
        closed: true,
        stroke: 0,
      };
    }
    case "smile":
      return { pts: arcPts(58, 62, 65, 68 + 6 * o, 72, 62), closed: false, stroke: 3.4 };
    case "o":
      return { pts: ellipsePts(65, 64, 2.6 + 0.8 * o, 2 + 3.2 * o, 0, 16), closed: true, stroke: 0 };
    case "breath":
      return { pts: ellipsePts(65, 64, 2.2 + 0.6 * o, 1 + 1.8 * o, 0, 16), closed: true, stroke: 0 };
    case "yawn":
      return { pts: ellipsePts(65, 65, 3 + 3 * o, 2 + 6 * o, 0, 18), closed: true, stroke: 0 };
    case "wavy":
      return {
        pts: Array.from({ length: 17 }, (_, i): [number, number] => [
          56 + (18 * i) / 16,
          64 + 2.2 * Math.sin(2 * Math.PI * ((1.5 * i) / 16 + o)),
        ]),
        closed: false,
        stroke: 3.2,
      };
    case "smirk":
      return { pts: arcPts(60, 63, 66, 67 + 3 * o, 73, 59), closed: false, stroke: 3.4 };
    case "flat":
      return { pts: arcPts(59, 64, 65, 64 + (o - 0.5) * 1.6, 71, 64), closed: false, stroke: 3.2 };
    case "frown":
      return { pts: arcPts(58, 66, 65, 60 - 2 * o, 72, 66), closed: false, stroke: 3.2 };
    case "tremble": {
      const base = arcPts(58, 66, 65, 60, 72, 66, 14);
      return {
        pts: base.map(([x, y], i): [number, number] => [x, y + 0.9 * Math.sin(i * 2.3 + o * 6.28)]),
        closed: false,
        stroke: 3.2,
      };
    }
  }
}

// ── Body animation per expression ─────────────────────────────────────────
// Constant objects so re-renders never restart a running animation.
const BODY: Record<Body | "idle", TargetAndTransition> = {
  idle: {
    y: [0, -1.5, 0],
    x: 0,
    rotate: 0,
    scale: 1,
    scaleX: 1,
    scaleY: 1,
    transition: { default: { duration: 0.4 }, y: { duration: 3.4, repeat: Infinity, ease: "easeInOut" } },
  },
  wobble: { rotate: [0, -9, 9, -9, 9, 0], transition: { duration: 0.6, repeat: Infinity } },
  pop: { scale: 1.1, y: -4 },
  sleep: { scaleY: [1, 0.96, 1], transition: { duration: 3, repeat: Infinity } },
  bounce: { y: [0, -9, 0], scaleY: [1, 1.05, 0.95], transition: { duration: 0.5, repeat: Infinity } },
  shake: { x: [0, -2.5, 2.5, -2.5, 2.5, 0], transition: { duration: 0.35, repeat: Infinity } },
  droop: { y: [0, 2, 0], scaleY: [1, 0.95, 1], transition: { duration: 3.5, repeat: Infinity } },
  scrollDown: { y: [0, 4, 0], scaleY: [1, 1.08, 1], scaleX: [1, 0.96, 1], transition: { duration: 0.5, repeat: Infinity } },
  scrollUp: { y: [0, -5, 0], scaleY: [1, 0.92, 1], scaleX: [1, 1.05, 1], transition: { duration: 0.5, repeat: Infinity } },
  skim: { x: [-4, 4, -4], rotate: [-4, 4, -4], transition: { duration: 0.6, repeat: Infinity } },
  sway: { x: [-3, 3, -3], transition: { duration: 1.4, repeat: Infinity } },
};

// ── Live mascot ───────────────────────────────────────────────────────────
/**
 * A monochrome blob that lives in the corner and has feelings.
 *
 * Under the faces sits a small emotional model: every reaction nudges a mood (valence × arousal)
 * that decays over time and drives his resting face, idle faces, breathing, blinking and how
 * soon he gets sleepy. Faces have priorities so strong feelings aren't interrupted by trivia, and
 * he remembers how fond he is of you between visits.
 *
 * - Spin: grab and drag for a free 360° spin with momentum. Double-click for a flip.
 * - Pat him: happy → love → annoyed → angry → sulking. Pat or hover a sulking mascot to make up.
 * - Keyboard: Enter, Escape, Backspace, Tab, ⌘K, typing, arrows, key-mashing.
 * - Hover: curious → shy → love; in and out quickly → suspicious; links → curious.
 * - Lunge the cursor at him and he flinches. Leave the window and he gets sad, then cries.
 * - Text selection, scrolling, theme changes, tab return, idle yawns and sleep.
 */
export function Mascot() {
  const ref = useRef<HTMLDivElement>(null);
  const [override, setOverride] = useState<string | null>(null);
  const [idleName, setIdleName] = useState("Neutral");
  const [blink, setBlink] = useState(false);
  const [energy, setEnergy] = useState<Energy>("mid");
  const [grabbing, setGrabbing] = useState(false);
  const [scrollBody, setScrollBody] = useState<Body | undefined>();
  const [speech, setSpeech] = useState<string | null>(null);
  const pathname = usePathname();
  // The scroll hint is about the home page: never show it anywhere else.
  const bubble = pathname === "/" ? speech : null;

  const eyeX = useMotionValue(0);
  const eyeY = useMotionValue(0);
  const sx = useSpring(eyeX, { stiffness: 260, damping: 20 });
  const sy = useSpring(eyeY, { stiffness: 260, damping: 20 });
  const tilt = useMotionValue(0);
  const sTilt = useSpring(tilt, { stiffness: 120, damping: 14 });
  const yaw = useMotionValue(0);
  const pitch = useMotionValue(0);
  const hopY = useMotionValue(0);
  const hopS = useMotionValue(1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const timers: Record<string, ReturnType<typeof setTimeout> | undefined> = {};
    const setT = (key: string, fn: () => void, ms: number) => {
      clearTimeout(timers[key]);
      timers[key] = setTimeout(fn, ms);
    };
    const clearT = (...keys: string[]) => keys.forEach((k) => clearTimeout(timers[k]));

    const memory = loadMemory();
    const hour = new Date().getHours();
    const night = hour >= 23 || hour < 5;
    const mood = { v: 0, a: 0 };
    let rest = "Neutral";
    let trying = false; // an idle "try-on" face is showing
    let energyNow: Energy = "mid";
    let dirty = false;

    let current: string | null = null; // the expression currently forced, if any
    let groggy = false; // the yawn after being woken up
    let inertia = 0;
    let velYaw = 0;
    let lastMove = Date.now();
    let lastWake = 0;
    let lastBlink = 0;
    let lastFlinch = 0;
    let hiddenAt = 0;
    let hovering = false;
    let down: { x: number; y: number; interactive: boolean } | null = null;
    let dragging = false;
    let lastScrollY = window.scrollY;
    let lastScrollT = performance.now();
    let maxScrolled = 0;
    let fastScrolls: number[] = [];
    let slowStreak = 0;
    let skimSide = 1;
    let atBottom = false;
    let clicks: number[] = [];
    let pats: number[] = [];
    let keys: number[] = [];
    let enters: number[] = [];
    let yawAnim: { stop: () => void } | undefined;
    let pitchAnim: { stop: () => void } | undefined;
    let grab: { id: number; sx: number; sy: number; lx: number; ly: number; moved: boolean; spun: number } | null =
      null;
    const focus = { x: 0, y: 0 }; // where the eyes are pointed (before micro-saccades)
    let center = { x: 0, y: 0 };
    let prevDist = Infinity;
    let prevT = performance.now();

    const measure = () => {
      const r = el.getBoundingClientRect();
      center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    measure();

    // ── Feelings ─────────────────────────────────────────────────────────
    const feel = (name: string) => {
      const f = AFFECT[name];
      if (!f) return;
      mood.v = clamp(mood.v + f[0], -1, 1);
      mood.a = clamp(mood.a + f[1], -1, 1);
    };
    const fond = (d: number) => {
      memory.aff = clamp(memory.aff + d, 0, 1);
      dirty = true;
    };
    const valence = () => mood.v + (memory.aff - 0.3) * 0.3; // fondness lifts his baseline

    // ── Blinking & gaze ──────────────────────────────────────────────────
    const doBlink = (twice = false) => {
      if (reduce) return;
      lastBlink = Date.now();
      setBlink(true);
      const hold = mood.a < -0.3 ? 240 : 110; // slow, heavy blinks when tired
      setT(
        "blinkOpen",
        () => {
          setBlink(false);
          if (twice) setT("blink2", () => doBlink(false), 150);
        },
        hold
      );
    };
    const gaze = (x: number, y: number) => {
      const jumpDist = Math.hypot(x - focus.x, y - focus.y);
      focus.x = x;
      focus.y = y;
      eyeX.set(x);
      eyeY.set(y);
      // People tend to blink on big gaze shifts.
      if (jumpDist > 6 && Date.now() - lastBlink > 900 && Math.random() < 0.35) doBlink();
    };

    // Show a named expression. ms = 0 keeps it until something clears it. A weaker face can't
    // replace a stronger one unless forced. Returns whether it was shown.
    const show = (name: string, ms = 0, then?: () => void, force = false) => {
      if (!force && current && current !== name && prio(current) > prio(name)) return false;
      clearT("show");
      if (current !== name) feel(name);
      current = name;
      setOverride(name);
      const glance = BY_NAME[name]?.look;
      if (glance) gaze(glance[0], glance[1]);
      if (ms > 0) {
        timers.show = setTimeout(() => {
          current = null;
          setOverride(null);
          then?.();
        }, ms);
      }
      return true;
    };
    // Clear the forced expression (only if it is one of `names`, when given).
    const clear = (...names: string[]) => {
      if (names.length && (current === null || !names.includes(current))) return;
      clearT("show");
      current = null;
      setOverride(null);
    };
    const hop = () => {
      if (reduce) return;
      animate(hopY, [0, -18, 0, -7, 0], { duration: 0.65 });
      animate(hopS, [1, 1.08, 0.92, 1.02, 1], { duration: 0.65 });
    };
    const sulk = () => {
      pats = [];
      show("Sulking", 2600);
    };

    const trySleep = () => {
      if (!show("Sleepy")) setT("sleep", trySleep, 2000);
    };
    // Any activity: keeps him awake. Throttled; waking from sleep leaves him groggy for a moment.
    const wake = () => {
      if (current === "Sleepy") {
        clear();
        groggy = true;
        show("Yawning", 1300, () => (groggy = false));
      } else if (current === "Yawning" && !groggy) {
        clear();
      }
      const now = Date.now();
      if (now - lastWake < 300) return;
      lastWake = now;
      const sleepy = night || mood.a < -0.3;
      const wired = mood.a > 0.3 ? 4000 : 0;
      setT("yawn", () => current === null && show("Yawning", 2200), (sleepy ? 4500 : 6500) + wired);
      setT("sleep", trySleep, (sleepy ? 6500 : 9000) + wired);
    };
    const stopSpin = () => {
      cancelAnimationFrame(inertia);
      yawAnim?.stop();
      pitchAnim?.stop();
      clearT("return");
    };
    const turnToFront = () => {
      yawAnim = animate(yaw, Math.round(yaw.get() / 360) * 360, { type: "spring", stiffness: 55, damping: 13 });
      pitchAnim = animate(pitch, 0, { type: "spring", stiffness: 70, damping: 13 });
    };
    const scheduleReturn = () => setT("return", turnToFront, RETURN_AFTER_MS);
    const look = (clientX: number, clientY: number) => {
      const dx = clientX - center.x;
      const dy = clientY - center.y;
      const dist = Math.hypot(dx, dy) || 1;
      const strength = clamp(dist / 250, 0, 1);
      gaze((dx / dist) * EYE_RANGE * strength, (dy / dist) * EYE_RANGE * strength);
      tilt.set(clamp(dx / 60, -12, 12));
    };
    const isInteractive = (t: EventTarget | null) =>
      t instanceof Element && !el.contains(t) && !!t.closest("a, button, [role='button'], input, textarea, select, summary");

    // ── Patting: happier, then annoyed, then angry. Friends tolerate more. ──
    const onPat = () => {
      const now = Date.now();
      // Making up: a gentle pat while he's sulking or sad wins him back.
      if (current === "Sulking" || current === "Sad" || current === "Crying") {
        pats = [now];
        mood.v = clamp(mood.v + 0.35, -1, 1);
        fond(0.02);
        show("Shy", 1200, () => {
          show("Happy", 1000);
          hop();
        }, true);
        return;
      }
      pats = [...pats.filter((t) => now - t < 6000), now];
      const n = pats.length;
      const tol = Math.round(memory.aff * 2);
      if (n >= 10 + tol) {
        show("Furious", 2600, sulk, true);
        fond(-0.05);
      } else if (n >= 8 + tol) {
        show("Angry", 2600, sulk, true);
        fond(-0.04);
      } else if (n >= 6 + tol) show("Annoyed", 1600, undefined, true);
      else if (n >= 4) {
        show("Love", 1500, undefined, true);
        hop();
        fond(0.03);
      } else {
        show("Happy", 1100, undefined, true);
        hop();
        fond(0.015);
      }
    };

    // ── Grabbing him: free 360° rotation ─────────────────────────────────
    const onGrabDown = (e: PointerEvent) => {
      stopSpin();
      clearT("hover1", "hover2");
      velYaw = 0;
      grab = { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, spun: 0 };
      el.setPointerCapture(e.pointerId);
      setGrabbing(true);
      wake();
      // Grabbing him mid-tantrum only makes it worse.
      if (prio(current) >= 8) show("Furious", 2000, sulk, true);
      else show("Surprised");
    };
    const onGrabMove = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return;
      const dx = e.clientX - grab.lx;
      const dy = e.clientY - grab.ly;
      grab.lx = e.clientX;
      grab.ly = e.clientY;
      if (Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) > 4) grab.moved = true;
      const dYaw = dx * SPIN_SPEED;
      yaw.set(yaw.get() + dYaw);
      pitch.set(clamp(pitch.get() + dy * 0.5, -50, 50));
      velYaw = velYaw * 0.6 + dYaw * 0.4;
      grab.spun += Math.abs(dYaw);
      wake();
      if (grab.spun > DIZZY_AFTER_DEG && current !== "Dizzy") show("Dizzy");
    };
    const onGrabUp = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return;
      const g = grab;
      grab = null;
      setGrabbing(false);
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      wake();

      if (!g.moved) {
        clear("Surprised");
        onPat();
        scheduleReturn();
        return;
      }
      let spun = g.spun;
      const step = () => {
        yaw.set(yaw.get() + velYaw);
        spun += Math.abs(velYaw);
        velYaw *= 0.95;
        if (spun > DIZZY_AFTER_DEG && current !== "Dizzy") show("Dizzy");
        if (Math.abs(velYaw) > 0.1) {
          inertia = requestAnimationFrame(step);
        } else {
          if (spun > DIZZY_AFTER_DEG) show("Dizzy", 1600, undefined, true);
          else clear("Surprised", "Dizzy");
          scheduleReturn();
        }
      };
      inertia = requestAnimationFrame(step);
    };
    const onFlip = () => {
      stopSpin();
      yawAnim = animate(yaw, yaw.get() + 360, { duration: 0.9, ease: [0.3, 1.4, 0.5, 1] });
      show("Laughing", 1300, undefined, prio(current) < 8);
      scheduleReturn();
    };

    // ── Hovering him ─────────────────────────────────────────────────────
    const onEnter = () => {
      hovering = true;
      if (grab) return;
      const now = Date.now();
      enters = [...enters.filter((t) => now - t < 3000), now];
      if (enters.length >= 3) {
        enters = [];
        show("Suspicious", 2200);
        return;
      }
      show("Curious");
      const fondness = memory.aff * 1500; // warms up to you faster the fonder he is
      setT(
        "hover1",
        () => {
          // Staying with him while he sulks softens him up.
          const makeUp = current === "Sulking";
          if (show("Shy", 0, undefined, makeUp) && makeUp) mood.v = clamp(mood.v + 0.25, -1, 1);
        },
        1800 - fondness * 0.4
      );
      setT(
        "hover2",
        () => {
          if (show("Love")) fond(0.01);
        },
        4200 - fondness
      );
    };
    const onHoverLeave = () => {
      hovering = false;
      clearT("hover1", "hover2");
      clear("Curious", "Shy", "Love");
    };

    // ── Pointer anywhere else ────────────────────────────────────────────
    const onMove = (e: PointerEvent) => {
      wake();
      lastMove = Date.now();
      clearT("away", "cry");
      if (current === "Sad" || current === "Crying") {
        // You came back!
        show("Happy", 1200, undefined, true);
        hop();
      }
      if (grab) return;
      look(e.clientX, e.clientY);

      // Flinch when the cursor lunges at him.
      const t = performance.now();
      const dist = Math.hypot(e.clientX - center.x, e.clientY - center.y);
      const approach = (prevDist - dist) / Math.max(t - prevT, 1);
      prevDist = dist;
      prevT = t;
      if (!hovering && dist < 150 && approach > 2.2 && lastMove - lastFlinch > 2500 && show("Surprised", 450)) {
        lastFlinch = lastMove;
        tilt.set(e.clientX > center.x ? -12 : 12);
        doBlink();
      }

      if (down && !dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > DRAG_THRESHOLD) {
        // Dragging on the page is usually selecting text: just watch, the selection handler reacts.
        dragging = true;
        clearT("press");
        clear("Surprised", "Determined");
      } else if (!down) {
        clear("Looking");
      }
    };
    const onOver = (e: PointerEvent) => {
      if (isInteractive(e.target) && current === null) show("Curious", 1400);
    };
    const onDown = (e: PointerEvent) => {
      if (grab) return;
      const interactive = isInteractive(e.target);
      down = { x: e.clientX, y: e.clientY, interactive };
      dragging = false;
      look(e.clientX, e.clientY);
      wake();
      lastMove = Date.now();
      if (interactive) {
        show("Jealous", 1800); // you are paying attention to something else
      } else {
        show("Surprised");
        setT("press", () => down && !dragging && show("Determined"), 700);
      }
    };
    const onUp = (e: PointerEvent) => {
      if (grab || !down) return;
      const wasDrag = dragging;
      const interactive = down.interactive;
      down = null;
      dragging = false;
      clearT("press");
      look(e.clientX, e.clientY);
      wake();
      if (interactive) return;
      clear("Surprised", "Determined");

      // Taps on the page never upset him; only touching him can.
      if (wasDrag) return;
      const now = Date.now();
      clicks = [...clicks.filter((t) => now - t < 1500), now];
      if (clicks.length >= 5) {
        clicks = [];
        if (show("Excited", 1200)) hop();
      } else if (show("Happy", 1100)) {
        hop();
      }
    };
    const onContext = () => show("Suspicious", 1500);
    const onScroll = () => {
      const now = performance.now();
      const dy = window.scrollY - lastScrollY;
      const dt = Math.max(now - lastScrollT, 1);
      lastScrollY = window.scrollY;
      lastScrollT = now;
      if (window.scrollY > 40) hideHint();
      if (Math.abs(dy) < 2) return;
      wake();
      lastMove = Date.now();

      const speed = Math.abs(dy) / dt; // px per ms
      const dir = dy > 0 ? 1 : -1;
      maxScrolled = Math.max(maxScrolled, window.scrollY);
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;
      const top = window.scrollY <= 2;

      // Strong moods (angry, sulking, sad...) ignore scrolling.
      if (prio(current) > 3) return;

      if (bottom && !atBottom) {
        atBottom = true;
        show("Proud", 1800);
        return;
      }
      if (!bottom) atBottom = false;
      if (top && maxScrolled > 600) {
        maxScrolled = 0;
        if (show("Happy", 1300)) hop();
        return;
      }

      // Fast flicks: surprised, and dizzy if it keeps going
      fastScrolls = [...fastScrolls.filter((t) => now - t < 800), ...(speed > 1.8 ? [now] : [])];
      slowStreak = speed < 0.6 ? slowStreak + 1 : 0;

      // Body reacts to direction: leans/stretches down or up, head pitches, skim sways
      const nudge = (b: Body) => {
        setScrollBody(b);
        setT("scrollBody", () => setScrollBody(undefined), 700);
        pitchAnim?.stop();
        pitchAnim = animate(pitch, dir * clamp(12 + speed * 12, 12, 35), { type: "spring", stiffness: 120, damping: 14 });
        setT(
          "scrollPitch",
          () => {
            pitchAnim = animate(pitch, 0, { type: "spring", stiffness: 70, damping: 13 });
          },
          500
        );
      };

      // Eyes and head follow the direction, scaled by speed
      focus.y = dir * EYE_RANGE * clamp(0.4 + speed, 0.4, 1);
      eyeY.set(focus.y);
      tilt.set(dir * clamp(speed * 8, 0, 10));

      if (fastScrolls.length >= 6) {
        show("Dizzy", 1200);
      } else if (speed > 1.8) {
        show("Surprised", 500);
      } else if (slowStreak >= 6) {
        // Slow and steady: skimming, eyes darting left and right
        skimSide = -skimSide;
        focus.x = skimSide * EYE_RANGE * 0.8;
        eyeX.set(focus.x);
        nudge("skim");
        show("Reading", 600);
      } else {
        focus.x = 0;
        eyeX.set(0);
        nudge(dir > 0 ? "scrollDown" : "scrollUp");
        show("Looking", 500);
      }
    };
    const onLeave = () => {
      gaze(0, 0);
      tilt.set(0);
      prevDist = Infinity;
      // Left alone: sad after a moment, crying after a while
      setT("away", () => show("Sad"), 2500);
      setT(
        "cry",
        () => {
          if (show("Crying")) fond(-0.01);
        },
        9000
      );
    };

    // ── Keyboard ─────────────────────────────────────────────────────────
    const onKey = (e: KeyboardEvent) => {
      wake();
      lastMove = Date.now();
      const now = Date.now();
      keys = [...keys.filter((t) => now - t < 2000), now];
      if (keys.length >= 14) {
        keys = [];
        if (show("Excited", 1500)) hop();
        return;
      }
      const k = e.key;
      const arrows: Record<string, [number, number]> = {
        ArrowLeft: [-EYE_RANGE, 0],
        ArrowRight: [EYE_RANGE, 0],
        ArrowUp: [0, -EYE_RANGE],
        ArrowDown: [0, EYE_RANGE],
      };
      if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === "k") show("Thinking", 1600);
      else if (k === "Enter") {
        if (show("Excited", 1200)) hop();
      } else if (k === "Escape") show("Scared", 1100, () => show("Phew", 1200));
      else if (k === "Backspace" || k === "Delete") show("Nervous", 900);
      else if (k === "Tab") show("Confused", 1200);
      else if (k in arrows) gaze(arrows[k][0], arrows[k][1]);
      else if (k.length === 1) {
        if (show("Focused", 700)) gaze(0, EYE_RANGE);
      }
    };

    // ── Selecting text ───────────────────────────────────────────────────
    const onSelection = () => {
      const sel = document.getSelection();
      const text = sel?.toString().trim() ?? "";
      if (sel && !sel.isCollapsed && text.length > 0 && sel.rangeCount > 0) {
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        look(rect.left + rect.width / 2, rect.top + rect.height / 2);
        wake();
        lastMove = Date.now();
        show(text.length > 200 ? "Starstruck" : text.length > 60 ? "Impressed" : "Reading");
      } else {
        clear("Reading", "Impressed", "Starstruck");
      }
    };

    // ── Misc smarts ──────────────────────────────────────────────────────
    const onVisible = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        saveMemory(memory);
        return;
      }
      wake();
      // Long absence: overjoyed. Short: a happy hop.
      const long = hiddenAt && Date.now() - hiddenAt > 60_000;
      if (show(long ? "Excited" : "Happy", 1200)) hop();
    };
    const themeObserver = new MutationObserver(() => {
      doBlink();
      show("Surprised", 700);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    // Greeting depends on how well he knows you.
    const away = memory.last ? Date.now() - memory.last : 0;
    memory.visits += 1;
    memory.last = Date.now();
    dirty = true;
    const cheer = () => {
      if (show("Happy", 1000)) hop();
    };
    setT(
      "greet",
      () => {
        if (memory.visits === 1) show("Curious", 1100, () => show("Shy", 1200, cheer));
        else if (night) show("Yawning", 1500, cheer);
        else if (show(memory.aff > 0.45 && away > 86_400_000 ? "Love" : "Excited", 1500)) hop(); // missed you
      },
      700
    );

    // First landing on the home page this session: ask the visitor to scroll down.
    // He stops asking once they scroll, or after a while.
    const HINT_KEY = "mascot:scroll-hint";
    let hinting = false;
    const hideHint = () => {
      if (!hinting) return;
      hinting = false;
      clearT("hintOff");
      setSpeech(null);
    };
    let hintSeen = true;
    try {
      hintSeen = sessionStorage.getItem(HINT_KEY) === "1";
    } catch {}
    const canScroll = document.documentElement.scrollHeight > window.innerHeight + 200;
    if (!hintSeen && window.location.pathname === "/" && window.scrollY < 40 && canScroll) {
      setT(
        "hint",
        () => {
          if (window.scrollY > 40) return;
          try {
            sessionStorage.setItem(HINT_KEY, "1");
          } catch {}
          hinting = true;
          setSpeech(memory.visits === 1 ? "Hi, scroll for more 👇" : "Scroll for more 👇");
          show("Excited", 1200);
          setT("hintOff", hideHint, 9000);
        },
        memory.visits === 1 ? 3400 : 2400
      );
    }

    // Mood drifts back to calm; resting face, breathing and memory follow.
    const tick = setInterval(() => {
      mood.v *= 0.95;
      mood.a *= 0.9;
      const nextRest = restFace(valence(), mood.a);
      if (nextRest !== rest) {
        rest = nextRest;
        if (!trying) setIdleName(rest);
      }
      const e = current === "Sleepy" ? "low" : energyOf(mood.a);
      if (e !== energyNow) {
        energyNow = e;
        setEnergy(e);
      }
      if (dirty) {
        dirty = false;
        saveMemory(memory);
      }
    }, 1200);

    // Looks around and tries on faces that fit his mood when nothing is happening.
    const scheduleLook = () => {
      setT(
        "look",
        () => {
          if (!grab && !down && current === null && Date.now() - lastMove > 3000) {
            gaze((Math.random() - 0.5) * 2 * EYE_RANGE, (Math.random() - 0.5) * EYE_RANGE);
            tilt.set((Math.random() - 0.5) * 10);
            if (Math.random() < 0.6) {
              trying = true;
              setIdleName(pickIdle(valence(), mood.a));
              setT(
                "face",
                () => {
                  trying = false;
                  setIdleName(rest);
                },
                1600 + Math.random() * 1400
              );
            }
          }
          scheduleLook();
        },
        3500 + Math.random() * 3500
      );
    };
    // Natural blinking: irregular, sometimes doubled, faster when nervous, slower when tired.
    const scheduleBlink = () => {
      const nervous = current !== null && ["Scared", "Nervous", "Suspicious", "Confused", "Furious"].includes(current);
      const base = nervous ? 900 : mood.a < -0.3 ? 4200 : 2600;
      setT(
        "blink",
        () => {
          if (current !== "Sleepy") doBlink(Math.random() < 0.18);
          scheduleBlink();
        },
        base + Math.random() * base * 1.1
      );
    };
    // Tiny eye movements so he never looks frozen, even when you hold still.
    const scheduleSaccade = () => {
      setT(
        "saccade",
        () => {
          if (!grab && current !== "Sleepy" && Date.now() - lastMove > 1200) {
            eyeX.set(focus.x + (Math.random() - 0.5) * 1.6);
            eyeY.set(focus.y + (Math.random() - 0.5) * 1.2);
          }
          scheduleSaccade();
        },
        500 + Math.random() * 1300
      );
    };
    if (!reduce) {
      scheduleBlink();
      scheduleLook();
      scheduleSaccade();
    }

    const onPageHide = () => saveMemory(memory);

    el.addEventListener("pointerdown", onGrabDown);
    el.addEventListener("pointermove", onGrabMove);
    el.addEventListener("pointerup", onGrabUp);
    el.addEventListener("pointercancel", onGrabUp);
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onHoverLeave);
    el.addEventListener("dblclick", onFlip);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onLeave, { passive: true });
    window.addEventListener("contextmenu", onContext);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("pagehide", onPageHide);
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("selectionchange", onSelection);
    document.addEventListener("visibilitychange", onVisible);
    wake();

    return () => {
      stopSpin();
      themeObserver.disconnect();
      clearInterval(tick);
      Object.values(timers).forEach((t) => clearTimeout(t));
      saveMemory(memory);
      el.removeEventListener("pointerdown", onGrabDown);
      el.removeEventListener("pointermove", onGrabMove);
      el.removeEventListener("pointerup", onGrabUp);
      el.removeEventListener("pointercancel", onGrabUp);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onHoverLeave);
      el.removeEventListener("dblclick", onFlip);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onLeave);
      window.removeEventListener("contextmenu", onContext);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pagehide", onPageHide);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("selectionchange", onSelection);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [eyeX, eyeY, tilt, yaw, pitch, hopY, hopS]);

  const expr = BY_NAME[override ?? idleName] ?? BY_NAME.Neutral;

  return (
    <div
      ref={ref}
      role="img"
      aria-label={`Mascot, feeling ${expr.name.toLowerCase()}. Pat him, drag to spin him, double-click to flip him.`}
      className={`fixed right-3 bottom-3 z-40 size-20 touch-none select-none sm:right-5 sm:bottom-5 sm:size-24 print:hidden ${
        grabbing ? "cursor-grabbing" : "cursor-grab"
      }`}
    >
      <MascotFigure
        expr={expr}
        closed={blink}
        sx={sx}
        sy={sy}
        sTilt={sTilt}
        yaw={yaw}
        pitch={pitch}
        hopY={hopY}
        hopS={hopS}
        energy={energy}
        bodyOverride={scrollBody}
      />
      <AnimatePresence>
        {bubble && (
          <motion.div
            key={bubble}
            role="status"
            initial={{ opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 380, damping: 24 }}
            className="pointer-events-none absolute right-1 bottom-full mb-2 origin-bottom-right whitespace-nowrap rounded-xl border border-edge bg-background px-3 py-1.5 font-mono text-xs text-foreground shadow-sm"
          >
            {bubble}
            <span className="absolute -bottom-[5px] right-6 size-2.5 rotate-45 border-r border-b border-edge bg-background" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Drawing ───────────────────────────────────────────────────────────────
type FigureProps = {
  expr: Expression;
  closed: boolean;
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  sTilt: MotionValue<number>;
  yaw: MotionValue<number>;
  pitch: MotionValue<number>;
  hopY: MotionValue<number>;
  hopS: MotionValue<number>;
  energy?: Energy;
  still?: boolean;
  bodyOverride?: Body;
};

/** One expression feature, projected onto the sphere every frame. */
function Feat({
  f,
  yaw,
  pitch,
  sx,
  sy,
  blink,
}: {
  f: Feature;
  yaw: MotionValue<number>;
  pitch: MotionValue<number>;
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  blink: MotionValue<number>;
}) {
  const inputs = [yaw, pitch, sx, sy, blink] as MotionValue<number>[];
  const d = useTransform(inputs, (v: number[]) => {
    const a = faceAngles(v);
    return featurePath(f, a.yaw, a.pitch, v[4]);
  });
  const opacity = useTransform(inputs, (v: number[]) => {
    const a = faceAngles(v);
    return clamp(project(f.cLon, f.cLat, a.yaw, a.pitch).z * 5, 0, 1) * f.opacity;
  });
  const color = f.color ?? INK;
  return (
    <motion.path
      d={d}
      style={{ opacity, fill: f.closed ? color : "none", stroke: f.closed ? "none" : color }}
      strokeWidth={f.stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** Animated mouth, projected onto the sphere like the eyes. */
function Mouth({
  kind,
  t,
  yaw,
  pitch,
  sx,
  sy,
}: {
  kind: MouthKind;
  t: MotionValue<number>;
  yaw: MotionValue<number>;
  pitch: MotionValue<number>;
  sx: MotionValue<number>;
  sy: MotionValue<number>;
}) {
  const inputs = [yaw, pitch, sx, sy, t] as MotionValue<number>[];
  const d = useTransform(inputs, (v: number[]) => {
    const a = faceAngles(v);
    const g = mouthGeom(kind, v[4]);
    return artPath(g.pts, g.closed, a.yaw, a.pitch);
  });
  const opacity = useTransform(inputs, (v: number[]) => {
    const a = faceAngles(v);
    return clamp(project(MOUTH_CENTER[0], MOUTH_CENTER[1], a.yaw, a.pitch).z * 5, 0, 1);
  });
  const filled = FILLED_MOUTHS.includes(kind);
  return (
    <motion.path
      d={d}
      style={{ opacity, fill: filled ? INK : "none", stroke: filled ? "none" : INK }}
      strokeWidth={filled ? 0 : mouthGeom(kind, 0).stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

const HEART = "M0 3C-6 -2 -4 -6 0 -3C4 -6 6 -2 0 3Z";
const SPARK = "M0 -5L1.2 -1.2L5 0L1.2 1.2L0 5L-1.2 1.2L-5 0L-1.2 -1.2Z";
const DROP = "M0 -4Q3.5 1 0 3.5Q-3.5 1 0 -4Z";
const VEIN = "M70 20q5 2 3 7M80 18q-5 3-3 8M72 30q4-3 8 1M82 27q-4-3-8 1";
const box = { transformBox: "fill-box", transformOrigin: "center" } as const;
// Effects use the page's foreground with a thin background halo, so they read on the body and off it.
const ink = { fill: FX, stroke: HALO, strokeWidth: 0.9, paintOrder: "stroke" } as const;

/** Little flat effects around the head: tears, hearts, sparkles, "?", anger veins, steam, z's. */
function FxLayer({ kinds, yaw }: { kinds: Fx[]; yaw: MotionValue<number> }) {
  const opacity = useTransform(yaw, (y) => clamp(Math.cos(rad(y)) * 2, 0, 1));
  const loop = (duration: number, delay = 0) => ({ duration, repeat: Infinity, delay, ease: "easeOut" as const });
  return (
    <motion.g style={{ opacity }}>
      {kinds.includes("hearts") &&
        [
          [72, 20, 0],
          [84, 30, 0.5],
          [62, 14, 1],
        ].map(([x, y, delay]) => (
          <g key={`h${x}`} transform={`translate(${x} ${y})`}>
            <motion.path
              d={HEART}
              initial={{ opacity: 0 }}
              animate={{ y: [0, -14], opacity: [0, 1, 0], scale: [0.6, 1.2] }}
              transition={loop(1.6, delay)}
              style={{ ...box, ...ink }}
            />
          </g>
        ))}
      {kinds.includes("sparkles") &&
        [
          [86, 24, 0],
          [20, 30, 0.4],
          [84, 66, 0.8],
          [14, 62, 1.2],
        ].map(([x, y, delay]) => (
          <g key={`s${x}`} transform={`translate(${x} ${y})`}>
            <motion.path
              d={SPARK}
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.1, 0], rotate: [0, 45] }}
              transition={{ duration: 1.2, repeat: Infinity, delay }}
              style={{ ...box, ...ink }}
            />
          </g>
        ))}
      {kinds.includes("tears") &&
        [
          [52, 58, 0],
          [78, 56, 0.6],
        ].map(([x, y, delay]) => (
          <g key={`t${x}`} transform={`translate(${x} ${y})`}>
            <motion.path
              d={DROP}
              initial={{ opacity: 0 }}
              animate={{ y: [0, 20], opacity: [1, 0] }}
              transition={loop(1.2, delay)}
              style={ink}
            />
          </g>
        ))}
      {kinds.includes("sweat") && (
        <g transform="translate(86 30)">
          <motion.path
            d={DROP}
            animate={{ y: [0, 5, 0], scale: [1, 1.1, 1] }}
            transition={{ duration: 1.2, repeat: Infinity }}
            style={{ ...box, ...ink }}
          />
        </g>
      )}
      {kinds.includes("question") && (
        <motion.text
          x="82"
          y="26"
          fontSize="20"
          fontWeight="700"
          className="font-mono"
          animate={{ rotate: [-10, 10, -10] }}
          transition={{ duration: 1.4, repeat: Infinity }}
          style={{ ...box, ...ink, strokeWidth: 2 }}
        >
          ?
        </motion.text>
      )}
      {kinds.includes("vein") && (
        <motion.g animate={{ scale: [1, 1.25, 1] }} transition={{ duration: 0.5, repeat: Infinity }} style={box}>
          <path d={VEIN} strokeWidth="4" strokeLinecap="round" fill="none" style={{ stroke: HALO }} />
          <path d={VEIN} strokeWidth="2.2" strokeLinecap="round" fill="none" style={{ stroke: FX }} />
        </motion.g>
      )}
      {kinds.includes("steam") &&
        [
          [30, 20, 0],
          [68, 14, 0.4],
        ].map(([x, y, delay]) => (
          <g key={`st${x}`} transform={`translate(${x} ${y})`}>
            <motion.circle
              r="4"
              initial={{ opacity: 0 }}
              animate={{ y: [0, -14], opacity: [0.5, 0], scale: [0.7, 1.6] }}
              transition={loop(1, delay)}
              style={{ ...box, fill: FX }}
            />
          </g>
        ))}
      {kinds.includes("zzz") &&
        [0, 0.9].map((delay) => (
          <motion.text
            key={delay}
            x="80"
            y="24"
            fontSize={delay ? 10 : 14}
            fontWeight="700"
            className="fill-muted-foreground font-mono"
            initial={{ opacity: 0 }}
            animate={{ y: [24, 4], x: [80, 86], opacity: [0, 1, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, delay }}
          >
            z
          </motion.text>
        ))}
    </motion.g>
  );
}

/** Pure drawing of the blob for an expression and rotation. Shared by the live mascot and the gallery. */
function MascotFigure({
  expr,
  closed,
  sx,
  sy,
  sTilt,
  yaw,
  pitch,
  hopY,
  hopS,
  energy = "mid",
  still,
  bodyOverride,
}: FigureProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `mascot-${uid}`;
  const clipId = `mascot-clip-${uid}`;

  const bodyShiftX = useTransform(sx, (v) => v * 0.6);
  const bodyShiftY = useTransform(sy, (v) => v * 0.5);
  const squash = useTransform(sx, (v) => 1 - Math.abs(v) * 0.012);
  // Shadow shrinks and fades while he's in the air.
  const shadowScale = useTransform(hopY, (y) => 1 + y / 50);
  const shadowOpacity = useTransform(hopY, (y) => 0.14 + y / 250);

  // Faces change behind a quick blink, so swaps read as a change of mind instead of a hard cut.
  const blinkTarget = useMotionValue(1);
  const blink = useSpring(blinkTarget, { stiffness: 700, damping: 45 });
  const closedRef = useRef(closed);
  useEffect(() => {
    closedRef.current = closed;
    blinkTarget.set(closed ? 0.06 : 1);
  }, [closed, blinkTarget]);

  const [shownState, setShown] = useState(expr);
  const shown = still ? expr : shownState;
  const lastSwap = useRef(0);
  useEffect(() => {
    if (still || expr === shownState) return;
    const now = performance.now();
    const quick = now - lastSwap.current < 450 || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    lastSwap.current = now;
    const open = () => blinkTarget.set(closedRef.current ? 0.06 : 1);
    if (!quick) blinkTarget.set(0.06);
    const t = setTimeout(() => {
      setShown(expr);
      open();
    }, quick ? 0 : 75);
    return () => {
      clearTimeout(t);
      open();
    };
  }, [expr, shownState, still, blinkTarget]);

  // Mouth animation phase: loops while the expression has a mouth.
  const mouthT = useMotionValue(0.5);
  useEffect(() => {
    const kind = shown.mouth;
    if (!kind) return;
    if (still || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      mouthT.set(0.5);
      return;
    }
    const wavy = kind === "wavy";
    const controls = animate(mouthT, [0, 1], {
      duration: MOUTH_DUR[kind],
      repeat: Infinity,
      repeatType: wavy ? "loop" : "reverse",
      ease: wavy ? "linear" : "easeInOut",
    });
    return () => controls.stop();
  }, [shown.mouth, mouthT, still]);

  return (
    <motion.svg
      viewBox="0 0 100 100"
      className="mascot size-full overflow-visible text-foreground"
      data-mood={shown.tint}
      style={{ rotate: sTilt }}
      animate={still ? undefined : BODY[bodyOverride ?? shown.body ?? "idle"]}
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="28%" r="80%">
          <stop offset="0%" style={{ stopColor: "var(--m-0)" }} />
          <stop offset="55%" style={{ stopColor: "var(--m-1)" }} />
          <stop offset="100%" style={{ stopColor: "var(--m-2)" }} />
        </radialGradient>
        <clipPath id={clipId}>
          <circle cx={CX} cy={CY} r={R} />
        </clipPath>
      </defs>

      {/* ground shadow */}
      <motion.ellipse
        cx={CX}
        cy="93"
        rx="30"
        ry="4"
        fill="currentColor"
        style={{ scaleX: shadowScale, opacity: shadowOpacity, ...box }}
      />

      <motion.g style={{ y: hopY, scaleY: hopS, transformBox: "fill-box", transformOrigin: "50% 100%" }}>
        <g
          className={still ? undefined : "mascot-breathe"}
          style={still ? undefined : { animationDuration: BREATH[energy] }}
        >
          <motion.g style={{ x: bodyShiftX, y: bodyShiftY, scaleX: squash, ...box }}>
            {/* main body */}
            <circle cx={CX} cy={CY} r={R} fill={`url(#${gradId})`} />
            {/* soft highlight (light source stays fixed) */}
            <ellipse
              cx="36"
              cy="30"
              rx="13"
              ry="7"
              transform="rotate(-25 36 30)"
              style={{ fill: "var(--m-hi)", opacity: "var(--m-hi-o)" }}
            />

            {/* face, wrapped onto the sphere */}
            <g clipPath={`url(#${clipId})`}>
              {shown.features.map((f, i) => (
                <Feat key={`${shown.name}-${i}`} f={f} yaw={yaw} pitch={pitch} sx={sx} sy={sy} blink={blink} />
              ))}
              {shown.mouth && (
                <Mouth key={shown.name} kind={shown.mouth} t={mouthT} yaw={yaw} pitch={pitch} sx={sx} sy={sy} />
              )}
            </g>
          </motion.g>
        </g>
      </motion.g>

      {shown.fx && <FxLayer key={shown.name} kinds={shown.fx} yaw={yaw} />}
    </motion.svg>
  );
}

// ── Gallery ───────────────────────────────────────────────────────────────
const ROTATIONS = [0, 60, 120, 180, 240, 300];

function Preview({ name, yawDeg = 0 }: { name: string; yawDeg?: number }) {
  const zero = useMotionValue(0);
  const one = useMotionValue(1);
  const yaw = useMotionValue(yawDeg);
  return (
    <MascotFigure
      expr={BY_NAME[name]}
      closed={false}
      sx={zero}
      sy={zero}
      sTilt={zero}
      yaw={yaw}
      pitch={zero}
      hopY={zero}
      hopS={one}
      still
    />
  );
}

/** Every expression (numbered, with what triggers it) plus the rotation angles. Used on /mascot. */
export function MascotGallery() {
  return (
    <>
      <div className="screen-line-after flex items-baseline justify-between px-4 py-2 font-mono text-xs text-muted-foreground">
        <span>Expressions</span>
        <span className="text-foreground">{EXPRESSIONS.length} total</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4">
        {EXPRESSIONS.map((e, i) => (
          <div key={e.name} className="relative flex flex-col items-center border-r border-b border-edge p-3 pb-7">
            <div className="size-24">
              <Preview name={e.name} />
            </div>
            <div className="mt-1 font-mono text-sm">{e.name}</div>
            <div className="mt-1 min-h-8 text-center text-[11px] leading-snug text-muted-foreground">{e.trigger}</div>
            <span className="absolute right-2 bottom-2 font-mono text-[10px] font-bold">
              {String(i).padStart(2, "0")}
            </span>
          </div>
        ))}
      </div>

      <div className="screen-line-after px-4 py-2 font-mono text-xs text-muted-foreground">
        Rotation. Drag the corner mascot to spin him freely.
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-6">
        {ROTATIONS.map((deg) => (
          <div key={deg} className="flex flex-col items-center gap-2 border-r border-b border-edge p-4 text-center">
            <div className="size-20">
              <Preview name="Neutral" yawDeg={deg} />
            </div>
            <div className="font-mono text-xs">{deg}°</div>
          </div>
        ))}
      </div>
    </>
  );
}

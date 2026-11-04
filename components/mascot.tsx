"use client";

import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
  type TargetAndTransition,
} from "motion/react";
import { useEffect, useId, useRef, useState } from "react";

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
type Tint = "pink" | "red" | "blue" | "green";
type MouthKind = "smile" | "laugh" | "o" | "breath" | "wavy" | "smirk" | "flat" | "frown" | "tremble" | "grin" | "yawn";
type Fx = "tears" | "sweat" | "hearts" | "sparkles" | "question" | "vein" | "steam" | "zzz";
type Body = "jump" | "wobble" | "pop" | "sleep" | "bounce" | "shake" | "droop" | "sway" | "scrollDown" | "scrollUp" | "skim";
type Expression = {
  name: string;
  tint: Tint;
  ink: string;
  features: Feature[];
  mouth?: MouthKind;
  fx?: Fx[];
  look?: [number, number]; // where the eyes glance when this face is shown
  body?: Body;
  idle: boolean; // may be tried on at random while idle
  trigger: string;
};

const INK = "#3f4a63";
const TINTS: Record<Tint, [string, string, string]> = {
  pink: ["#fbd9ef", "#f5c2e7", "#e79fcf"],
  red: ["#d96a64", "#c4504c", "#a83b3a"],
  blue: ["#d4defe", "#b0c0fc", "#8ea4f2"],
  green: ["#d5f0c4", "#a9d98f", "#82c06a"],
};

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
const white = (cx: number, cy: number, rx: number, ry: number) =>
  makeFeature(ellipsePts(cx, cy, rx, ry, 0), true, { color: "#ffffff" });
const heart = (cx: number, cy: number, size: number) =>
  makeFeature(heartPts(cx, cy, size), true, { color: "#e0457b" });
const star = (cx: number, cy: number, r: number) => makeFeature(starPts(cx, cy, r), true, { color: "#f7c331" });
const blush = (cx: number, cy: number) =>
  makeFeature(ellipsePts(cx, cy, 5, 3, 0), true, { eye: false, color: "#f08ab8", opacity: 0.55 });
const blushBig = (cx: number, cy: number) =>
  makeFeature(ellipsePts(cx, cy, 6.5, 3.8, 0), true, { eye: false, color: "#f08ab8", opacity: 0.75 });

type Opts = {
  tint?: Tint;
  ink?: string;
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
  tint: o.tint ?? "pink",
  ink: o.ink ?? INK,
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
  E("Cool", [P(53, 44, 7, 18, -15), P(70, 48, 7, 16, 15)], { idle: true, tint: "blue", mouth: "smirk" }),

  // ── Reactions ──
  E("Happy", [A(49, 52, 55, 41, 61, 52, 4), A(69, 52, 75, 41, 81, 52, 4), blush(46, 62), blush(84, 62)], {
    mouth: "laugh",
    body: "jump",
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
    trigger: "Drag on the page, click-spam, spin him too much, or scroll very fast.",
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
    trigger: "Press Enter, mash the keyboard, or at the greeting.",
  }),
  E("Suspicious", [P(54, 47, 12, 5, -3), P(74, 46, 12, 5, 3), brow(47, 40, 62, 43), brow(68, 40, 83, 38)], {
    mouth: "flat",
    look: [5, -1],
    idle: true,
    trigger: "Hover in and out of him quickly, or right-click.",
  }),
  E("Jealous", [P(54, 47, 11, 6, 10), P(74, 45, 11, 6, -10), brow(47, 38, 60, 43), brow(69, 43, 82, 38)], {
    tint: "green",
    ink: "#1d4a2f",
    mouth: "frown",
    look: [5, 1],
    trigger: "Click a link or button instead of him.",
  }),
  E("Angry", [L(46, 38, 60, 50, 4.6), L(84, 38, 70, 50, 4.6)], {
    tint: "red",
    ink: "#4a0f0f",
    mouth: "wavy",
    fx: ["vein"],
    body: "shake",
    trigger: "Pat him 8–9 times quickly, or type in CapsLock.",
  }),
  E("Furious", [L(44, 35, 61, 51, 5.4), L(86, 35, 69, 51, 5.4)], {
    tint: "red",
    ink: "#4a0f0f",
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
    tint: "blue",
    mouth: "frown",
    body: "droop",
    trigger: "Move the cursor out of the window for 2.5 seconds.",
  }),
  E("Crying", [P(54, 47, 6, 13, 24), P(74, 46, 6, 13, -24)], {
    tint: "blue",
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
  E("Scared", [white(55, 45, 7.5, 10), O(55, 46, 2.6, 3.6), white(75, 44, 7.5, 10), O(75, 45, 2.6, 3.6)], {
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
const IDLE_POOL = EXPRESSIONS.filter((e) => e.idle && e.name !== "Neutral").map((e) => e.name);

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
const IDLE_BOB: TargetAndTransition = { y: [0, -2, 0], transition: { duration: 3.2, repeat: Infinity } };
function bodyAnim(body?: Body): TargetAndTransition {
  switch (body) {
    case "jump":
      return { y: [0, -18, 0, -7, 0], scaleY: [1, 1.08, 0.92, 1.02, 1], transition: { duration: 0.65 } };
    case "wobble":
      return { rotate: [0, -9, 9, -9, 9, 0], transition: { duration: 0.6, repeat: Infinity } };
    case "pop":
      return { scale: 1.1, y: -4 };
    case "sleep":
      return { scaleY: [1, 0.96, 1], transition: { duration: 3, repeat: Infinity } };
    case "bounce":
      return { y: [0, -9, 0], scaleY: [1, 1.05, 0.95], transition: { duration: 0.5, repeat: Infinity } };
    case "shake":
      return { x: [0, -2.5, 2.5, -2.5, 2.5, 0], transition: { duration: 0.35, repeat: Infinity } };
    case "droop":
      return { y: [0, 2, 0], scaleY: [1, 0.95, 1], transition: { duration: 3.5, repeat: Infinity } };
    case "scrollDown":
      return { y: [0, 4, 0], scaleY: [1, 1.08, 1], scaleX: [1, 0.96, 1], transition: { duration: 0.5, repeat: Infinity } };
    case "scrollUp":
      return { y: [0, -5, 0], scaleY: [1, 0.92, 1], scaleX: [1, 1.05, 1], transition: { duration: 0.5, repeat: Infinity } };
    case "skim":
      return { x: [-4, 4, -4], rotate: [-4, 4, -4], transition: { duration: 0.6, repeat: Infinity } };
    case "sway":
      return { x: [-3, 3, -3], transition: { duration: 1.4, repeat: Infinity } };
    default:
      return IDLE_BOB;
  }
}

// ── Live mascot ───────────────────────────────────────────────────────────
/**
 * A pink blob that lives in the corner.
 * - Spin: grab him and drag for a free 360° spin with momentum. Double-click for a flip.
 * - Pat him: 1–3 happy, 4–5 love, 6–7 annoyed, 8+ angry, then sulking.
 * - Keyboard: Enter, Escape, Backspace, Tab, ⌘K, typing, CapsLock, arrows, key-mashing.
 * - Hover: curious → shy → love; in and out quickly → suspicious; links → curious.
 * - Text selection: he reads it (short), is impressed (longer) or starstruck (very long).
 * - Also: greets you, jealous if you click something else, sad if you leave the window,
 *   proud at the bottom of the page, yawns then sleeps, tries on faces when idle.
 */
export function Mascot() {
  const ref = useRef<HTMLDivElement>(null);
  const [override, setOverride] = useState<string | null>(null);
  const [idleName, setIdleName] = useState("Neutral");
  const [blink, setBlink] = useState(false);
  const [jump, setJump] = useState(0);
  const [grabbing, setGrabbing] = useState(false);
  const [scrollBody, setScrollBody] = useState<Body | undefined>();

  const eyeX = useMotionValue(0);
  const eyeY = useMotionValue(0);
  const sx = useSpring(eyeX, { stiffness: 220, damping: 18 });
  const sy = useSpring(eyeY, { stiffness: 220, damping: 18 });
  const tilt = useMotionValue(0);
  const sTilt = useSpring(tilt, { stiffness: 120, damping: 14 });
  const yaw = useMotionValue(0);
  const pitch = useMotionValue(0);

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

    let current: string | null = null; // the expression currently forced, if any
    let inertia = 0;
    let velYaw = 0;
    let lastMove = Date.now();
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

    // Show a named expression. ms = 0 keeps it until something clears it.
    const show = (name: string, ms = 0, then?: () => void) => {
      clearT("show");
      current = name;
      setOverride(name);
      const glance = BY_NAME[name]?.look;
      if (glance) {
        eyeX.set(glance[0]);
        eyeY.set(glance[1]);
      }
      if (ms > 0) {
        timers.show = setTimeout(() => {
          current = null;
          setOverride(null);
          then?.();
        }, ms);
      }
    };
    // Clear the forced expression (only if it is one of `names`, when given).
    const clear = (...names: string[]) => {
      if (names.length && (current === null || !names.includes(current))) return;
      clearT("show");
      current = null;
      setOverride(null);
    };
    const bump = () => setJump((j) => j + 1);

    const wake = () => {
      clear("Sleepy", "Yawning");
      setT("yawn", () => current === null && show("Yawning", 2200), 6500);
      setT("sleep", () => show("Sleepy"), 9000);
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
      const r = el.getBoundingClientRect();
      const dx = clientX - (r.left + r.width / 2);
      const dy = clientY - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy) || 1;
      const strength = clamp(dist / 250, 0, 1);
      eyeX.set((dx / dist) * EYE_RANGE * strength);
      eyeY.set((dy / dist) * EYE_RANGE * strength);
      tilt.set(clamp(dx / 60, -12, 12));
    };
    const isInteractive = (t: EventTarget | null) =>
      t instanceof Element && !el.contains(t) && !!t.closest("a, button, [role='button'], input, textarea, select, summary");

    // ── Patting: gets happier, then annoyed, then angry ──────────────────
    const onPat = () => {
      const now = Date.now();
      pats = [...pats.filter((t) => now - t < 6000), now];
      const n = pats.length;
      if (n >= 10) show("Furious", 2600, () => show("Sulking", 2600));
      else if (n >= 8) show("Angry", 2600, () => show("Sulking", 2600));
      else if (n >= 6) show("Annoyed", 1600);
      else if (n >= 4) {
        show("Love", 1500);
        bump();
      } else {
        show("Happy", 1100);
        bump();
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
      show("Surprised");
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
          if (spun > DIZZY_AFTER_DEG) show("Dizzy", 1600);
          else clear();
          scheduleReturn();
        }
      };
      inertia = requestAnimationFrame(step);
    };
    const onFlip = () => {
      stopSpin();
      yawAnim = animate(yaw, yaw.get() + 360, { duration: 0.9, ease: [0.3, 1.4, 0.5, 1] });
      show("Laughing", 1300);
      scheduleReturn();
    };

    // ── Hovering him ─────────────────────────────────────────────────────
    const onEnter = () => {
      if (grab) return;
      const now = Date.now();
      enters = [...enters.filter((t) => now - t < 3000), now];
      if (enters.length >= 3) {
        enters = [];
        show("Suspicious", 2200);
        return;
      }
      show("Curious");
      setT("hover1", () => show("Shy"), 1800);
      setT("hover2", () => show("Love"), 4200);
    };
    const onHoverLeave = () => {
      clearT("hover1", "hover2");
      clear("Curious", "Shy", "Love");
    };

    // ── Pointer anywhere else ────────────────────────────────────────────
    const onMove = (e: PointerEvent) => {
      wake();
      lastMove = Date.now();
      clearT("away", "cry");
      if (current === "Sad" || current === "Crying") show("Happy", 1200);
      if (grab) return;
      look(e.clientX, e.clientY);
      if (down && !dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > DRAG_THRESHOLD) {
        dragging = true;
        clearT("press");
        show("Dizzy");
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

      const now = Date.now();
      clicks = [...clicks.filter((t) => now - t < 1500), now];
      if (wasDrag) {
        show("Dizzy", 900);
      } else if (clicks.length >= 5) {
        clicks = [];
        show("Dizzy", 1500);
      } else {
        show("Happy", 1100);
        bump();
      }
    };
    const onContext = () => show("Suspicious", 1500);
    const onScroll = () => {
      const now = performance.now();
      const dy = window.scrollY - lastScrollY;
      const dt = Math.max(now - lastScrollT, 1);
      lastScrollY = window.scrollY;
      lastScrollT = now;
      if (Math.abs(dy) < 2) return;
      wake();
      lastMove = Date.now();

      const speed = Math.abs(dy) / dt; // px per ms
      const dir = dy > 0 ? 1 : -1;
      maxScrolled = Math.max(maxScrolled, window.scrollY);
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;
      const top = window.scrollY <= 2;

      // Don't interrupt stronger moods (angry, sulking, ...); only scroll-related faces may be replaced.
      const free = current === null || ["Looking", "Reading", "Surprised", "Dizzy", "Proud", "Happy"].includes(current);
      if (!free) return;

      if (bottom && !atBottom) {
        atBottom = true;
        show("Proud", 1800);
        return;
      }
      if (!bottom) atBottom = false;
      if (top && maxScrolled > 600) {
        maxScrolled = 0;
        show("Happy", 1300);
        bump();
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
        setT("scrollPitch", () => {
          pitchAnim = animate(pitch, 0, { type: "spring", stiffness: 70, damping: 13 });
        }, 500);
      };

      // Eyes and head follow the direction, scaled by speed
      eyeY.set(dir * EYE_RANGE * clamp(0.4 + speed, 0.4, 1));
      tilt.set(dir * clamp(speed * 8, 0, 10));

      if (fastScrolls.length >= 6) {
        show("Dizzy", 1200);
      } else if (speed > 1.8) {
        show("Surprised", 500);
      } else if (slowStreak >= 6) {
        // Slow and steady: skimming, eyes darting left and right
        skimSide = -skimSide;
        eyeX.set(skimSide * EYE_RANGE * 0.8);
        nudge("skim");
        show("Reading", 600);
      } else {
        eyeX.set(0);
        nudge(dir > 0 ? "scrollDown" : "scrollUp");
        show("Looking", 500);
      }
    };
    const onLeave = () => {
      eyeX.set(0);
      eyeY.set(0);
      tilt.set(0);
      // Left alone: sad after a moment, crying after a while
      setT("away", () => show("Sad"), 2500);
      setT("cry", () => show("Crying"), 9000);
    };

    // ── Keyboard ─────────────────────────────────────────────────────────
    const onKey = (e: KeyboardEvent) => {
      wake();
      lastMove = Date.now();
      const now = Date.now();
      keys = [...keys.filter((t) => now - t < 2000), now];
      if (keys.length >= 14) {
        keys = [];
        show("Excited", 1500);
        bump();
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
        show("Excited", 1200);
        bump();
      } else if (k === "Escape") show("Scared", 1100, () => show("Phew", 1200));
      else if (k === "Backspace" || k === "Delete") show("Nervous", 900);
      else if (k === "Tab") show("Confused", 1200);
      else if (k in arrows) {
        eyeX.set(arrows[k][0]);
        eyeY.set(arrows[k][1]);
      } else if (k.length === 1) {
        if (e.getModifierState("CapsLock") && /[A-Z]/.test(k)) show("Angry", 800);
        else {
          show("Focused", 700);
          eyeX.set(0);
          eyeY.set(EYE_RANGE);
        }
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
      if (document.visibilityState === "visible") {
        show("Happy", 1200);
        bump();
        wake();
      }
    };
    const themeObserver = new MutationObserver(() => show("Surprised", 700));
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    setT(
      "greet",
      () => {
        show("Excited", 1400);
        bump();
      },
      700
    );
    // Looks around and tries on faces when nothing is happening
    const scheduleLook = () => {
      setT(
        "look",
        () => {
          if (!grab && !down && current === null && Date.now() - lastMove > 3000) {
            eyeX.set((Math.random() - 0.5) * 2 * EYE_RANGE);
            eyeY.set((Math.random() - 0.5) * EYE_RANGE);
            tilt.set((Math.random() - 0.5) * 10);
            if (Math.random() < 0.6) {
              setIdleName(IDLE_POOL[Math.floor(Math.random() * IDLE_POOL.length)]);
              setT("face", () => setIdleName("Neutral"), 2200);
            }
          }
          scheduleLook();
        },
        3500 + Math.random() * 3500
      );
    };
    const scheduleBlink = () => {
      setT(
        "blink",
        () => {
          setBlink(true);
          setTimeout(() => setBlink(false), 140);
          scheduleBlink();
        },
        2500 + Math.random() * 3000
      );
    };
    if (!reduce) {
      scheduleBlink();
      scheduleLook();
    }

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
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("selectionchange", onSelection);
    document.addEventListener("visibilitychange", onVisible);
    wake();

    return () => {
      stopSpin();
      themeObserver.disconnect();
      Object.values(timers).forEach((t) => clearTimeout(t));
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
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("selectionchange", onSelection);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [eyeX, eyeY, tilt, yaw, pitch]);

  const expr = BY_NAME[override ?? idleName] ?? BY_NAME.Neutral;

  return (
    <div
      ref={ref}
      role="img"
      aria-label="Mascot. Pat him, drag to spin him, double-click to flip him."
      className={`fixed right-3 bottom-3 z-40 size-20 touch-none select-none sm:right-5 sm:bottom-5 sm:size-24 print:hidden ${
        grabbing ? "cursor-grabbing" : "cursor-grab"
      }`}
    >
      <MascotFigure
        expr={expr}
        closed={blink}
        jump={jump}
        sx={sx}
        sy={sy}
        sTilt={sTilt}
        yaw={yaw}
        pitch={pitch}
        bodyOverride={scrollBody}
      />
    </div>
  );
}

// ── Drawing ───────────────────────────────────────────────────────────────
type FigureProps = {
  expr: Expression;
  closed: boolean;
  jump: number;
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  sTilt: MotionValue<number>;
  yaw: MotionValue<number>;
  pitch: MotionValue<number>;
  still?: boolean;
  bodyOverride?: Body;
};

/** One expression feature, projected onto the sphere every frame. */
function Feat({
  f,
  ink,
  yaw,
  pitch,
  sx,
  sy,
  blink,
}: {
  f: Feature;
  ink: string;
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
  const color = f.color ?? ink;
  return (
    <motion.path
      d={d}
      style={{ opacity }}
      fill={f.closed ? color : "none"}
      stroke={f.closed ? "none" : color}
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
  ink,
  yaw,
  pitch,
  sx,
  sy,
}: {
  kind: MouthKind;
  t: MotionValue<number>;
  ink: string;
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
      style={{ opacity }}
      fill={filled ? ink : "none"}
      stroke={filled ? "none" : ink}
      strokeWidth={filled ? 0 : mouthGeom(kind, 0).stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

const HEART = "M0 3C-6 -2 -4 -6 0 -3C4 -6 6 -2 0 3Z";
const SPARK = "M0 -5L1.2 -1.2L5 0L1.2 1.2L0 5L-1.2 1.2L-5 0L-1.2 -1.2Z";
const DROP = "M0 -4Q3.5 1 0 3.5Q-3.5 1 0 -4Z";
const box = { transformBox: "fill-box", transformOrigin: "center" } as const;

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
              fill="#e0457b"
              initial={{ opacity: 0 }}
              animate={{ y: [0, -14], opacity: [0, 1, 0], scale: [0.6, 1.2] }}
              transition={loop(1.6, delay)}
              style={box}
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
              fill="#f7c331"
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.1, 0], rotate: [0, 45] }}
              transition={{ duration: 1.2, repeat: Infinity, delay }}
              style={box}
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
              fill="#6fb8ff"
              initial={{ opacity: 0 }}
              animate={{ y: [0, 20], opacity: [1, 0] }}
              transition={loop(1.2, delay)}
            />
          </g>
        ))}
      {kinds.includes("sweat") && (
        <g transform="translate(86 30)">
          <motion.path
            d={DROP}
            fill="#8fd3ff"
            animate={{ y: [0, 5, 0], scale: [1, 1.1, 1] }}
            transition={{ duration: 1.2, repeat: Infinity }}
            style={box}
          />
        </g>
      )}
      {kinds.includes("question") && (
        <motion.text
          x="82"
          y="26"
          fontSize="20"
          fontWeight="700"
          className="fill-foreground font-mono"
          animate={{ rotate: [-10, 10, -10] }}
          transition={{ duration: 1.4, repeat: Infinity }}
          style={box}
        >
          ?
        </motion.text>
      )}
      {kinds.includes("vein") && (
        <motion.path
          d="M70 20q5 2 3 7M80 18q-5 3-3 8M72 30q4-3 8 1M82 27q-4-3-8 1"
          stroke="#e0453a"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
          animate={{ scale: [1, 1.25, 1] }}
          transition={{ duration: 0.5, repeat: Infinity }}
          style={box}
        />
      )}
      {kinds.includes("steam") &&
        [
          [30, 20, 0],
          [68, 14, 0.4],
        ].map(([x, y, delay]) => (
          <g key={`st${x}`} transform={`translate(${x} ${y})`}>
            <motion.circle
              r="4"
              fill="#ffffff"
              initial={{ opacity: 0 }}
              animate={{ y: [0, -14], opacity: [0.8, 0], scale: [0.7, 1.6] }}
              transition={loop(1, delay)}
              style={box}
            />
          </g>
        ))}
      {kinds.includes("zzz") && (
        <motion.text
          x="80"
          y="24"
          fontSize="14"
          fontWeight="700"
          className="fill-muted-foreground font-mono"
          animate={{ y: [24, 6], opacity: [0, 1, 0] }}
          transition={{ duration: 2.2, repeat: Infinity }}
        >
          z
        </motion.text>
      )}
    </motion.g>
  );
}

/** Pure drawing of the blob for an expression and rotation. Shared by the live mascot and the gallery. */
function MascotFigure({ expr, closed, jump, sx, sy, sTilt, yaw, pitch, still, bodyOverride }: FigureProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `mascot-${uid}`;
  const clipId = `mascot-clip-${uid}`;

  const bodyShiftX = useTransform(sx, (v) => v * 0.6);
  const bodyShiftY = useTransform(sy, (v) => v * 0.5);
  const squash = useTransform(sx, (v) => 1 - Math.abs(v) * 0.012);

  const blinkTarget = useMotionValue(1);
  const blink = useSpring(blinkTarget, { stiffness: 700, damping: 45 });
  useEffect(() => {
    blinkTarget.set(closed ? 0.08 : 1);
  }, [closed, blinkTarget]);

  // Mouth animation phase: loops while the expression has a mouth.
  const mouthT = useMotionValue(0.5);
  useEffect(() => {
    const kind = expr.mouth;
    if (!kind) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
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
  }, [expr.mouth, mouthT]);

  const [c0, c1, c2] = TINTS[expr.tint];

  return (
    <motion.svg
      viewBox="0 0 100 100"
      className="size-full overflow-visible text-foreground"
      style={{ rotate: sTilt }}
      key={jump}
      animate={still ? undefined : bodyAnim(bodyOverride ?? expr.body)}
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="28%" r="80%">
          <stop offset="0%" stopColor={c0} />
          <stop offset="55%" stopColor={c1} />
          <stop offset="100%" stopColor={c2} />
        </radialGradient>
        <clipPath id={clipId}>
          <circle cx={CX} cy={CY} r={R} />
        </clipPath>
      </defs>

      {/* ground shadow */}
      <ellipse cx={CX} cy="93" rx="30" ry="4" fill="currentColor" opacity="0.12" />

      <motion.g style={{ x: bodyShiftX, y: bodyShiftY, scaleX: squash, ...box }}>
        {/* main body */}
        <circle cx={CX} cy={CY} r={R} fill={`url(#${gradId})`} />
        {/* soft highlight (light source stays fixed) */}
        <ellipse cx="36" cy="30" rx="13" ry="7" fill="#fff" opacity="0.35" transform="rotate(-25 36 30)" />

        {/* face, wrapped onto the sphere */}
        <g clipPath={`url(#${clipId})`}>
          {expr.features.map((f, i) => (
            <Feat key={`${expr.name}-${i}`} f={f} ink={expr.ink} yaw={yaw} pitch={pitch} sx={sx} sy={sy} blink={blink} />
          ))}
          {expr.mouth && (
            <Mouth key={expr.name} kind={expr.mouth} t={mouthT} ink={expr.ink} yaw={yaw} pitch={pitch} sx={sx} sy={sy} />
          )}
        </g>
      </motion.g>

      {expr.fx && <FxLayer key={expr.name} kinds={expr.fx} yaw={yaw} />}
    </motion.svg>
  );
}

// ── Gallery ───────────────────────────────────────────────────────────────
const ROTATIONS = [0, 60, 120, 180, 240, 300];

function Preview({ name, yawDeg = 0 }: { name: string; yawDeg?: number }) {
  const zero = useMotionValue(0);
  const yaw = useMotionValue(yawDeg);
  return (
    <MascotFigure
      expr={BY_NAME[name]}
      closed={false}
      jump={0}
      sx={zero}
      sy={zero}
      sTilt={zero}
      yaw={yaw}
      pitch={zero}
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

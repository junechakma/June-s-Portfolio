"use client";
import { useEffect, useRef, useState } from "react";
import { play, unlock, type Sfx } from "./sfx";

/** attract-mode demos play in slow motion so they read as a calm preview; real play is unaffected */
const DEMO_SPEED = 0.6;

export type Input = {
  keys: Set<string>;
  px: number;
  py: number;
  hasPointer: boolean;
  /** true for one frame after the pointer moved — follow the pointer only then, so keys still work */
  moved: boolean;
  down: boolean;
  /** true for one frame after a tap / space / up-arrow press */
  tapped: boolean;
};
export type Theme = { dark: boolean; c: (alpha: number) => string };

export interface Game {
  /** set by the engine for attract-mode demos: the game flies itself */
  auto?: boolean;
  score: number;
  over: boolean;
  /** injected by the engine: silent during the demo, live while the visitor plays */
  sfx?: Sfx;
  /** short status shown in the shared HUD, e.g. lives or wave */
  hud?: string;
  resize(W: number, H: number): void;
  update(dt: number, input: Input): void;
  /** optional: lets the demo be rewound / fast-forwarded like a video */
  snapshot?(): unknown;
  restore?(s: unknown): void;
  draw(ctx: CanvasRenderingContext2D, W: number, H: number, t: Theme): void;
}
export interface GameDef {
  /** stable id, also the high-score storage key */
  id: string;
  title: string;
  hint: string;
  /** plays itself until the visitor taps or presses Enter */
  attract?: boolean;
  /** shown for a few seconds after the visitor takes control, before play begins */
  instructions?: string[];
  /** phone / tablet versions of hint + instructions */
  touchHint?: string;
  touchInstructions?: string[];
  create(): Game;
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
export const lives = (n: number, max: number) => "♥".repeat(Math.max(0, n)) + "♡".repeat(Math.max(0, max - n));

const silent: Sfx = () => {};
const pad = (n: number) => String(Math.max(0, Math.floor(n))).padStart(5, "0");

export const bestKey = (id: string) => `cover-best-${id}`;
export function readBest(id: string, legacyTitle?: string) {
  try {
    return Number(localStorage.getItem(bestKey(id)) ?? (legacyTitle ? localStorage.getItem(`cover-best-${legacyTitle}`) : 0)) || 0;
  } catch { return 0; }
}

/** draw centred text, shrinking the font if it would overflow a narrow (phone) cover */
function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, size: number, bold = false) {
  let px = size;
  ctx.font = `${bold ? "bold " : ""}${px}px monospace`;
  const w = ctx.measureText(text).width;
  if (w > maxW) {
    px = Math.max(8, Math.floor(size * maxW / w));
    ctx.font = `${bold ? "bold " : ""}${px}px monospace`;
  }
  ctx.fillText(text, x, y);
}

const GAME_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "]);

export function GameCanvas({ def, className }: { def: GameDef; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const startRef = useRef<() => void>(() => {});
  const [demo, setDemo] = useState(false);
  /** only grab touch gestures while actually playing, so the page still scrolls over the cover otherwise */
  const [lock, setLock] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    let W = 0, H = 0;
    let status: "idle" | "demo" | "ready" | "playing" | "over" = "idle";
    let history: unknown[] = [];
    let readyT = 0;
    let overAt = 0;
    let touchUI = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
    let game = def.create();
    let raf = 0, last = performance.now(), visible = true;
    let best = readBest(def.id, def.title), newBest = false, helpShown = false;

    const input: Input = { keys: new Set(), px: 0, py: 0, hasPointer: false, moved: false, down: false, tapped: false };

    const theme = (): Theme => {
      const dark = document.documentElement.classList.contains("dark");
      const rgb = dark ? "228,228,231" : "39,39,42";
      return { dark, c: (a) => `rgba(${rgb},${a})` };
    };

    const startDemo = () => {
      game = def.create();
      game.auto = true;
      game.sfx = silent;
      game.resize(W, H);
      history = game.snapshot ? [game.snapshot()] : [];
      status = "demo";
    };

    const resize = () => {
      W = canvas.offsetWidth;
      H = canvas.offsetHeight;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (def.attract) { startDemo(); return; }
      game = def.create();
      game.sfx = silent;
      game.resize(W, H);
      status = "idle";
    };

    const start = () => {
      game = def.create();
      game.sfx = play;
      game.resize(W, H);
      input.keys.clear();
      input.tapped = false;
      newBest = false;
      // the how-to card shows once per visit, restarts go straight in
      status = def.instructions && !helpShown ? "ready" : "playing";
      helpShown = true;
      readyT = 3.5;
      play("start");
    };

    startRef.current = start;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const th = theme();
      ctx.clearRect(0, 0, W, H);

      if (status === "demo") {
        const dir = input.keys.has("ArrowRight") ? 1 : input.keys.has("ArrowLeft") ? -1 : 0;
        if (dir < 0 && game.restore) {
          // rewind: step back through the recorded frames at 2x
          const n = Math.max(1, Math.round(120 * dt));
          for (let k = 0; k < n && history.length > 1; k++) history.pop();
          game.restore(history[history.length - 1]);
        } else if (visible) {
          const steps = dir > 0 ? 4 : 1;
          for (let k = 0; k < steps && !game.over; k++) {
            game.update(dt * DEMO_SPEED, input);
            if (game.snapshot && !game.over) history.push(game.snapshot());
          }
          if (history.length > 2400) history.splice(0, 600);
          if (game.over) startDemo();
        }
      } else if (status === "ready") {
        readyT -= dt;
        if (readyT <= 0) status = "playing";
      } else if (status === "playing") {
        if (visible) game.update(dt, input);
        if (game.over) {
          status = "over";
          overAt = performance.now();
          newBest = game.score > best && game.score > 0;
          if (newBest) {
            best = game.score;
            try { localStorage.setItem(bestKey(def.id), String(best)); } catch { /* ignore */ }
          }
          const jingle = newBest ? "best" : "gameover";
          setTimeout(() => play(jingle), 320);
        }
      }
      input.tapped = false;
      input.moved = false;

      ctx.save();
      if (status === "idle" || status === "ready") ctx.globalAlpha = 0.3;
      game.draw(ctx, W, H, th);
      ctx.restore();

      setDemo(status === "demo");
      setLock(status === "playing" || status === "ready");
      ctx.textAlign = "center";
      const maxW = W - 16;
      const hint = touchUI ? def.touchHint ?? def.hint : def.hint;
      if (status === "idle") {
        ctx.fillStyle = th.c(0.55);
        fitText(ctx, def.title.toUpperCase(), W / 2, H / 2 - 18, maxW, 13, true);
        ctx.fillStyle = th.c(0.4);
        fitText(ctx, touchUI ? "tap to start" : "tap or press enter to start", W / 2, H / 2, maxW, 11);
        fitText(ctx, hint, W / 2, H / 2 + 16, maxW, 11);
        if (best) fitText(ctx, `best: ${best}`, W / 2, H / 2 + 32, maxW, 11);
      } else if (status === "demo") {
        if (best) {
          ctx.textAlign = "right";
          ctx.font = "bold 11px monospace";
          ctx.fillStyle = th.c(0.3);
          ctx.fillText(`HI ${pad(best)}`, W - 8, 15);
        }
      } else {
        // shared HUD: [status]  HI 00120  00045
        const hi = Math.max(best, game.score);
        ctx.textAlign = "right";
        ctx.font = "bold 11px monospace";
        ctx.fillStyle = th.c(0.6);
        ctx.fillText(pad(game.score), W - 8, 15);
        const sw = ctx.measureText("00000  ").width;
        ctx.fillStyle = th.c(game.score > best && best > 0 ? 0.6 : 0.35);
        ctx.fillText(`HI ${pad(hi)}`, W - 8 - sw, 15);
        if (game.hud) {
          const hw = ctx.measureText(`HI 00000  `).width;
          ctx.fillStyle = th.c(0.45);
          ctx.fillText(game.hud, W - 8 - sw - hw, 15);
        }
        if (status === "ready") {
          ctx.textAlign = "center";
          const lines = (touchUI ? def.touchInstructions : null) ?? def.instructions ?? [];
          ctx.fillStyle = th.c(0.6);
          fitText(ctx, "HOW TO PLAY", W / 2, H / 2 - 30, maxW, 13, true);
          ctx.fillStyle = th.c(0.5);
          lines.forEach((line, n) => fitText(ctx, line, W / 2, H / 2 - 8 + n * 16, maxW, 11));
          ctx.fillStyle = th.c(0.35);
          fitText(ctx, `starting in ${Math.ceil(readyT)}  ·  ${touchUI ? "tap" : "press any key"} to go now`, W / 2, H / 2 + Math.max(2, lines.length) * 16, maxW, 11);
        }
        if (status === "over") {
          ctx.textAlign = "center";
          ctx.fillStyle = th.c(0.6);
          fitText(ctx, newBest ? "NEW BEST!" : "GAME OVER", W / 2, H / 2 - 12, maxW, 13, true);
          ctx.fillStyle = th.c(0.4);
          fitText(ctx, `score ${game.score}  ·  best ${best}`, W / 2, H / 2 + 6, maxW, 11);
          fitText(ctx, touchUI ? "tap to restart" : "tap or press enter to restart", W / 2, H / 2 + 22, maxW, 11);
        }
      }
    };

    const onKey = (down: boolean) => (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (/^(input|textarea|select)$/i.test(el.tagName) || el.isContentEditable)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!down) { input.keys.delete(k); return; }
      if (!visible) return;
      touchUI = false;
      if (status === "ready") {
        if (!e.repeat && (GAME_KEYS.has(k) || k === "Enter" || "wasd".includes(k))) { e.preventDefault(); status = "playing"; }
        return;
      }
      if (status === "demo" && (k === "ArrowLeft" || k === "ArrowRight")) { e.preventDefault(); input.keys.add(k); return; }
      if (k === "Enter" && status !== "playing") { start(); return; }
      if (status !== "playing") return;
      if (GAME_KEYS.has(k)) e.preventDefault();
      if (!e.repeat && (k === " " || k === "ArrowUp" || k === "w")) input.tapped = true;
      input.keys.add(k);
    };
    const keydown = onKey(true), keyup = onKey(false);

    const rel = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      input.px = e.clientX - r.left;
      input.py = e.clientY - r.top;
      input.hasPointer = true;
    };
    const onMove = (e: PointerEvent) => { rel(e); input.moved = true; };
    const onDown = (e: PointerEvent) => {
      touchUI = e.pointerType === "touch" || (e.pointerType === "pen" && touchUI);
      rel(e);
      input.moved = true;
      input.down = true;
      // idle / demo / game-over start on click instead, so a scroll swipe over the cover doesn't launch a game
      if (status !== "playing" && status !== "ready") return;
      canvas.setPointerCapture?.(e.pointerId);
      if (status === "ready") { status = "playing"; return; }
      input.tapped = true;
    };
    // iOS only unlocks audio on pointerup / click, not pointerdown
    const onUp = () => { input.down = false; unlock(); };
    const onClick = () => {
      if (status === "playing" || status === "ready") return;
      // ignore the frantic taps right after dying
      if (status === "over" && performance.now() - overAt < 600) return;
      unlock();
      start();
    };

    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("click", onClick);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("click", onClick);
      ro.disconnect();
      io.disconnect();
    };
  }, [def]);

  return (
    <div className={className ?? "relative block h-full w-full"}>
      <canvas
        ref={ref}
        className="block h-full w-full"
        style={{
          cursor: lock ? "crosshair" : "pointer",
          // while playing, every touch belongs to the game; otherwise the page scrolls (and no double-tap zoom)
          touchAction: lock ? "none" : "manipulation",
          WebkitTouchCallout: "none",
          WebkitUserSelect: "none",
          userSelect: "none",
        }}
        onContextMenu={(e) => { if (lock) e.preventDefault(); }}
      />
      {demo && (
        <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5">
          <button
            type="button"
            onClick={() => startRef.current()}
            className="flex h-8 items-center gap-2 whitespace-nowrap rounded-md border border-edge bg-background/80 px-3 font-mono text-[11px] text-foreground/50 backdrop-blur-sm transition-colors hover:bg-accent hover:text-foreground"
          >
            <span className="sm:hidden">Tap to play</span>
            <span className="hidden sm:inline">Press Enter or tap to play</span>
          </button>
        </div>
      )}
    </div>
  );
}

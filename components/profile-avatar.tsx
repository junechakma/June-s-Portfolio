"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

const COLS = 32;
const RAMP = " .:-=+*#%@";
const MAX_RADIUS = 0.55; // fraction of avatar width

type Cell = { ch: string; lum: number };

export function ProfileAvatar() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointer = useRef({ x: 0.5, y: 0.5, active: false });

  useEffect(() => setMounted(true), []);

  const isDark = !mounted || resolvedTheme === "dark";
  const src = isDark ? "/images/me-black.png" : "/images/me-white.png";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let radius = 0;
    let cells: Cell[][] = [];
    let cancelled = false;

    // Convert the avatar image into a grid of ASCII characters.
    const img = new window.Image();
    img.src = src;
    img.onload = () => {
      if (cancelled) return;
      const rows = COLS;
      const off = document.createElement("canvas");
      off.width = COLS;
      off.height = rows;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;
      // cover-crop, anchored to the top like object-top
      const side = Math.min(img.width, img.height);
      octx.drawImage(img, 0, 0, side, side, 0, 0, COLS, rows);
      const { data } = octx.getImageData(0, 0, COLS, rows);
      cells = Array.from({ length: rows }, (_, y) =>
        Array.from({ length: COLS }, (_, x) => {
          const i = (y * COLS + x) * 4;
          const lum = ((0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255) * (data[i + 3] / 255);
          // dark theme: bright = dense glyph. light theme: dark = dense glyph.
          const density = isDark ? lum : 1 - lum;
          const idx = Math.min(RAMP.length - 1, Math.floor(density * RAMP.length));
          return { ch: RAMP[idx], lum };
        })
      );
    };

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const target = pointer.current.active ? MAX_RADIUS : 0;
      radius += (target - radius) * 0.15;

      if (radius > 0.005 && cells.length) {
        const styles = getComputedStyle(canvas);
        const fg = styles.color;
        const bg = getComputedStyle(document.body).backgroundColor;
        const cw = w / COLS;
        const ch = h / cells.length;
        const px = pointer.current.x * w;
        const py = pointer.current.y * h;
        const r = radius * w;

        ctx.font = `${ch * 1.05}px ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        for (let y = 0; y < cells.length; y++) {
          for (let x = 0; x < COLS; x++) {
            const cx = (x + 0.5) * cw;
            const cy = (y + 0.5) * ch;
            const d = Math.hypot(cx - px, cy - py);
            if (d > r) continue;
            const a = 1 - d / r; // 1 at cursor, 0 at edge
            ctx.globalAlpha = Math.min(1, a * 2.2);
            ctx.fillStyle = bg;
            ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
            const { ch: glyph } = cells[y][x];
            if (glyph !== " ") {
              ctx.fillStyle = fg;
              ctx.fillText(glyph, cx, cy);
            }
          }
        }
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [src, isDark]);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      active: true,
    };
  };
  const leave = () => {
    pointer.current.active = false;
  };

  return (
    <div
      className="relative size-32 sm:size-40 overflow-hidden border border-edge touch-none"
      onPointerMove={move}
      onPointerDown={move}
      onPointerLeave={leave}
      onPointerUp={leave}
      onPointerCancel={leave}
    >
      <Image
        src={src}
        alt="June Chakma"
        width={160}
        height={160}
        priority
        className="size-full object-cover object-top select-none"
      />
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full text-foreground"
      />
    </div>
  );
}

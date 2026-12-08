"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Image from "next/image";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

// Spread hues evenly across the wheel using 15 distinct stops
const HUE_STOPS = [0, 24, 48, 72, 96, 120, 150, 180, 210, 240, 265, 290, 315, 335, 355];

function getHue(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return HUE_STOPS[h % HUE_STOPS.length];
}

function getBgColor(hue: number): { light: string; dark: string } {
  return {
    light: `hsl(${hue}, 30%, 96%)`,
    dark: `hsl(${hue}, 10%, 15%)`,
  };
}

function shapeVariant(name: string) {
  let h = 7;
  for (let i = 0; i < name.length; i++) h = (h * 17 + name.charCodeAt(i)) >>> 0;
  return h % 4;
}

/** Quiet geometric composition for generated banners (no letters). */
function AbstractShape({ variant, fill, stroke }: { variant: number; fill: string; stroke: string }) {
  switch (variant) {
    case 0: // circle with offset square outline
      return (
        <>
          <circle cx="112" cy="92" r="58" fill={fill} />
          <rect x="62" y="96" width="76" height="76" rx="14" stroke={stroke} strokeWidth="1.2" />
        </>
      );
    case 1: // nested quarter arcs
      return (
        <>
          <path d="M40 170 A130 130 0 0 1 170 40 L170 170 Z" fill={fill} />
          {[100, 70, 40].map((r) => (
            <path key={r} d={`M${170 - r} 170 A${r} ${r} 0 0 1 170 ${170 - r}`} stroke={stroke} strokeWidth="1.2" />
          ))}
        </>
      );
    case 2: // tilted pill with a dot
      return (
        <>
          <rect x="50" y="72" width="120" height="56" rx="28" fill={fill} transform="rotate(-30 110 100)" />
          <rect x="50" y="72" width="120" height="56" rx="28" stroke={stroke} strokeWidth="1.2" transform="rotate(-30 110 100) translate(-14 22)" />
          <circle cx="62" cy="58" r="10" fill={fill} />
        </>
      );
    default: // half circle over a line grid
      return (
        <>
          <path d="M40 120 A70 70 0 0 1 180 120 Z" fill={fill} />
          {[132, 146, 160].map((y) => (
            <line key={y} x1="40" y1={y} x2="180" y2={y} stroke={stroke} strokeWidth="1.2" />
          ))}
        </>
      );
  }
}

/** Generated banner for projects without screenshots: hue is derived from the name. */
function FallbackBanner({
  name,
  desc,
  tags,
  href,
  hue,
  isDark,
  isDetail,
}: {
  hue: number;
  name: string;
  desc?: string;
  tags?: string[];
  href?: string;
  isDark: boolean;
  isDetail: boolean;
}) {
  const ink = isDark ? `hsl(${hue}, 55%, 86%)` : `hsl(${hue}, 45%, 24%)`;
  const soft = isDark ? `hsla(${hue}, 30%, 70%, 0.18)` : `hsla(${hue}, 30%, 40%, 0.14)`;
  const shapeFill = isDark ? `hsla(${hue}, 30%, 65%, 0.1)` : `hsla(${hue}, 40%, 50%, 0.09)`;
  const chipBg = isDark ? `hsla(${hue}, 40%, 12%, 0.55)` : `hsla(0, 0%, 100%, 0.6)`;
  const label = href?.replace(/^https?:\/\//, "").replace(/\/$/, "");

  return (
    <div className={`relative w-full overflow-hidden ${isDetail ? "aspect-[16/9]" : "aspect-[1200/630]"}`}>
      {/* Dot grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(${soft} 1px, transparent 1px)`,
          backgroundSize: "14px 14px",
        }}
      />

      {/* Abstract shape, picked per project */}
      <svg
        aria-hidden
        viewBox="0 0 200 200"
        className="absolute -right-[4%] top-1/2 h-[115%] -translate-y-1/2"
        fill="none"
      >
        <AbstractShape variant={shapeVariant(name)} fill={shapeFill} stroke={soft} />
      </svg>

      {/* Text */}
      <div className={`relative flex h-full flex-col justify-between ${isDetail ? "p-6 sm:p-8" : "p-4 sm:p-5"}`}>
        <span
          className="w-fit max-w-[70%] truncate rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest backdrop-blur-sm"
          style={{ background: chipBg, color: ink }}
        >
          {label ?? "project"}
        </span>

        <div className="flex max-w-[72%] flex-col gap-1.5">
          <span
            className={`font-semibold leading-tight tracking-tight text-balance ${isDetail ? "text-3xl sm:text-5xl" : "text-2xl sm:text-3xl"}`}
            style={{ color: ink }}
          >
            {name}
          </span>
          {desc && (
            <span
              className={`line-clamp-2 leading-snug opacity-80 ${isDetail ? "text-sm sm:text-base" : "text-xs sm:text-sm"}`}
              style={{ color: ink }}
            >
              {desc}
            </span>
          )}
          {tags && tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {tags.slice(0, isDetail ? 5 : 3).map((t) => (
                <span
                  key={t}
                  className="rounded-md px-1.5 py-0.5 font-mono text-[10px] backdrop-blur-sm"
                  style={{ background: chipBg, color: ink }}
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type Props = {
  images?: string[];
  name: string;
  hue?: number;
  desc?: string;
  tags?: string[];
  href?: string;
  priority?: boolean;
  variant?: "card" | "detail";
};

export function ProjectImageCarousel({ images, name, hue: hueProp, desc, tags, href, priority, variant = "card" }: Props) {
  const hue = hueProp ?? getHue(name);
  const bgColor = getBgColor(hue);
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const check = () => setIsDark(document.documentElement.classList.contains("dark"));
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  const bg = isDark ? bgColor.dark : bgColor.light;
  const hasImages = images && images.length > 0;
  const multi = hasImages && images.length > 1;
  const isDetail = variant === "detail";

  // Slides array: [clone_of_last, ...originals, clone_of_first]
  // Real slides sit at indices 1..n, so we start at index 1
  const slides = multi ? [images[images.length - 1], ...images, images[0]] : images ?? [];
  const [pos, setPos] = useState(multi ? 1 : 0);
  const [animated, setAnimated] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // After a transition ends, silently snap from clone to real slide
  const onTransitionEnd = useCallback(() => {
    if (!multi) return;
    const last = slides.length - 1;
    if (pos === 0) {
      setAnimated(false);
      setPos(last - 1);
    } else if (pos === last) {
      setAnimated(false);
      setPos(1);
    }
  }, [multi, pos, slides.length]);

  // Re-enable animation after a silent snap (needs one frame gap)
  const onTransitionStart = useCallback(() => {
    if (!animated) setAnimated(true);
  }, [animated]);

  const advance = useCallback(() => {
    setAnimated(true);
    setPos((p) => p + 1);
  }, []);

  const startAutoPlay = useCallback(() => {
    if (!multi) return;
    intervalRef.current = setInterval(advance, 900);
  }, [multi, advance]);

  const stopAutoPlay = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const prev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setAnimated(true);
    setPos((p) => p - 1);
  };

  const next = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setAnimated(true);
    setPos((p) => p + 1);
  };

  // Real index (0-based) for dot indicators
  const realIndex = multi ? (pos - 1 + images.length) % images.length : pos;

  return (
    <div
      className="relative select-none overflow-hidden rounded-xl"
      onMouseEnter={isDetail ? undefined : startAutoPlay}
      onMouseLeave={isDetail ? undefined : stopAutoPlay}
    >
      {/* Pastel bg */}
      <div className="absolute inset-0" style={{ backgroundColor: bg }} />

      {hasImages ? (
        <div
          className={`relative flex ${animated ? "transition-transform duration-500 ease-in-out" : ""}`}
          style={{ transform: `translateX(-${pos * 100}%)` }}
          onTransitionEnd={onTransitionEnd}
          onTransitionStart={onTransitionStart}
        >
          {slides.map((src, i) => (
            <div
              key={i}
              className={`relative w-full shrink-0 flex items-center justify-center ${isDetail ? "aspect-[16/9]" : "aspect-[1200/630]"}`}
            >
              <Image
                src={src}
                alt={`${name} screenshot ${i}`}
                width={1200}
                height={630}
                quality={100}
                priority={priority && i === 1}
                unoptimized
                className="h-full w-full object-contain p-3 rounded-[24px]"
              />
            </div>
          ))}
        </div>
      ) : (
        <FallbackBanner hue={hue} name={name} desc={desc} tags={tags} href={href} isDark={isDark} isDetail={isDetail} />
      )}

      {/* Ring overlay */}
      <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-black/10 ring-inset dark:ring-white/10" />

      {/* Prev / Next — detail only */}
      {multi && isDetail && (
        <>
          <button
            onClick={prev}
            className="absolute left-2 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60"
            aria-label="Previous image"
          >
            <ChevronLeftIcon className="size-5" />
          </button>
          <button
            onClick={next}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60"
            aria-label="Next image"
          >
            <ChevronRightIcon className="size-5" />
          </button>
        </>
      )}

      {/* Dots */}
      {multi && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
          {images.map((_, i) => (
            <button
              key={i}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setAnimated(true);
                setPos(i + 1);
              }}
              aria-label={`Go to image ${i + 1}`}
              className={`rounded-full transition-all duration-200 ${i === realIndex ? "w-4 h-1.5 bg-white" : "size-1.5 bg-white/50 hover:bg-white/80"
                }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

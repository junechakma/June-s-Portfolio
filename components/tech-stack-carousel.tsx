"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { TECH_GROUPS, TECH_STACK } from "@/data/tech-stack";

const N = TECH_GROUPS.length;
/** three copies of the groups: we always sit in the middle one and quietly jump back after scrolling into a copy */
const SLIDES = [0, 1, 2].flatMap((copy) => TECH_GROUPS.map((group) => ({ group, copy })));
/** auto-advance (content moves right → left) */
const AUTOPLAY_MS = 3500;

export function TechStackCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);
  const raw = useRef(N);
  const drag = useRef<{ x: number; left: number; start: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  /** reasons to hold autoplay: hover, keyboard focus, touch */
  const hold = useRef({ hover: false, focus: false, touch: false });

  const nearestSlide = useCallback(() => {
    const el = trackRef.current;
    if (!el) return N;
    const slides = Array.from(el.children) as HTMLElement[];
    let idx = 0;
    slides.forEach((s, i) => {
      if (Math.abs(s.offsetLeft - el.offsetLeft - el.scrollLeft) < Math.abs(slides[idx].offsetLeft - el.offsetLeft - el.scrollLeft)) idx = i;
    });
    return idx;
  }, []);

  /** move without animation (bypasses scroll-smooth) */
  const jumpBy = useCallback((dx: number) => {
    const el = trackRef.current;
    if (!el || !dx) return;
    el.style.scrollBehavior = "auto";
    el.scrollLeft += dx;
    el.style.scrollBehavior = "";
  }, []);

  /** once scrolling settles in a side copy, jump to the same slide in the middle copy */
  const recentre = useCallback(() => {
    const el = trackRef.current;
    if (!el || drag.current) return;
    const i = nearestSlide();
    if (i >= N && i < 2 * N) return;
    const target = (i % N) + N;
    const slides = el.children as HTMLCollectionOf<HTMLElement>;
    jumpBy(slides[target].offsetLeft - slides[i].offsetLeft);
    raw.current = target;
  }, [nearestSlide, jumpBy]);

  useLayoutEffect(() => {
    const el = trackRef.current;
    const first = el?.children[N] as HTMLElement | undefined;
    if (el && first) jumpBy(first.offsetLeft - el.offsetLeft - el.scrollLeft);
  }, [jumpBy]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let settle = 0;
    const onScroll = () => {
      raw.current = nearestSlide();
      setActive(raw.current % N);
      clearTimeout(settle);
      settle = window.setTimeout(recentre, 140);
    };
    const onResize = () => {
      const slide = el.children[raw.current] as HTMLElement | undefined;
      if (slide) jumpBy(slide.offsetLeft - el.offsetLeft - el.scrollLeft);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(settle);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [nearestSlide, recentre, jumpBy]);

  const scrollToSlide = (i: number) => {
    const el = trackRef.current;
    const slide = el?.children[Math.min(3 * N - 1, Math.max(0, i))] as HTMLElement | undefined;
    if (!el || !slide) return;
    el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: "smooth" });
  };

  // Mouse drag (touch and trackpads already scroll natively).
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { x: e.clientX, left: el.scrollLeft, start: raw.current, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    const d = drag.current;
    if (!el || !d) return;
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < 5) return;
      d.moved = true;
      setDragging(true);
      el.setPointerCapture(e.pointerId);
    }
    el.scrollLeft = d.left - dx;
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    const d = drag.current;
    drag.current = null;
    if (!el || !d?.moved) return;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    const dx = e.clientX - d.x;
    const slideW = (el.children[0] as HTMLElement | undefined)?.offsetWidth ?? el.clientWidth;
    let target = nearestSlide();
    // A short flick still moves one slide in the drag direction.
    if (target === d.start && Math.abs(dx) > slideW * 0.15) target = d.start + (dx < 0 ? 1 : -1);
    setDragging(false);
    scrollToSlide(target);
    suppressClick.current = true;
    setTimeout(() => (suppressClick.current = false), 0);
  };

  const step = (dir: 1 | -1) => scrollToSlide(raw.current + dir);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.5 });
    io.observe(el);
    const id = window.setInterval(() => {
      const h = hold.current;
      if (!visible || document.hidden || drag.current || h.hover || h.focus || h.touch) return;
      const slide = el.children[Math.min(3 * N - 1, raw.current + 1)] as HTMLElement | undefined;
      if (slide) el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: "smooth" });
    }, AUTOPLAY_MS);
    return () => { io.disconnect(); clearInterval(id); };
  }, []);

  return (
    <div
      className="flex flex-col gap-3"
      onPointerEnter={(e) => { if (e.pointerType === "mouse") hold.current.hover = true; }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") hold.current.hover = false; }}
      onTouchStart={() => { hold.current.touch = true; }}
      onTouchEnd={() => { setTimeout(() => { hold.current.touch = false; }, AUTOPLAY_MS); }}
      onFocus={(e) => { if (e.target.matches(":focus-visible")) hold.current.focus = true; }}
      onBlur={() => { hold.current.focus = false; }}
    >
      <div
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        className={cn(
          "flex gap-3 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "md:cursor-grab",
          dragging ? "cursor-grabbing! select-none" : "snap-x snap-mandatory scroll-smooth"
        )}
      >
        {SLIDES.map(({ group, copy }) => (
          <section
            key={`${copy}-${group}`}
            aria-label={copy === 1 ? group : undefined}
            aria-hidden={copy !== 1 || undefined}
            className="flex w-[85%] shrink-0 snap-start flex-col gap-3 rounded-lg border border-edge bg-background/60 p-4 sm:w-[calc(50%-0.375rem)]"
          >
            <h3 className="font-mono text-xs text-muted-foreground">{group}</h3>
            <ul className="flex flex-wrap gap-4 select-none">
              {TECH_STACK.filter((t) => t.group === group).map(({ name, href, iconUrl, theme }) => (
                <li key={name}>
                  <SimpleTooltip content={name}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={name}
                      tabIndex={copy !== 1 ? -1 : undefined}
                      draggable={false}
                      className="block transition-transform hover:scale-110"
                    >
                      <Image
                        src={iconUrl}
                        alt={`${name} icon`}
                        width={32}
                        height={32}
                        unoptimized
                        draggable={false}
                        className={cn("h-8 w-8 object-contain", theme && "dark:invert")}
                      />
                    </a>
                  </SimpleTooltip>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {TECH_GROUPS.map((group, i) => (
            <button
              key={group}
              type="button"
              aria-label={`Show ${group}`}
              onClick={() => scrollToSlide(raw.current - (raw.current % N) + i)}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === active ? "w-4 bg-foreground" : "w-1.5 bg-muted-foreground/40 hover:bg-muted-foreground"
              )}
            />
          ))}
        </div>
        <div className="flex gap-1">
          {[
            { dir: -1 as const, Icon: ChevronLeftIcon, label: "Previous" },
            { dir: 1 as const, Icon: ChevronRightIcon, label: "Next" },
          ].map(({ dir, Icon, label }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={() => step(dir)}
              className="flex size-7 items-center justify-center rounded-md border border-edge text-muted-foreground transition-colors hover:text-foreground"
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { TECH_GROUPS, TECH_STACK } from "@/data/tech-stack";

export function TechStackCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const slides = Array.from(el.children) as HTMLElement[];
    const left = el.scrollLeft;
    let idx = 0;
    slides.forEach((s, i) => {
      if (Math.abs(s.offsetLeft - el.offsetLeft - left) < Math.abs(slides[idx].offsetLeft - el.offsetLeft - left)) idx = i;
    });
    setActive(idx);
    setCanPrev(left > 4);
    setCanNext(left + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const raf = requestAnimationFrame(update);
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const scrollToSlide = (i: number) => {
    const el = trackRef.current;
    const slide = el?.children[i] as HTMLElement | undefined;
    if (!el || !slide) return;
    el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: "smooth" });
  };

  const step = (dir: 1 | -1) =>
    scrollToSlide(Math.min(TECH_GROUPS.length - 1, Math.max(0, active + dir)));

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {TECH_GROUPS.map((group) => (
          <section
            key={group}
            aria-label={group}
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
                      className="block transition-transform hover:scale-110"
                    >
                      <Image
                        src={iconUrl}
                        alt={`${name} icon`}
                        width={32}
                        height={32}
                        unoptimized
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
              onClick={() => scrollToSlide(i)}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === active ? "w-4 bg-foreground" : "w-1.5 bg-muted-foreground/40 hover:bg-muted-foreground"
              )}
            />
          ))}
        </div>
        <div className="flex gap-1">
          {[
            { dir: -1 as const, Icon: ChevronLeftIcon, enabled: canPrev, label: "Previous" },
            { dir: 1 as const, Icon: ChevronRightIcon, enabled: canNext, label: "Next" },
          ].map(({ dir, Icon, enabled, label }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              disabled={!enabled}
              onClick={() => step(dir)}
              className="flex size-7 items-center justify-center rounded-md border border-edge text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40 disabled:hover:text-muted-foreground"
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

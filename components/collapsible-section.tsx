"use client";

import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function CollapsibleSection({
  children,
  collapsedHeight = "5.5rem",
}: {
  children: React.ReactNode;
  collapsedHeight?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <div
        className={cn(
          "relative overflow-hidden transition-[max-height] duration-300 ease-out",
          !open &&
            "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-10 after:bg-gradient-to-t after:from-background after:to-transparent"
        )}
        style={{ maxHeight: open ? "100rem" : collapsedHeight }}
      >
        {children}
      </div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mt-2 inline-flex items-center gap-1 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        {open ? "Show less" : "Read more"}
        <ChevronDownIcon
          className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")}
        />
      </button>
    </div>
  );
}

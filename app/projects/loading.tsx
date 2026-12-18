import { ArrowLeftIcon } from "lucide-react";

/** A grey block with a light sweep passing over it. */
function Bone({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`skeleton-bone rounded-md ${className}`} style={style} />;
}

function CardSkeleton() {
  return (
    <div className="flex flex-col gap-2 p-2 max-sm:screen-line-before max-sm:screen-line-after sm:nth-[2n+1]:screen-line-before sm:nth-[2n+1]:screen-line-after">
      <div className="relative aspect-[1200/630] w-full overflow-hidden rounded-xl">
        <Bone className="absolute inset-0 rounded-xl" />
        {/* Faint browser-window chrome, so the block reads as a screenshot to come */}
        <div className="absolute top-3 left-3 flex gap-1.5">
          <span className="size-2 rounded-full bg-foreground/10" />
          <span className="size-2 rounded-full bg-foreground/10" />
          <span className="size-2 rounded-full bg-foreground/10" />
        </div>
        <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-black/10 ring-inset dark:ring-white/10" />
      </div>
      <div className="flex flex-col gap-2 px-2 py-1">
        <Bone className="h-5 w-2/3" />
        <Bone className="h-3.5 w-20" />
        <div className="mt-1 flex gap-1.5">
          <Bone className="h-5 w-14" />
          <Bone className="h-5 w-16" />
          <Bone className="h-5 w-12" />
        </div>
      </div>
    </div>
  );
}

export default function ProjectsLoading() {
  return (
    <div
      className="mx-auto md:max-w-4xl border-x border-edge min-h-screen"
      aria-busy="true"
      aria-label="Loading projects"
    >
      <div className="screen-line-after flex items-center justify-between px-4 py-2">
        <span className="flex items-center gap-1.5 font-mono text-sm text-muted-foreground">
          <ArrowLeftIcon className="size-3.5" />
          Portfolio
        </span>
      </div>
      <div className="screen-line-after px-4 py-3">
        <h1 className="animate-shimmer w-fit text-3xl font-semibold">Projects</h1>
      </div>

      <div className="screen-line-after p-4">
        <p className="font-mono text-sm text-muted-foreground">
          <span className="text-foreground">$</span> loading projects
          <span className="skeleton-caret ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-foreground/70" />
        </p>
      </div>

      <div className="flex flex-wrap gap-1 px-4 py-3 screen-line-after">
        {[16, 14, 18, 18].map((w, i) => (
          <Bone key={i} className="h-[26px]" style={{ width: `${w * 4}px` }} />
        ))}
      </div>

      <div className="relative pt-4">
        <div className="absolute inset-0 -z-10 grid-cols-2 max-sm:hidden sm:grid">
          <div className="border-r border-edge" />
          <div />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>

      <div className="h-4" />
    </div>
  );
}

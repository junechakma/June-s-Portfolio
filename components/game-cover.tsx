"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Gamepad2, Volume2, VolumeX, X } from "lucide-react";
import { GameCanvas, readBest, type GameDef } from "@/components/games/engine";
import { GAMES, type GameEntry } from "@/components/games";
import { isMuted, onMuteChange, setMuted } from "@/components/games/sfx";

/** Fetches a game's code only when it's actually picked. */
function LazyGame({ entry }: { entry: GameEntry }) {
  const [def, setDef] = useState<GameDef | null>(null);
  useEffect(() => {
    let cancelled = false;
    entry.load().then((d) => { if (!cancelled) setDef(d); });
    return () => { cancelled = true; };
  }, [entry]);
  if (!def) {
    return <div className="absolute inset-0 flex items-center justify-center font-mono text-[11px] text-muted-foreground/60">loading {entry.title.toLowerCase()}…</div>;
  }
  return <GameCanvas def={def} className="absolute inset-0 block h-full w-full" />;
}

export function GameCover({ className }: { className?: string }) {
  const [id, setId] = useState("dino");
  const [menu, setMenu] = useState(false);
  const muted = useSyncExternalStore(onMuteChange, isMuted, () => false);
  const [bests, setBests] = useState<Record<string, number>>({});
  const entry = GAMES.find((g) => g.id === id) ?? GAMES[0];

  const toggleMenu = () => {
    if (!menu) setBests(Object.fromEntries(GAMES.map((g) => [g.id, readBest(g.id, g.title)])));
    setMenu(!menu);
  };

  const chip = "flex h-8 items-center gap-1.5 rounded-md bg-black/20 px-2 font-mono text-[11px] text-foreground/70 backdrop-blur-sm transition-colors hover:text-foreground dark:bg-white/10";

  return (
    <div className={className} style={{ isolation: "isolate" }}>
      {!menu && <LazyGame key={entry.id} entry={entry} />}

      {menu && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-background/85 px-3 backdrop-blur-sm">
          <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Pick a game</div>
          <div className="grid w-full max-w-md grid-cols-3 gap-1.5">
            {GAMES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => { setId(g.id); setMenu(false); }}
                className={[
                  "flex flex-col items-center rounded-md border px-1.5 py-1 font-mono transition-colors sm:px-2 sm:py-1.5",
                  g.id === id ? "border-foreground/50 bg-accent" : "border-edge hover:bg-accent",
                ].join(" ")}
              >
                <span className="text-xs font-semibold">{g.title}</span>
                <span className="hidden text-[10px] text-muted-foreground sm:block">{g.hint}</span>
                <span className="mt-0.5 text-[10px] tabular-nums text-muted-foreground/70">
                  {bests[g.id] ? `HI ${String(bests[g.id]).padStart(5, "0")}` : "no score yet"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="absolute left-2 top-2 z-30 flex gap-1.5">
        <button
          type="button"
          onClick={toggleMenu}
          aria-label={menu ? "Close game menu" : "Open game menu"}
          className={chip}
        >
          {menu ? <X className="size-4" /> : <Gamepad2 className="size-4" />}
          {menu ? "Close" : "Games"}
        </button>
        <button
          type="button"
          onClick={() => setMuted(!muted)}
          aria-label={muted ? "Unmute game sound" : "Mute game sound"}
          aria-pressed={muted}
          className={`${chip} w-8 justify-center px-0`}
        >
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </button>
      </div>
    </div>
  );
}

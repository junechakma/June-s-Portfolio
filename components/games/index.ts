import type { GameDef } from "./engine";

/** Menu entries only — each game's code is fetched when it's picked, never up front. */
export type GameEntry = { id: string; title: string; hint: string; load: () => Promise<GameDef> };

export const GAMES: GameEntry[] = [
  { id: "dino", title: "Dino Run", hint: "tap to jump", load: () => import("./dino").then((m) => m.default) },
  { id: "snake", title: "Snake", hint: "arrows / swipe", load: () => import("./snake").then((m) => m.default) },
  { id: "cave", title: "Cave Flyer", hint: "hold to climb", load: () => import("./cave").then((m) => m.default) },
  { id: "breakout", title: "Breakout", hint: "mouse / touch", load: () => import("./breakout").then((m) => m.default) },
  { id: "invaders", title: "Invaders", hint: "mouse / touch", load: () => import("./invaders").then((m) => m.default) },
  { id: "asteroids", title: "Asteroids", hint: "arrows / hold", load: () => import("./asteroids").then((m) => m.default) },
];

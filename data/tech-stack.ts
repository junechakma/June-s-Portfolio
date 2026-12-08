export type TechGroup =
  | "AI & Agents"
  | "Frontend"
  | "Backend & Data"
  | "Mobile & Desktop"
  | "Media & Deploy";

export type Tech = {
  name: string;
  href: string;
  iconUrl: string;
  group: TechGroup;
  theme?: boolean;
};

const DEVICON = "https://cdn.jsdelivr.net/gh/devicons/devicon/icons";
const SIMPLE = "https://cdn.simpleicons.org";
const LOBE = "https://unpkg.com/@lobehub/icons-static-svg@1.95.1/icons";

export const TECH_GROUPS: TechGroup[] = [
  "AI & Agents",
  "Frontend",
  "Backend & Data",
  "Mobile & Desktop",
  "Media & Deploy",
];

export const TECH_STACK: Tech[] = [
  // ── AI & Agents ──────────────────────────────────────────
  { name: "Claude", href: "https://claude.ai/", iconUrl: `${SIMPLE}/claude`, group: "AI & Agents" },
  { name: "Gemini", href: "https://gemini.google.com/", iconUrl: `${SIMPLE}/googlegemini/4285F4`, group: "AI & Agents" },
  { name: "ChatGPT", href: "https://chatgpt.com/", iconUrl: `${LOBE}/openai.svg`, group: "AI & Agents", theme: true },
  { name: "Grok", href: "https://grok.com/", iconUrl: `${LOBE}/grok.svg`, group: "AI & Agents", theme: true },
  { name: "Kimi", href: "https://www.kimi.com/", iconUrl: `${LOBE}/kimi.svg`, group: "AI & Agents", theme: true },
  { name: "Qwen", href: "https://qwen.ai/", iconUrl: `${LOBE}/qwen-color.svg`, group: "AI & Agents" },
  { name: "GLM", href: "https://z.ai/", iconUrl: `${LOBE}/zhipu-color.svg`, group: "AI & Agents" },
  { name: "Fish Audio", href: "https://fish.audio/", iconUrl: `${LOBE}/fishaudio.svg`, group: "AI & Agents", theme: true },
  { name: "Antigravity", href: "https://antigravity.google/", iconUrl: `${LOBE}/antigravity-color.svg`, group: "AI & Agents" },
  { name: "Google AI Studio", href: "https://aistudio.google.com/", iconUrl: `${LOBE}/aistudio.svg`, group: "AI & Agents", theme: true },
  { name: "Cursor", href: "https://cursor.com/", iconUrl: `${LOBE}/cursor.svg`, group: "AI & Agents", theme: true },
  { name: "Model Context Protocol", href: "https://modelcontextprotocol.io/", iconUrl: `${SIMPLE}/modelcontextprotocol`, group: "AI & Agents", theme: true },
  // ── Frontend ─────────────────────────────────────────────
  { name: "Next.js", href: "https://nextjs.org/", iconUrl: `${DEVICON}/nextjs/nextjs-original.svg`, group: "Frontend", theme: true },
  { name: "React", href: "https://react.dev/", iconUrl: `${DEVICON}/react/react-original.svg`, group: "Frontend" },
  { name: "TypeScript", href: "https://www.typescriptlang.org/", iconUrl: `${DEVICON}/typescript/typescript-original.svg`, group: "Frontend" },
  { name: "Vite", href: "https://vite.dev/", iconUrl: `${DEVICON}/vitejs/vitejs-original.svg`, group: "Frontend" },
  { name: "Tailwind CSS", href: "https://tailwindcss.com/", iconUrl: `${DEVICON}/tailwindcss/tailwindcss-original.svg`, group: "Frontend" },
  { name: "shadcn/ui", href: "https://ui.shadcn.com/", iconUrl: `${SIMPLE}/shadcnui`, group: "Frontend", theme: true },
  { name: "TanStack", href: "https://tanstack.com/", iconUrl: `${SIMPLE}/tanstack`, group: "Frontend", theme: true },
  { name: "Framer Motion", href: "https://motion.dev/", iconUrl: "https://assets.chanhdai.com/images/tech-stack-icons/motion.svg", group: "Frontend" },
  { name: "GSAP", href: "https://gsap.com/", iconUrl: "https://cdn.worldvectorlogo.com/logos/gsap-greensock.svg", group: "Frontend" },
  { name: "Three.js", href: "https://threejs.org/", iconUrl: `${DEVICON}/threejs/threejs-original.svg`, group: "Frontend", theme: true },

  // ── Backend & Data ───────────────────────────────────────
  { name: "Python", href: "https://www.python.org/", iconUrl: `${DEVICON}/python/python-original.svg`, group: "Backend & Data" },
  { name: "FastAPI", href: "https://fastapi.tiangolo.com/", iconUrl: `${DEVICON}/fastapi/fastapi-original.svg`, group: "Backend & Data" },
  { name: "Node.js", href: "https://nodejs.org/", iconUrl: `${DEVICON}/nodejs/nodejs-original.svg`, group: "Backend & Data" },
  { name: "NestJS", href: "https://nestjs.com/", iconUrl: `${DEVICON}/nestjs/nestjs-original.svg`, group: "Backend & Data" },
  { name: "PHP", href: "https://www.php.net/", iconUrl: `${DEVICON}/php/php-original.svg`, group: "Backend & Data" },
  { name: "Supabase", href: "https://supabase.com/", iconUrl: `${DEVICON}/supabase/supabase-original.svg`, group: "Backend & Data" },
  { name: "PostgreSQL", href: "https://www.postgresql.org/", iconUrl: `${DEVICON}/postgresql/postgresql-original.svg`, group: "Backend & Data" },
  { name: "Prisma", href: "https://www.prisma.io/", iconUrl: `${SIMPLE}/prisma`, group: "Backend & Data", theme: true },
  { name: "Redis", href: "https://redis.io/", iconUrl: `${DEVICON}/redis/redis-original.svg`, group: "Backend & Data" },
  { name: "Neon", href: "https://neon.com/", iconUrl: `${SIMPLE}/neon`, group: "Backend & Data" },
  { name: "MySQL", href: "https://www.mysql.com/", iconUrl: `${DEVICON}/mysql/mysql-original.svg`, group: "Backend & Data" },
  { name: "SQLite", href: "https://www.sqlite.org/", iconUrl: `${DEVICON}/sqlite/sqlite-original.svg`, group: "Backend & Data" },
  { name: "Firebase", href: "https://firebase.google.com/", iconUrl: `${DEVICON}/firebase/firebase-plain.svg`, group: "Backend & Data" },
  { name: "Garage S3", href: "https://garagehq.deuxfleurs.fr/", iconUrl: "https://garagehq.deuxfleurs.fr/images/garage-logo.svg", group: "Backend & Data" },
  { name: "Resend", href: "https://resend.com/", iconUrl: `${SIMPLE}/resend`, group: "Backend & Data", theme: true },

  // ── Mobile & Desktop ─────────────────────────────────────
  { name: "Flutter", href: "https://flutter.dev/", iconUrl: `${DEVICON}/flutter/flutter-original.svg`, group: "Mobile & Desktop" },
  { name: "Dart", href: "https://dart.dev/", iconUrl: `${DEVICON}/dart/dart-original.svg`, group: "Mobile & Desktop" },
  { name: "Electron", href: "https://www.electronjs.org/", iconUrl: `${DEVICON}/electron/electron-original.svg`, group: "Mobile & Desktop" },

  // ── Media & Deploy ───────────────────────────────────────
  { name: "FFmpeg", href: "https://ffmpeg.org/", iconUrl: `${SIMPLE}/ffmpeg`, group: "Media & Deploy" },
  { name: "Blender", href: "https://www.blender.org/", iconUrl: `${DEVICON}/blender/blender-original.svg`, group: "Media & Deploy" },
  { name: "Vercel", href: "https://vercel.com/", iconUrl: `${DEVICON}/vercel/vercel-original.svg`, group: "Media & Deploy", theme: true },
  { name: "Render", href: "https://render.com/", iconUrl: `${SIMPLE}/render`, group: "Media & Deploy", theme: true },
  { name: "Docker", href: "https://www.docker.com/", iconUrl: `${DEVICON}/docker/docker-original.svg`, group: "Media & Deploy" },
  { name: "Dokploy", href: "https://dokploy.com/", iconUrl: "/tech/dokploy.svg", group: "Media & Deploy", theme: true },
  { name: "Contabo VPS", href: "https://contabo.com/", iconUrl: `${SIMPLE}/contabo`, group: "Media & Deploy" },
];

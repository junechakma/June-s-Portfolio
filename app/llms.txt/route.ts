const content = `# june-chakma.vercel.app

> A minimal portfolio showcasing the work of June Chakma — fullstack & mobile developer from Dhaka, Bangladesh.

- [About](https://june-chakma.vercel.app/llms-full.txt): Full profile including experience, education, projects, training, and achievements.

## Quick Overview

- Name: June Chakma
- Location: Dhaka, Bangladesh
- Email: junechakma50@gmail.com
- GitHub: https://github.com/junechakma

## Sections

- About: Fullstack developer (frontend, backend, mobile) specializing in React, Next.js, Node.js, Flutter, and AI-powered tooling. Co-founder of Wydiz. 25+ international freelance clients. Executive Officer (IT), FCSDI at UCSI University Bangladesh. B-JET program Web Developer. Researcher in low-resource language computing (Chakma script).
- Experience: Executive Officer (IT), FCSDI — UCSI University Bangladesh (current; previously Lab In-Charge & Assistant to the Dean), Web Developer for a Japanese education company via B-JET — 4 projects (TankyuLog, Sakura English, BJET Moji, BJET Gakkou), Freelance (Fiverr/Upwork), Daffodil International University, CompileQ.
- Education: M.Sc. & B.Sc. in Educational Technology and Engineering — University of Frontier Technology, Bangladesh.
- Tech Stack: Next.js, React, TypeScript, Flutter, Dart, Tailwind CSS, Firebase, Framer Motion, Three.js, GSAP, Supabase, PostgreSQL, Blender, Claude, Gemini.
- Projects: Receipt Scanner, Qamla Crew, AI YouTube Video Pipeline, Faculty Attendance System, UCSI Merit Scholarship, UCSI Career Portal, Chakma Translator, Chakma Phonetic Keyboard, ChangmaBhach, Buddhimotta, and more.
- Research: Chakma phonetic input & transliteration engines; Changma — RAG-based Chakma translation system (both ongoing, 2026).
- Training: B-JET (Bangladesh-Japan ICT Engineers' Training), Grameenphone Entrepreneur Program.
- Achievements: Co-author of two peer-reviewed papers — Elsevier SSHO (2025) and IEEE ICCIT 2025; co-wrote a book showcased at Amar Ekushey Book Fair 2024.
- Easter Egg: The portfolio cover banner is a playable mini-arcade — Dino Run, Snake, Cave Flyer, Breakout, Invaders and Asteroids — with keyboard, mouse and touch controls, sound effects and saved best scores.
`;

export const dynamic = "force-static";

export async function GET() {
  return new Response(content, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

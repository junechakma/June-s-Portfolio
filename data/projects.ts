export type Project = {
  slug: string;
  name: string;
  desc: string;
  category: "app" | "website" | "agentic";
  href?: string;
  appStore?: string;
  playStore?: string;
  comingSoon?: boolean;
  ongoing?: boolean;
  github?: string;
  images?: string[];
  date?: string;
  featured?: boolean;
  tags?: string[];
  content?: string;
};

export const PROJECTS: Project[] = [
  {
    slug: "receipt-scanner",
    name: "Receipt Scanner",
    desc: "Privacy-first offline receipt & expense tracker",
    category: "app",
    comingSoon: true,
    date: "2024-06-01",
    featured: true,
    images: [
      "/project/receipt-scanner/cover-photo-receipt-scanner-expanse-and-tax.png",
      "/project/receipt-scanner/01-dashboard-overview.png",
      "/project/receipt-scanner/02-receipt-management.png",
      "/project/receipt-scanner/03-smart-scan.png",
      "/project/receipt-scanner/04-receipt-review.png",
      "/project/receipt-scanner/05-reporting-view.png",
      "/project/receipt-scanner/06-settings-and-limits.png",
    ],
    tags: ["Flutter", "SQLite", "OCR", "Claude AI"],
    content: `Receipt Scanner is a privacy-first, offline expense tracker built for people who want fast capture, clean reports, and full local control over their data.

## Features

- Offline-first workflow with local-only SQLite storage — no data ever leaves the device.
- Receipt scanning from camera or gallery with OCR review before saving.
- Personal and business expense tracking with custom categories.
- Workspaces for trips, clients, or projects.
- Tax-deductible tagging, refund and reimbursable tracking.
- Clean reporting UI with CSV export.

## Built With

- **Flutter** — cross-platform mobile UI
- **SQLite** — local-only data storage
- **OCR Algorithm** — on-device text extraction
- **Claude AI** — intelligent receipt parsing`,
  },
  {
    slug: "qamla-crew",
    name: "Qamla Crew",
    desc: "Worker management app — iOS & Android",
    category: "app",
    appStore: "https://apps.apple.com/us/app/qamlacrew/id6755341717",
    date: "2024-09-01",
    featured: true,
    images: [
      "/project/qamla-crew/00-feature-graphic.jpg",
      "/project/qamla-crew/01-brand.jpg",
      "/project/qamla-crew/02-discover.jpg",
      "/project/qamla-crew/03-earnings.jpg",
      "/project/qamla-crew/04-today.jpg",
      "/project/qamla-crew/05-shifts.jpg",
      "/project/qamla-crew/06-hours.jpg",
      "/project/qamla-crew/07-reports.jpg",
      "/project/qamla-crew/08-people.jpg",
    ],
    tags: ["Flutter", "Dart", "Firebase", "Supabase"],
    content: `- Cross-platform mobile app for managing field workers and crew schedules.
- Published on Apple App Store and Google Play Store.
- Real-time location tracking, shift management, and attendance features.
- Built with Flutter for seamless iOS and Android experience.`,
  },
  {
    slug: "meetgone",
    name: "MeetGone",
    desc: "University meeting management — agendas to action items",
    category: "website",
    href: "https://meetgone.com/",
    images: ["/project/hero/meetgone.jpg"],
    date: "2026-10-08",
    ongoing: true,
    tags: ["React", "FastAPI", "PostgreSQL", "TanStack", "Resend"],
    content: `MeetGone is a meeting management system for universities. It calls, runs and follows up formal meetings — administrative (UMC, SMC, Syndicate) and academic (ACM, faculty meetings) — from the first agenda to the last completed action item.

## My Role

Full Stack Engineer — scoped, designed and built the system end-to-end: React web app, FastAPI service and Postgres schema.

## Features

- Call a meeting with agenda and automatic email notice to members.
- Attendance capture during the meeting.
- Proceedings prepared by the secretary: discussions and decisions per agenda item.
- Minutes checked and approved by the chair.
- Action items tracked until completed, carried forward to the next meeting.
- Multi-institution onboarding: institutions apply, the platform admin approves.
- Staff import from CSV, academic and administrative roles and units, removable demo data.

## Built With

- **React + Vite** — web app with TanStack Router & Query and shadcn/ui
- **FastAPI** — REST API
- **PostgreSQL** — relational data storage
- **Resend** — transactional email`,
  },
  {
    slug: "project-n",
    name: "Project N",
    desc: "Student project & assignment tracking for universities",
    category: "website",
    href: "https://www.projala.com/",
    images: ["/project/hero/project-n.jpg"],
    date: "2026-10-04",
    ongoing: true,
    tags: ["React", "TanStack", "FastAPI", "Neon Postgres"],
    content: `Project N is a web platform for supervising student projects. Every project shows its current phase, next deadline and latest submission — supervisors run projects, students submit work, and Deans and Heads monitor everything.

## My Role

Full Stack Engineer — building the dashboard, landing page and backend.

## Features

- Phase-locked project timeline with versioned submissions.
- Review and approval queue with approval rights and Dean overrides.
- Multiple supervisors per project, group leaders and supervisor succession.
- Activity log, calendar and reports.
- Two workspace types: Institution and Supervision.
- Role-aware navigation for Student, Supervisor, Head, Dean and Admin.
- Light/dark mode, responsive, accessible, RTL support.

## Built With

- **React 19 + Vite** — dashboard with shadcn/ui, TanStack Router, Query and Table
- **FastAPI** — backend API
- **Neon Postgres** — serverless database`,
  },
  {
    slug: "clo-plo-attainment",
    name: "CLO PLO Tracking",
    desc: "OBE / MQA outcome attainment tracker",
    category: "website",
    href: "https://cloplotracking.com/",
    images: ["/project/hero/clo-plo-attainment.jpg"],
    date: "2026-07-26",
    ongoing: true,
    tags: ["React", "Supabase", "TanStack Router", "shadcn/ui"],
    content: `An Outcome-Based Education (OBE) attainment tracker for Malaysian higher-education programmes. Teachers upload MQA Table 4 documents, map Course Learning Outcomes to Programme Learning Outcomes and MQF clusters, and track attainment against targets.

## My Role

Full Stack Engineer — built the app, Supabase schema, RLS policies and Edge Functions.

## Features

- MQA Table 4 upload with AI-assisted field extraction and full review/edit UI.
- CLO definitions with weights, thresholds and max marks.
- CLO → PLO and CLO → MQF cluster mapping in the Table 4 layout.
- Student Learning Time (SLT) distribution with auto-computed totals.
- Course dashboard with CLO / PLO / MQF attainment charts.
- CQI records for outcomes below target.
- Superadmin institution management, approvals and data-cleanup wizard.

## Built With

- **React + Vite** — with TanStack Router and shadcn/ui
- **Supabase** — Postgres, RLS and Edge Functions
- **TypeScript** — end-to-end type safety`,
  },
  {
    slug: "upword-ielts",
    name: "Upword",
    desc: "IELTS writing & listening vocabulary practice app",
    category: "app",
    date: "2026-09-28",
    ongoing: true,
    images: ["/project/upword/upword-icon.png"],
    tags: ["Flutter", "Dart", "Riverpod"],
    content: `Upword — "upgrade every word" — is a Flutter app for practising IELTS writing and listening vocabulary for Band 7+.

## Features

- 150+ curated IELTS writing words with practice modes.
- Listening vocabulary practice.
- No scores and no streaks — activity shown as a GitHub-style practice heatmap.
- Map and chart views of progress.
- Warm, journal-style design with illustrated onboarding.

## Built With

- **Flutter** — cross-platform mobile UI
- **Riverpod** — state management`,
  },
  {
    slug: "class-response-system",
    name: "Class Response System",
    desc: "AI analytics & anonymous educational feedback",
    category: "website",
    href: "https://classresponse.com/",
    date: "2024-03-01",
    images: [
      "/project/hero/class-response-system.jpg",
      "/project/class-response/crs-dashboard.png",
      "/project/class-response/crs-session-analytics.png",
      "/project/class-response/crs-qr.png",
    ],
    tags: ["Next.js", "PostgreSQL", "AI Agent", "Claude Code"],
    content: `Class Response System is an AI-powered educational feedback platform in production, built to transform how educators collect and understand student responses through intelligent analytics and CLO mapping.

## My Role

Full Stack Engineer — designed and developed the entire system end-to-end, from database schema to AI agent integration, using Claude Code.

## Features

- Anonymous response collection with real-time session management.
- AI-powered analytics to surface insights from student feedback.
- CLO (Course Learning Outcome) mapping for structured assessment.
- QR-based session joining for frictionless student participation.
- Dashboard with session analytics and response breakdowns.

## Built With

- **Next.js** — full-stack web framework
- **PostgreSQL** — relational data storage
- **AI Agent Development** — intelligent feedback analysis
- **Claude Code** — developed end-to-end with AI assistance`,
  },
  {
    slug: "the-social-meet",
    name: "The Social Meet",
    desc: "A personalized social messaging app",
    category: "app",
    href: "https://thesocialmeet.com/",
    date: "2023-11-01",
    images: [
      "/project/hero/the-social-meet.jpg",
      "/project/social-meet/social-meet1.jpg",
      "/project/social-meet/social-meet2.jpg",
      "/project/social-meet/social-meet3.jpg",
      "/project/social-meet/social-meet4.jpg",
      "/project/social-meet/social-meet5.jpg",
      "/project/social-meet/social-meet6.jpg",
      "/project/social-meet/social-meet7.jpg",
      "/project/social-meet/social-meet8.jpg",
      "/project/social-meet/social-meet9.jpg",
      "/project/social-meet/social-meet10.jpg",
      "/project/social-meet/social-meet11.jpg",
    ],
    tags: ["Flutter", "Firebase", "Claude"],
    content: `The Social Meet is an innovative social messaging platform that revolutionizes how people connect online. Unlike traditional messaging apps, it uses personality assessments to create meaningful connections between users with compatible personalities.

## My Role

Full-Stack Engineer — built the entire mobile app and backend infrastructure across iOS and Android.

## Features

- Smart group assignment based on personality compatibility.
- Real-time messaging with Firebase Stream.
- Intuitive and modern user interface.
- Admin dashboard for group management and analytics.
- Secure authentication and data storage.
- Cross-platform support (iOS & Android).
- User profile customization.

## Built With

- **Flutter** — cross-platform mobile UI
- **Firebase** — real-time backend and authentication
- **Claude** — AI-assisted development`,
  },
  {
    slug: "ai-video-pipeline",
    name: "AI YouTube Video Pipeline",
    desc: "Topic to upload — automated animated explainer channels",
    category: "agentic",
    date: "2026-10-03",
    ongoing: true,
    featured: true,
    images: [
      "/project/ai-video-pipeline/01-8bit-physics-banner.jpg",
      "/project/ai-video-pipeline/02-wave-particle-duality.jpg",
      "/project/ai-video-pipeline/03-quantum-entanglement.jpg",
      "/project/ai-video-pipeline/04-where-are-the-aliens.jpg",
      "/project/ai-video-pipeline/06-antiquink-banner.jpg",
      "/project/ai-video-pipeline/07-moai-walk.jpg",
    ],
    tags: ["Claude Code", "Gemini TTS", "Three.js", "Playwright", "FFmpeg", "YouTube API"],
    content: `An AI-driven pipeline that takes a video from topic to YouTube upload. Claude Code writes the story and the animation code, Gemini voices it, and the frames are rendered from code — no editing timeline, no stock footage. It currently runs two channels.

## Channels

- **8bit-physics** — retro pixel-art physics explainers (16:9 long-form and Shorts). Pip, a nerdy orange ball, walks into quantum tunneling, entanglement, black holes and time paradoxes.
- **Antiquink** — 3D toon-and-ink Shorts (9:16) about ancient science and lost empires, shot as one continuous three.js camera ride.

## Pipeline

1. **Story** — script built from a storytelling formula: question first, one idea per line, everyday metaphors, scale surprises, deadpan jokes, honest fact check.
2. **Scenes** — what is on screen for every voice-over line.
3. **Voice** — Gemini TTS takes per line, with API-key rotation on rate limits.
4. **Timing** — faster-whisper word timestamps become the clock every animation is synced to.
5. **Animation** — procedural canvas / three.js scenes, synthesized chiptune score and game SFX.
6. **Render** — headless Chromium via Playwright, frame by frame, muxed with FFmpeg to -14 LUFS.
7. **Review** — automated still-frame and measured checks before export.
8. **Upload** — YouTube Data API script with titles, descriptions and defaults (private first).

## Built With

- **Claude Code** — story, scene and animation authoring via custom skills
- **Gemini TTS** — narration
- **faster-whisper** — word-level alignment
- **Three.js & Canvas** — procedural 2D pixel-art and 3D comic-ink rendering
- **Playwright + FFmpeg** — deterministic rendering and audio mix
- **YouTube Data API** — automated uploads`,
  },
  {
    slug: "ai-dubbing-pipeline",
    name: "AI Dubbing Pipeline",
    desc: "Automated Hindi & English dubbing for micro-dramas",
    category: "agentic",
    date: "2026-08-28",
    tags: ["Python", "Gemini", "Demucs", "FFmpeg", "TTS"],
    content: `An automated dubbing pipeline that turns Chinese micro-drama episodes into Hindi and English dubbed videos. One command takes an episode from source video to a finished, remuxed dub.

## How It Works

1. **Extract & separate** — FFmpeg pulls the audio and Demucs splits dialogue from the music and effects bed.
2. **Analyze** — one Gemini call returns speakers, gender, character roles, transcript and both translations — replacing a separate WhisperX + pyannote stack.
3. **Measured timing** — dialogue spans detected from the audio itself, because model-reported timestamps drift after a minute.
4. **Voice** — Gemini TTS generates one clip per line, matched to the speaker.
5. **Fit** — each clip squeezed into its original time slot.
6. **Mix** — new dialogue laid over the original music & effects bed and muxed back into the video.
7. **Finish** — branded outro and final export.

## Highlights

- Every stage is independently runnable and idempotent — failed runs resume instead of restarting.
- Batch mode: all episodes, both languages, in one run.
- Small local web UI to drive and monitor the pipeline.

## Built With

- **Python** — pipeline stages
- **Gemini** — audio analysis, translation and TTS
- **Demucs** — source separation
- **FFmpeg** — audio extraction, mixing and muxing`,
  },
  {
    slug: "ai-testing-toolkit",
    name: "AI Testing Toolkit",
    desc: "AI-driven software testing with a live product map",
    category: "agentic",
    date: "2026-10-28",
    ongoing: true,
    tags: ["Playwright", "MCP", "Python", "React", "AI Agent"],
    content: `AI Testing Toolkit explores software testing at the edge of AI. An AI agent drives real browser tests against any web product, and a live dashboard shows exactly what happened in the product as the tests run.

## My Role

Engineer & researcher — designed the architecture and built the MCP server, event hub and dashboards.

## Features

- MCP server that lets an AI agent plan and run Playwright tests.
- Product Map: every page the tests touch becomes a screenshot node, every click an edge.
- Failures shown on the exact screen where they happened.
- Human approval gates and oracle-first test design.
- Event hub with replayable run logs — no fake feeds, only real Playwright steps.
- Test Viewer with canvas, report and test-detail views.

## Built With

- **Playwright** — browser automation
- **Model Context Protocol (MCP)** — agent tool interface
- **Python** — server and event hub
- **React + Vite** — live dashboard`,
  },
  {
    slug: "automatic-invoice-processor",
    name: "Automatic Invoice Processor",
    desc: "AI invoice pipeline & project post-calculation",
    category: "agentic",
    date: "2026-10-13",
    ongoing: true,
    tags: ["React", "FastAPI", "Supabase", "Gemini", "Render"],
    content: `An AI-powered invoice processing system for a German construction business. Supplier invoices are uploaded in batches, extracted, validated and assigned to projects and cost categories automatically — feeding a live post-calculation of every project.

## My Role

Full Stack Engineer — architecture, extraction pipeline, backend and dashboard.

## Features

- Batch upload of 20–50 PDFs with live progress and SHA-256 dedupe.
- E-invoice parsing (ZUGFeRD / Factur-X / XRechnung) and Gemini extraction of PDFs and scans.
- Validation in code: math, VAT, §13b, Skonto, IBAN and duplicate checks with self-repair retry.
- Automatic project and cost-category assignment that learns from corrections.
- Price catalog and cross-supplier price comparison with savings.
- Delivery-note matching and quantity checks.
- GoBD write-once archive, four user roles.
- Node-based canvas view linking projects, categories and invoices.

## Built With

- **React + Vite** — dashboard with shadcn/ui
- **FastAPI** — processing pipeline and worker on Render
- **Supabase** — Postgres, auth and storage
- **Gemini** — document extraction and matching`,
  },
  {
    slug: "quiz-witty",
    name: "Quiz Witty",
    desc: "AI quiz platform for teachers and students",
    category: "website",
    href: "https://quizwitty.com/",
    images: ["/project/hero/quiz-witty.jpg"],
    date: "2026-05-09",
    ongoing: true,
    tags: ["Next.js", "React", "NestJS", "PostgreSQL", "Prisma", "Gemini", "S3", "Docker", "VPS"],
    content: `Quiz Witty is a teacher/student quiz platform. Teachers build quizzes by hand or with AI, publish and distribute them, and get graded reports with CLO attainment — while students take proctored quizzes from any device.

## My Role

Full Stack Engineer — designed and built the platform end-to-end.

## Features

- Full quiz lifecycle: create, build, publish, distribute, take, grade, report.
- AI question generation with Gemini.
- Code support in questions and options.
- Proctoring: device fingerprinting and tab-switch detection.
- CLO attainment calculation and reports.
- Organizations with admins, teachers and students.
- bKash payments for plans.

## Built With

- **Next.js** — landing page
- **React + Vite + TanStack** — dashboard SPA
- **NestJS** — backend API with JWT auth
- **PostgreSQL + Prisma** — database and ORM
- **Garage S3** — file storage
- **Gemini** — AI question generation and grading
- **Tailwind CSS + shadcn/ui** — UI
- **Docker + Dokploy on a VPS** — self-hosted deployment`,
  },
  {
    slug: "mitschke-immo-valuation",
    name: "Mitschke Immo Valuation",
    desc: "Instant property valuation for a German real estate agent",
    category: "website",
    href: "https://www.mitschke-immo.de/",
    images: ["/project/hero/mitschke-immo-valuation.jpg"],
    date: "2026-08-16",
    ongoing: true,
    tags: ["Next.js", "Firebase", "Three.js", "next-intl"],
    content: `The new website for Martin Mitschke Immobilien, built around an instant, data-backed property valuation — no signup, no phone calls until the owner wants them.

## My Role

Full Stack Engineer — designed and built the site, valuation flow and admin area.

## Features

- Step-by-step valuation flow: property type, location, details and document upload.
- Data-backed price estimate shown instantly.
- German and English versions.
- Admin dashboard for incoming leads and content.
- 3D visuals with Three.js.
- SEO for the local market (Mühldorf, Erding, Altötting, Landshut, Rosenheim).

## Built With

- **Next.js** — full-stack web framework
- **Firebase** — backend and data storage
- **Three.js** — 3D visuals
- **next-intl** — internationalization`,
  },
  {
    slug: "ucsi-merit-scholarship",
    name: "UCSI Merit Scholarship",
    desc: "Scholarship registration, proctored test & certificates",
    category: "website",
    href: "https://scholarship.ucsiuniversitybd.net/",
    images: ["/project/hero/ucsi-merit-scholarship.jpg"],
    date: "2025-12-02",
    ongoing: true,
    tags: ["React", "Zustand", "PHP", "MySQL"],
    content: `An integrated scholarship platform for UCSI University Bangladesh: a config-driven registration form, an emailed OTP-gated proctored placement test, server-side scoring, a scholarship certificate, and one admin dashboard that monitors everything.

## My Role

Full Stack Engineer — built the first scholarship system and its successor, the unified Merit Scholarship platform.

## Features

- Editable, config-driven registration form.
- OTP-gated placement test with proctoring (fingerprint, tab-switch detection).
- Server-side scoring and certificate generation with a certificate builder.
- Separate scholarship and contest question templates.
- Partner links and email templates.
- Unified dashboard for form config, applicants, tests and answers.

## Built With

- **React 19 + Vite** — frontend with Zustand
- **PHP 8** — backend API
- **MySQL 8** — data storage`,
  },
  {
    slug: "the-south-asian-story",
    name: "The South Asian Story",
    desc: "News platform for South Asian human rights stories",
    category: "website",
    href: "https://www.thesouthasianstory.org/",
    images: ["/project/hero/the-south-asian-story.jpg"],
    date: "2026-05-23",
    ongoing: true,
    tags: ["Next.js", "FastAPI", "Gemini", "TipTap", "VPS"],
    content: `The South Asian Story is a modern news and opinion platform focused on human rights stories across South Asia, with an AI content pipeline behind the newsroom.

## My Role

Full Stack Engineer — built the site, admin panel and AI pipeline.

## Features

- News archive with filtering and search.
- Op-ed and editorial sections with social sharing.
- Story submission page with email notifications.
- Admin panel with TipTap rich-text editor.
- AI content pipeline: SerpAPI search → Gemini generation.
- Dark mode and fully responsive design.

## Built With

- **Next.js 16 + React 19** — web framework
- **FastAPI** — backend API and AI content pipeline
- **Gemini + SerpAPI** — research and generation
- **Resend** — email
- **VPS** — self-hosted deployment`,
  },
  {
    slug: "faculty-attendance-system",
    name: "Faculty Attendance System",
    desc: "QR + GPS geofenced attendance for university faculty",
    category: "website",
    date: "2026-04-16",
    ongoing: true,
    tags: ["Next.js", "Supabase", "Leaflet", "QR Code"],
    content: `A faculty attendance system for UCSI University Bangladesh. Teachers check in by scanning a QR code, and every record is verified against a per-faculty GPS geofence.

## My Role

Full Stack Engineer — built the system end-to-end.

## Features

- QR-code check-in/out with GPS location captured per record.
- Per-faculty geofence (centre + radius) configured on a live Leaflet map.
- Server-side distance check; out-of-geofence entries go to a flagged review queue.
- Manual attendance entry and edits with remarks.
- Append-only activity logs with role-scoped views.
- Roles: Admin, Coordinator, Dean and Teacher, with multi-faculty membership.
- Row Level Security on all core tables.

## Built With

- **Next.js** — full-stack web framework
- **Supabase** — Postgres, auth and RLS
- **Leaflet** — geofence maps`,
  },
  {
    slug: "tankyu-log",
    name: "TankyuLog",
    desc: "Inquiry-learning activity log for Japanese high schools",
    category: "website",
    date: "2026-05-27",
    tags: ["Next.js", "Supabase", "next-intl", "Tiptap", "Recharts"],
    content: `A web app for "Integrated Inquiry Time" (総合的な探究の時間), a required subject in Japanese high schools. Student teams log their inquiry work for each lesson, and teachers follow and guide every team from one place. Built through B-JET for a **Japanese education company**, for a school pilot starting June 2026.

## My Role

Full Stack Developer: turned the client's functional specification into a working MVP, from database to UI.

## Features

- Shared team accounts (20 teams) plus individual teacher accounts, with a first-login password change and teacher-run password resets.
- One activity log per lesson date: title, rich-text body, inquiry step (Question → Gather → Analyze → Present), and file attachments.
- Teachers post instructions for each lesson; teams reply, and teachers comment with their name shown on each comment.
- Progress dashboard showing every team's submissions and inquiry stage at a glance.
- Tablet-first, responsive Japanese UI.

## Built With

- **Next.js** — full-stack framework
- **Supabase** — Postgres, storage and Row Level Security
- **Tiptap** — rich-text editor
- **Recharts** — progress charts
- **next-intl** — Japanese localisation`,
  },
  {
    slug: "sakura-english",
    name: "Sakura English",
    desc: "Gamified English vocabulary & sentence trainer for Japanese high schoolers",
    category: "website",
    date: "2026-07-21",
    tags: ["JavaScript", "HTML", "CSS", "Web Audio"],
    content: `A lightweight English study app for Japanese high school students, built through B-JET for a **Japanese education company**. It's a single static page with no backend: content comes from JSON files that editors can update, and each student's progress is saved in their browser.

## My Role

Frontend Developer: designed and built the whole app, including the content format and the developer guide for editors.

## Features

- Three quiz modes: vocabulary (multiple choice), sentences (fill in the blank) and matching cards.
- Works in both directions: English → Japanese and Japanese → English.
- Content split into parts and weeks; passing a week unlocks the next one on an S-curve path.
- Hearts, combos, XP and confetti, plus an option to skip items already answered correctly.
- Japanese and English interface (Japanese by default), with a mascot cat.
- No framework and no build step, so schools can host it anywhere.

## Built With

- **Vanilla JavaScript, HTML & CSS** — no framework, no build
- **JSON content files** — editor-managed curriculum
- **Web Audio API** — sound effects
- **localStorage** — per-student progress`,
  },
  {
    slug: "bjet-moji",
    name: "BJET Moji",
    desc: "Hiragana & Katakana learning app — online & fully offline editions",
    category: "website",
    date: "2026-04-23",
    tags: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "Web Audio"],
    content: `A Duolingo-style app for mastering all 92 Hiragana and Katakana characters. It started as the kana platform for around 800 B-JET trainees per cohort. I then built a **client edition** for a Japanese education company: a fully offline, no-account version that exports to static files and can be hosted anywhere.

## My Role

Full Stack Developer: built the B-JET platform and adapted it into the client edition.

## Features

- **Learn**: full Hiragana and Katakana charts with native audio, animated stroke order and vocabulary.
- **Practice**: multiple choice, typing or listening, with chosen scripts, chart rows and direction (kana ↔ romaji).
- **Type Kana**: a rapid drill where you see a character, type its reading and move straight on.
- **Mastery Test**: 20 mixed questions (reading, listening, typing) in 10 minutes.
- **Dashboard & Analytics**: XP levels, day streaks, a year-long activity heatmap and automatically flagged weak characters.
- B-JET version: Applicant-ID login, admin tracking of each trainee's progress, and Excel export.
- Client edition: no server and no database; progress is kept in the browser.

## Built With

- **Next.js** — App Router, static export for the client edition
- **TypeScript & Tailwind CSS**
- **Supabase** — auth and activity tracking (B-JET version)
- **Web Audio API** — kana audio sprite and sound effects`,
  },
  {
    slug: "bjet-gakkou",
    name: "BJET Gakkou",
    desc: "AI-powered Japanese / JLPT online school — lessons, quizzes & audio from textbook pages",
    category: "website",
    date: "2026-03-16",
    tags: ["Next.js", "Supabase", "Gemini", "Firebase", "TTS"],
    content: `An online school for learning Japanese and preparing for the JLPT, with separate admin, teacher and student portals. Teachers upload photos of textbook pages, and AI turns them into quizzes, grammar lessons and spoken listening dialogues. Built through B-JET for a **Japanese education company**.

## My Role

Full Stack Developer: built the platform end-to-end, including the AI generation pipeline, analytics and push notifications.

## Features

- Admins manage courses, teachers and students, including approving enrolment requests.
- Teachers plan each course by weeks and days, linked to textbook page ranges and skills (Kanji, Vocabulary, Grammar, Reading, Listening).
- **AI quiz generation** from textbook page photos, with multiple-choice and fill-in-the-blank questions, answers and explanations, which the teacher previews before saving.
- Teacher-tuned AI settings: JLPT level, question mix, focus skills and custom instructions.
- **AI grammar lessons** plus two-voice Japanese conversations turned into audio, using only Kanji students have already learned.
- Students get instant feedback after each answer, timed quizzes, XP, daily streaks, a leaderboard, Playground replay and Catch-Up mode.
- Live colour-coded score sheet with class rankings, per-skill weak spots, attendance and Excel export.
- Daily quiz reminders sent as push notifications.

## Built With

- **Next.js** — full-stack framework
- **Supabase** — Postgres and auth
- **Google Gemini** — quiz, grammar and dialogue generation, plus TTS
- **Firebase Cloud Messaging** — push reminders
- **SheetJS** — Excel export`,
  },
  {
    slug: "retour",
    name: "Retour",
    desc: "Return slip tracker & refund vault — German market",
    category: "app",
    date: "2026-07-16",
    tags: ["Flutter", "Firebase", "RevenueCat", "Riverpod"],
    content: `Retour keeps proof of every online-shopping return. Snap the paper return slip once, and the app stores the return number and label safely, tracks the parcel back to the warehouse and shows the expected refund.

## My Role

Mobile Engineer — built the Flutter app, billing and push notifications.

## Features

- Photo capture of return slips into a secure proof vault.
- Return tracking to the warehouse with refund status.
- Nearby drop-off points: post offices and parcel lockers.
- Free, Plus and Pro plans with in-app subscriptions.
- Push notifications for return updates.
- German localization.

## Built With

- **Flutter** — cross-platform mobile UI
- **Firebase** — backend and push messaging
- **RevenueCat** — subscriptions
- **Riverpod** — state management`,
  },
  {
    slug: "chakma-translator",
    name: "Chakma Translator",
    desc: "RAG-based English / Bengali → Chakma translator",
    category: "website",
    date: "2026-07-14",
    tags: ["Next.js", "Supabase", "pgvector", "Gemini", "RAG"],
    content: `Chakma Translator (Changma) is a multilingual RAG translation system. Users query in English, Bengali or Chakma and get the Chakma translation with context — built on an original dataset digitized from printed Chakma dictionaries.

## Features

- 22,000+ entry Chakma ↔ Bengali dictionary OCR'd from two printed books and verified page by page.
- ~2,000-row parallel sentence corpus (English, Bangla, Chakma, romanized, POS).
- Structured grammar reference for morphology, case markers and verb conjugation.
- Vector search with HNSW indexes plus trigram fallback.
- Rule-based Bangla → Latin romanizer built from scratch.

## Built With

- **Next.js** — web app
- **Supabase + pgvector** — vector database
- **Gemini** — OCR, embeddings and generation`,
  },
  {
    slug: "chakma-phonetic-keyboard",
    name: "ChangmaBhach — Chakma Phonetic Keyboard",
    desc: "Chakma script input & transliteration engines",
    category: "website",
    href: "https://changmabhach.junechakma.com",
    github: "https://github.com/junechakma/chakma-phonetic-keyboard",
    date: "2026-08-23",
    images: [
      "/project/hero/chakma-phonetic-keyboard.jpg",
      "/project/chakma-phonetic-keyboard/01-hero.jpg",
      "/project/chakma-phonetic-keyboard/02-roman-to-chakma.jpg",
      "/project/chakma-phonetic-keyboard/03-chakma-to-roman.jpg",
      "/project/chakma-phonetic-keyboard/04-rulebook.jpg",
      "/project/chakma-phonetic-keyboard/05-orthographic-rules.jpg",
      "/project/chakma-phonetic-keyboard/06-references.jpg",
      "/project/chakma-phonetic-keyboard/07-docs.jpg",
    ],
    tags: ["JavaScript", "Unicode", "NLP", "Transliteration"],
    content: `Chakma Script Tools — three transliteration engines around the Chakma script, plus web pages that drive them.

## Features

- Roman → Chakma phonetic typing with syllable buffer and Unicode reordering.
- Bengali → Chakma transliteration with akshara segmentation and schwa heuristics.
- Chakma → Bengali / Roman conversion.
- Rules derived from a 1,155-sentence aligned corpus with confidence scores.
- Zero-dependency ES modules with full mapping documentation.

## Built With

- **JavaScript** — dependency-free engines
- **Unicode** — Chakma block handling`,
  },
  {
    slug: "uttoron",
    name: "Uttoron",
    desc: "Mentorship platform for women in Bangladesh",
    category: "website",
    date: "2026-08-03",
    tags: ["HTML", "CSS", "JavaScript"],
    content: `Uttoron is a mentorship platform for women in Bangladesh, connecting mentees with women leaders through a guided cohort programme.

## Features

- Programme journey and growth areas.
- Mentor profiles and directory.
- Cohort gallery, FAQ and contact pages.
- Fully responsive static site.

## Built With

- **HTML, CSS & JavaScript** — lightweight static site`,
  },
  {
    slug: "ucsi-career-portal",
    name: "UCSI Career Portal",
    desc: "Job application portal & HR dashboard",
    category: "website",
    date: "2026-01-01",
    tags: ["React", "PHP", "MySQL", "Tailwind CSS"],
    content: `Career application portal for UCSI University Bangladesh. Applicants submit job applications through an OTP-verified public form; HR reviews, filters and triages them in an admin dashboard.

## My Role

Full Stack Engineer — built the application form, PHP API and React dashboard.

## Features

- Single-page application form with repeatable education, experience and referee rows.
- Photo, signature and CV uploads.
- Email OTP verification before anything is stored.
- Application number issued on success; site-wide close with custom notice.
- Dashboard overview by status, applicant type, department and position.
- Server-side paginated applications table with filters and search.

## Built With

- **React + Vite** — admin dashboard
- **PHP** — form handling and API
- **MySQL** — data storage`,
  },
  {
    slug: "wydiz",
    name: "Wydiz",
    desc: "Web, product & brand design studio website",
    category: "website",
    href: "https://wydiz.com/",
    images: ["/project/hero/wydiz.jpg"],
    date: "2026-01-13",
    tags: ["React", "Vite", "Tailwind CSS"],
    content: `Website for Wydiz, a web, product and brand design studio.

## Features

- Studio showcase with case studies.
- Services and pricing pages.
- Contact and inquiry flow.
- Responsive, animation-rich design.

## Built With

- **React + Vite** — frontend
- **Tailwind CSS** — styling`,
  },
  {
    slug: "nxtlab",
    name: "NxTlab",
    desc: "FutureTech research lab website — UFTB",
    category: "website",
    href: "https://nxtlab.site/",
    images: ["/project/hero/nxtlab.jpg"],
    date: "2025-12-16",
    tags: ["Next.js", "Tailwind CSS", "TypeScript"],
    content: `Website for NxTlab, the FutureTech research and innovation lab at the University of Frontier Technology, Bangladesh.

## Features

- Featured research carousel and research focus areas by faculty.
- Projects, publications, mentors, events and news sections.
- Lab stats: publications, funded research and members.
- Responsive design.

## Built With

- **Next.js** — web framework
- **Tailwind CSS** — styling`,
  },
  {
    slug: "ucsi-book-catalog",
    name: "Book Catalog",
    desc: "Desktop PDF book catalog for Windows",
    category: "app",
    date: "2026-07-28",
    tags: ["Electron", "JavaScript"],
    content: `A desktop app to catalog and manage PDF books stored across folders on a Windows PC.

## Features

- Excel-like table for managing books.
- Open PDFs or reveal them in File Explorer.
- Search by title, author or category.
- CSV import and export; data stored locally.

## Built With

- **Electron** — desktop app framework`,
  },
  {
    slug: "digital-books-repository",
    name: "Digital Books Repository",
    desc: "University digital library",
    category: "website",
    date: "2025-09-12",
    tags: ["React", "TypeScript", "PHP", "MySQL"],
    content: `A digital library for UCSI University Bangladesh where students and faculty browse and read the university's PDF book collection.

## Features

- Book browsing and search.
- PDF storage with metadata.
- Admin management of the collection.

## Built With

- **React + TypeScript** — frontend
- **PHP** — backend API
- **MySQL** — PDF and metadata storage`,
  },
  {
    slug: "qamla-crew-website",
    name: "Qamla Crew Website",
    desc: "Hospitality staffing website — UK",
    category: "website",
    href: "https://qamlacrew.com/",
    date: "2025-02-15",
    images: ["/project/hero/qamla-crew-website.jpg", "/project/qamla-crew.png"],
    tags: ["Next.js", "Tailwind CSS"],
    content: `Marketing website for Qamla Crew, a UK hospitality staffing partner connecting businesses with reliable staff and professionals seeking flexible work.

## Features

- Employer and job-seeker journeys.
- Candidacy application and hire-with-us forms.
- Worker categories, FAQ and referral pages.
- Privacy policy and account deletion pages for the companion app.

## Built With

- **Next.js** — web framework
- **Tailwind CSS** — styling`,
  },
  {
    slug: "changmabhach",
    name: "ChangmaBhach",
    desc: "ML-powered Chakma language learning app",
    category: "app",
    href: "https://june-chakma.vercel.app/apps/changmabhach.html",
    date: "2023-08-01",
    images: [
      "/project/hero/changmabhach.jpg",
      "/project/changmabhach/changmabhach1.png",
      "/project/changmabhach/changmabhach2.png",
      "/project/changmabhach/changmabhach3.png",
      "/project/changmabhach/changmabhach4.png",
      "/project/changmabhach/changmabhach5.png",
      "/project/changmabhach/changmabhach6.png",
      "/project/changmabhach/changmabhach7.png",
      "/project/changmabhach/changmabhach8.png",
      "/project/changmabhach/changmabhach9.png",
      "/project/changmabhach/changmabhach10.png",
    ],
    tags: ["Flutter", "TensorFlow Lite", "CNN", "Machine Learning"],
    content: `ChangmaBhach is an ML-powered mobile application designed to help preserve and revive the Chakma language — an endangered script — by making it interactive and accessible to learners of all levels.

## My Role

Full-Stack Engineer — built the mobile app, trained the ML model, and integrated on-device inference.

## Features

- Interactive handwriting practice with real-time recognition and feedback.
- Structured lessons for learning Chakma vowels, consonants, and diacritics.
- Comprehensive dictionary with Chakma-Bangla translations.
- Flashcards and alphabet table for supplemental learning.
- Offline functionality for learning without internet connection.
- Progress tracking and performance feedback.

## Built With

- **Flutter** — cross-platform mobile UI
- **TensorFlow Lite** — on-device ML inference
- **Convolutional Neural Network** — handwriting recognition model
- **Machine Learning Model** — trained on custom Chakma script dataset`,
  },
  {
    slug: "buddhimotta",
    name: "Buddhimotta",
    desc: "Multiple intelligence assessment app",
    category: "app",
    href: "https://june-chakma.vercel.app/apps/changmabhach.html",
    date: "2023-05-01",
    images: [
      "/project/buddhimotta/buddhimotta.png",
      "/project/buddhimotta/buddhimotta2.png",
      "/project/buddhimotta/buddhimotta3.png",
      "/project/buddhimotta/buddhimotta4.png",
      "/project/buddhimotta/buddhimotta5.png",
      "/project/buddhimotta/buddhimotta6.png",
      "/project/buddhimotta/buddhimotta7.png",
      "/project/buddhimotta/buddhimotta8.png",
      "/project/buddhimotta/buddhimotta9.png",
      "/project/buddhimotta/buddhimotta10.png",
      "/project/buddhimotta/buddhimotta11.png",
      "/project/buddhimotta/buddhimotta12.png",
    ],
    tags: ["Flutter", "Dart", "Firebase"],
    content: `- Mobile application based on Howard Gardner's Theory of Multiple Intelligences.
- Assesses users across 8 intelligence types through interactive questions.
- Provides personalized feedback and learning style recommendations.
- Designed for educational institutions and self-discovery.`,
  },
  {
    slug: "mitschke-immo",
    name: "Mitschke Immo",
    desc: "Real estate website design & development",
    category: "website",
    href: "https://mitschke-immo.de/",
    date: "2024-01-01",
    images: [
      "/project/hero/mitschke-immo.jpg",
      "/project/martin-mitschke/martin-mitschke.png",
      "/project/martin-mitschke/martin-mitschke2.png",
      "/project/martin-mitschke/martin-mitschke3.png",
      "/project/martin-mitschke/martin-mitschke4.png",
    ],
    tags: ["Next.js", "Firebase", "Cloudinary", "Claude"],
    content: `Developed a modern and user-friendly real estate website for Martin Mitschke Immobilien, focused on property buying, selling, and rental services in Germany.

## My Role

Full-Stack Engineer — designed and developed the full website from UI to backend integration.

## Features

- Fully responsive design optimized for performance and trust-building.
- Property listings with image galleries and contact forms.
- Blog section for real estate insights, market trends, and investment guidance.
- Testimonials section and clear service workflows.
- SEO optimization for improved organic reach.

## Built With

- **Next.js** — full-stack web framework
- **Firebase** — backend and data storage
- **Cloudinary** — image management and optimization
- **Claude** — AI-assisted design and development`,
  },
  {
    slug: "wexford",
    name: "Wexford",
    desc: "Education consultancy website for UK study abroad",
    category: "website",
    href: "https://wexfordeducare.com/",
    date: "2024-05-01",
    images: [
      "/project/hero/wexford.jpg",
      "/project/wexford/wexford.png",
      "/project/wexford/wexford2.png",
      "/project/wexford/wexford3.png",
      "/project/wexford/wexford4.png",
      "/project/wexford/wexford5.png",
    ],
    tags: ["Next.js", "Web Hosting", "Claude"],
    content: `Developed a professional and conversion-focused website for an education consultancy that helps students pursue higher education in the UK.

## My Role

Frontend Engineer — built the full website UI with a focus on lead generation and student journey clarity.

## Features

- Service pages covering university partnerships, eligibility guidance, and end-to-end support.
- Lead generation forms for initial inquiry and course selection.
- Clear pathways for application assistance and enrollment support.
- Clean UI/UX with responsive design for international student audiences.
- Structured content to guide users from inquiry to application.

## Built With

- **Next.js** — web framework
- **Web Hosting** — deployment and domain setup
- **Claude** — AI-assisted development`,
  },
  {
    slug: "compileq",
    name: "CompileQ",
    desc: "Corporate website — UK-based company",
    category: "website",
    href: "https://compileq.co.uk/",
    date: "2024-04-01",
    images: ["/project/hero/compileq.jpg", "/project/compileq.png"],
    tags: ["Next.js", "TypeScript", "Tailwind CSS", "Framer Motion"],
    content: `- Corporate marketing website for CompileQ, a UK-based software company.
- Designed with a modern, professional aesthetic using Framer Motion animations.
- Fully responsive and optimized for performance and accessibility.
- Delivered as a remote contract project.`,
  },
  {
    slug: "fly-the-plane",
    name: "Fly the Plane",
    desc: "Interactive 3D web game",
    category: "website",
    href: "http://fly-the-plane.vercel.app/",
    date: "2023-07-01",
    images: ["/project/hero/fly-the-plane.jpg", "/project/fly-the-plane.png"],
    tags: ["Three.js", "JavaScript", "WebGL"],
    content: `- Browser-based 3D flying game built with Three.js and WebGL.
- Procedurally generated terrain with real-time physics simulation.
- Smooth controls supporting keyboard and touch input.
- Deployed as a lightweight, no-install web experience.`,
  },
  {
    slug: "limoncello-london",
    name: "Limoncello London",
    desc: "Restaurant website",
    category: "website",
    href: "https://limoncellolondon.co.uk/",
    date: "2023-12-01",
    images: ["/project/hero/limoncello-london.jpg", "/project/lemoncello.png"],
    tags: ["Next.js", "Tailwind CSS"],
    content: `- Elegant restaurant website for Limoncello, a London-based Italian dining venue.
- Features menu showcasing, reservation links, and location information.
- Designed with a warm, Mediterranean aesthetic.
- Optimized for mobile browsers with fast load times.`,
  },
];

export function getProjectBySlug(slug: string) {
  return PROJECTS.find((p) => p.slug === slug);
}

// Highlighted projects: shown on the home page and first on /projects, in this order.
export const KEY_PROJECT_SLUGS = [
  "changmabhach",
  "quiz-witty",
  "the-south-asian-story",
  "mitschke-immo-valuation",
];

export const KEY_PROJECTS = KEY_PROJECT_SLUGS
  .map((slug) => PROJECTS.find((p) => p.slug === slug))
  .filter((p): p is Project => Boolean(p));

const keyRank = (slug: string) => {
  const i = KEY_PROJECT_SLUGS.indexOf(slug);
  return i === -1 ? KEY_PROJECT_SLUGS.length : i;
};

const hasCover = (p: Project) => (p.images?.length ?? 0) > 0;

/**
 * Key projects first (in KEY_PROJECT_SLUGS order), then projects with screenshots,
 * then those without (generated banners). Each group keeps its original order.
 */
export const sortKeyProjectsFirst = (projects: Project[]) =>
  [...projects].sort(
    (a, b) => keyRank(a.slug) - keyRank(b.slug) || Number(hasCover(b)) - Number(hasCover(a))
  );

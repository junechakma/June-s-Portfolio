import type { Achievement } from "@/data/achievements";

export type Research = Achievement;

export const RESEARCH: Research[] = [
  {
    id: "chakma-phonetic-keyboard",
    title: "Chakma Phonetic Input & Transliteration Engines",
    subtitle: "Low-resource script computing · Resource & system paper in preparation",
    date: "2026 — Ongoing",
    description: `Building the first documented **phonetic input method for the Chakma script** (𑄌𑄋𑄴𑄟𑄳𑄦) — three transliteration engines: **Roman → Chakma**, **Bengali → Chakma** and **Chakma → Bengali / Roman**.\n\nKey contributions: a machine-readable romanisation proposal, a **syllable-buffering emitter** that reorders typed input into correct Unicode storage order, false-friend blocking, ambiguity ranked as candidates, and speech-vs-spelling variants.\n\nEvaluation on a **1,154-sentence aligned corpus** (Bangla / Chakma / romanised / POS) — round-trip fidelity currently **62.4%**, with failures being categorised for the results section. Next: user validation with native typists.`,
    link: "/projects/chakma-phonetic-keyboard",
    linkLabel: "View Project",
  },
  {
    id: "chakma-translator",
    title: "Changma — RAG-based Chakma Translation System",
    subtitle: "Low-resource machine translation · Publication planned",
    date: "2026 — Ongoing",
    description: `A **retrieval-augmented translator** for Chakma: users query in English, Bengali or Chakma and get the Chakma translation grounded in verified sources.\n\nOriginal data assets: a **22,352-entry Chakma ↔ Bengali dictionary** OCR'd from two printed books and verified page by page, a **1,964-row parallel sentence corpus**, a **194-chunk grammar reference**, and a rule-based Bangla → Latin romanizer built from scratch.\n\nSystem: **Supabase / pgvector** with HNSW indexes and trigram fallback, **Gemini** embeddings and generation, and a checkpointed, rate-limit-aware ingestion pipeline.`,
    link: "/projects/chakma-translator",
    linkLabel: "View Project",
  },
];

import type { Metadata } from "next";
import Link from "next/link";
import { MascotGallery } from "@/components/mascot";

export const metadata: Metadata = {
  title: "Mascot — June Chakma",
  description: "Every expression of the portfolio mascot.",
};

export default function MascotPage() {
  return (
    <div className="mx-auto md:max-w-4xl border-x border-edge min-h-screen">
      <div className="screen-line-after flex items-center justify-between px-4 py-2">
        <h1 className="font-mono text-sm font-medium">Mascot expressions</h1>
        <Link href="/" className="text-xs text-muted-foreground hover:text-foreground">
          ← Home
        </Link>
      </div>
      <MascotGallery />
    </div>
  );
}

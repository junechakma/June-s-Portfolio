import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "June Chakma — Fullstack Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const line = "#26262b";

export default async function OpengraphImage() {
  const photo = await readFile(join(process.cwd(), "public/images/me-black.png"));
  const src = `data:image/png;base64,${photo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0a0a0c",
          color: "#fafafa",
          position: "relative",
          fontFamily: "monospace",
        }}
      >
        {/* The site's framed column and full-width rules */}
        <div style={{ position: "absolute", left: 90, top: 0, bottom: 0, width: 1, background: line }} />
        <div style={{ position: "absolute", right: 90, top: 0, bottom: 0, width: 1, background: line }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 90, height: 1, background: line }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 90, height: 1, background: line }} />

        <div style={{ display: "flex", alignItems: "center", gap: 56, padding: "0 140px", width: "100%" }}>
          <img
            src={src}
            width={300}
            height={300}
            alt=""
            style={{ border: `1px solid ${line}`, filter: "grayscale(1)" }}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ fontSize: 76, fontWeight: 700, fontFamily: "sans-serif", letterSpacing: -2 }}>
              June Chakma
            </div>
            <div style={{ fontSize: 30, color: "#a1a1aa" }}>Fullstack Developer · Researcher</div>
            <div style={{ fontSize: 24, color: "#71717a" }}>Next.js · React · Node.js · Flutter</div>
            <div style={{ display: "flex", marginTop: 22, fontSize: 26, color: "#fafafa" }}>
              <span style={{ color: "#71717a" }}>$&nbsp;</span>junechakma.com
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}

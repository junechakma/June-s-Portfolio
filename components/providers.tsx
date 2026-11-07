"use client";

import { ThemeProvider } from "next-themes";

// next-themes renders an inline <script> to set the theme before paint. It runs
// from the server HTML; on the client React 19 warns about rendering a script
// tag, so mark it inert there.
const scriptProps =
  typeof window === "undefined" ? undefined : ({ type: "application/json" } as const);

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      scriptProps={scriptProps}
    >
      {children}
    </ThemeProvider>
  );
}

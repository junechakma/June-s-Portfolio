"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ProfileAvatar() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const src = !mounted || resolvedTheme === "dark"
    ? "/images/me-black.png"
    : "/images/me-white.png";

  return (
    <div className="relative size-32 sm:size-40 overflow-hidden border border-edge">
      <Image
        src={src}
        alt="June Chakma"
        width={160}
        height={160}
        priority
        className="size-full object-cover object-top select-none"
      />
    </div>
  );
}

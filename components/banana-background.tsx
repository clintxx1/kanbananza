"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

/**
 * Fixed, full-viewport tiled banana watermark that sits behind all content.
 * The image is applied via an inline style (not processed CSS) so the
 * `/public` asset URL resolves reliably, and it swaps with the theme.
 *
 * We render the light tile until mounted so the server HTML and the first
 * client render match (avoiding a hydration mismatch); the correct tile is
 * applied immediately after mount.
 */
export function BananaBackground() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const src =
    mounted && resolvedTheme === "dark"
      ? "/banana-tile-dark.svg"
      : "/banana-tile-light.svg";

  return (
    <div
      aria-hidden
      suppressHydrationWarning
      className="pointer-events-none fixed inset-0 -z-10"
      style={{ backgroundImage: `url(${src})`, backgroundRepeat: "repeat" }}
    />
  );
}

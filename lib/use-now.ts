"use client";

import { useEffect, useState } from "react";

/**
 * Returns a timestamp (ms) that refreshes every `intervalMs` while `active` is
 * true. Used to make running timers tick once per second without re-fetching.
 */
export function useNow(active: boolean, intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [active, intervalMs]);

  return now;
}

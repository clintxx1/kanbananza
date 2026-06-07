/**
 * Fractional ordering. Positions are plain numbers; to drop an item between two
 * neighbors we use their midpoint, so a move only writes the moved row. For a
 * personal v1 the gaps never realistically run out (would need ~50 stacked
 * inserts at the same slot); a normalization pass can be added later if needed.
 */
export function positionBetween(
  prev: number | null | undefined,
  next: number | null | undefined
): number {
  const p = prev ?? null;
  const n = next ?? null;
  if (p === null && n === null) return 1; // empty list
  if (p === null) return (n as number) - 1; // before the first item
  if (n === null) return (p as number) + 1; // after the last item
  return (p + n) / 2; // between two items
}

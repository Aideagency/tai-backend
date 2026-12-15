export function unlockChainError(
  courseId: number,
  prerequisiteId: number,
  prerequisiteOf: Map<number, number | null>,
): string | null {
  if (prerequisiteId === courseId) return 'A course cannot unlock itself';
  if (!prerequisiteOf.has(prerequisiteId)) {
    return 'The course it unlocks after was not found';
  }
  const seen = new Set<number>();
  let cursor: number | null | undefined = prerequisiteId;
  while (cursor != null && !seen.has(cursor)) {
    if (cursor === courseId) return 'These courses would unlock each other';
    seen.add(cursor);
    cursor = prerequisiteOf.get(cursor);
  }
  return null;
}

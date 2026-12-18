import { GROUPS, CONCEPT_BY_ID } from '../content'

/** Màu chương: gán theo thứ tự nhóm khái niệm, xoay vòng 4 màu c1..c4. */
export function chapterOf(conceptId: string): { name: string; color: string } {
  const gid = CONCEPT_BY_ID.get(conceptId)?.group
  const i = Math.max(0, GROUPS.findIndex((g) => g.id === gid))
  return { name: GROUPS[i]?.name ?? '', color: `var(--c${(i % 4) + 1})` }
}
export const tintOf = (color: string) => `color-mix(in srgb, ${color} 14%, var(--card))`

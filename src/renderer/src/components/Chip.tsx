import type { ReactNode } from 'react'
import { tintOf } from '../lib/chapter'

export function Chip({ color, children, title }: { color: string; children: ReactNode; title?: string }) {
  return (
    <span title={title} className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold" style={{ color, background: tintOf(color) }}>
      {children}
    </span>
  )
}

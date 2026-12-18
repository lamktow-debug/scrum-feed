import { BookOpen } from 'lucide-react'
import type { Card, Source } from '@shared/types'
import { useApp } from '../store'
import { printedPage } from '../content'
import { Button } from '@/components/ui/button'
import { Switch as UiSwitch } from '@/components/ui/switch'

export function Switch(p: { checked: boolean; onChange: (v: boolean) => void; label: string; testId?: string }) {
  return <UiSwitch checked={p.checked} onCheckedChange={p.onChange} aria-label={p.label} data-testid={p.testId} />
}

export function SourceButton({ source, label, primary = false }: { source: Source; label: string; primary?: boolean }) {
  const openSource = useApp((s) => s.openSource)
  return (
    <div className="mt-3 flex items-center gap-3">
      <Button type="button" size="sm" variant={primary ? 'default' : 'outline'} className="rounded-full" data-testid="open-source" data-quote={source.quote} onClick={() => openSource(source)}>
        <BookOpen /> {label}
      </Button>
      <span className="text-xs text-muted-foreground">Trang {printedPage(source.page)}</span>
    </div>
  )
}

export function cardTitle(c: Card): string {
  switch (c.type) {
    case 'quiz':
      return c.question
    case 'myth':
      return c.myth
    default:
      return c.title
  }
}

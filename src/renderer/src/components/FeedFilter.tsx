import { useState } from 'react'
import { ListFilter } from 'lucide-react'
import type { CardType } from '@shared/types'
import { useApp } from '../store'
import { CONCEPTS, GROUPS, TYPE_LABEL } from '../content'
import { Button } from '@/components/ui/button'

const TYPES: CardType[] = ['concept', 'didyouknow', 'myth', 'quiz', 'scenario', 'outside']

export function FeedFilter() {
  const feedKind = useApp((s) => s.feedKind)
  const active = feedKind.kind === 'filter'
  const [open, setOpen] = useState(false)
  const [types, setTypes] = useState<CardType[]>(active ? feedKind.types : [])
  const [concept, setConcept] = useState<string>(active ? (feedKind.conceptId ?? '') : '')
  const apply = () => {
    useApp.getState().startFeed(types.length || concept ? { kind: 'filter', conceptId: concept || null, types } : { kind: 'feed' })
    setOpen(false)
  }
  return (
    <div className="relative">
      <Button type="button" size="sm" variant={active ? 'secondary' : 'outline'} aria-expanded={open} data-testid="filter-toggle" onClick={() => setOpen(!open)}>
        <ListFilter /> Lọc
      </Button>
      {open && (
        <div className="absolute left-0 top-full z-30 mt-2 w-[320px] rounded-xl border bg-card p-4 text-card-foreground shadow-lg" data-testid="filter-panel">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Loại thẻ</div>
          <div className="mb-4 flex flex-wrap gap-1.5">
            {TYPES.map((t) => (
              <button key={t} type="button" aria-pressed={types.includes(t)} data-testid={`filter-type-${t}`} onClick={() => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])} className={`rounded-full border px-3 py-1 text-[13px] ${types.includes(t) ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>
                {TYPE_LABEL[t]}
              </button>
            ))}
          </div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="filter-concept">Khái niệm</label>
          <select id="filter-concept" value={concept} onChange={(e) => setConcept(e.target.value)} className="mb-4 w-full rounded-md border bg-background px-2 py-1.5 text-sm">
            <option value="">Tất cả khái niệm</option>
            {GROUPS.map((g) => (
              <optgroup key={g.id} label={g.name}>
                {CONCEPTS.filter((c) => c.group === g.id).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => { setTypes([]); setConcept(''); useApp.getState().startFeed({ kind: 'feed' }); setOpen(false) }}>Xoá lọc</Button>
            <Button type="button" size="sm" data-testid="filter-apply" onClick={apply}>Áp dụng</Button>
          </div>
        </div>
      )}
    </div>
  )
}

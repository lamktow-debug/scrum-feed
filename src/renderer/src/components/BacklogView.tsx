import { useState } from 'react'
import { CalendarDays, Clock, GripVertical, ListChecks, Play, ArrowDown, ArrowUp, CircleCheck, Inbox, RefreshCw } from 'lucide-react'
import { currentSprint, moveToBacklog, moveToSprint, reorderBacklog, startNextSprint } from '@shared/plan'
import type { LessonStatus } from '@shared/types'
import { useApp } from '../store'
import { lessonsOf, planOf, type Lesson } from '../lib/lessons'
import { tintOf } from '../lib/chapter'
import { PageBody, PageHeader } from './Page'
import { Button } from '@/components/ui/button'

const ST_ICON: Record<LessonStatus, typeof Inbox> = { todo: Inbox, doing: Play, review: RefreshCw, done: CircleCheck }
const fmt = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}`

function Row({ l, n, onDrop, actions }: { l: Lesson; n: number; onDrop?: (dragId: string) => void; actions: React.ReactNode }) {
  const Icon = ST_ICON[l.status]
  return (
    <div
      draggable
      data-testid="backlog-row"
      data-id={l.id}
      onDragStart={(e) => e.dataTransfer.setData('text/plain', l.id)}
      onDragOver={(e) => onDrop && e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onDrop?.(e.dataTransfer.getData('text/plain'))
      }}
      className="flex items-center gap-3 border-b px-3.5 py-2 text-sm last:border-0"
    >
      <GripVertical className="size-[15px] cursor-grab text-muted-foreground" />
      <span className="w-5 text-xs text-muted-foreground">{n}</span>
      <span className="w-14 text-xs text-muted-foreground">{l.key}</span>
      <span className="flex-1 font-medium">{l.name}</span>
      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold" style={{ color: l.color, background: tintOf(l.color) }}>{l.chapter}</span>
      <span className="inline-flex w-14 items-center gap-1 text-[12.5px] text-muted-foreground"><Clock className="size-3.5" />{l.mins}’</span>
      <span className="flex w-24 items-center gap-1.5"><i className="block h-1 flex-1 rounded-full bg-border"><b className="block h-1 rounded-full" style={{ width: `${l.pct}%`, background: l.color }} /></i><b className="w-8 text-xs font-semibold">{l.pct}%</b></span>
      <Icon className="size-[17px]" style={{ color: l.status === 'done' ? 'var(--c1)' : l.status === 'doing' ? 'var(--c2)' : l.status === 'review' ? 'var(--c3)' : 'var(--muted-foreground)' }} aria-label={l.status} />
      {actions}
    </div>
  )
}

export function BacklogView() {
  const progress = useApp((s) => s.progress)
  const setPlan = useApp((s) => s.setPlan)
  const [sprintOver, setSprintOver] = useState(false)
  const plan = planOf(progress)
  const sprint = currentSprint(plan)
  const inSprint = lessonsOf(progress, sprint.items)
  const backlog = lessonsOf(progress, plan.backlog)
  const total = inSprint.reduce((a, l) => a + l.mins, 0)
  const btn = 'flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted'
  return (
    <>
      <PageHeader title="Backlog" icon={<ListChecks className="size-4" />}>
        <span className="text-[13px] opacity-80">Kéo để sắp xếp và đưa vào Sprint</span>
      </PageHeader>
      <PageBody>
        <section className="mb-4 overflow-hidden rounded-xl border bg-card" onDragOver={(e) => { e.preventDefault(); setSprintOver(true) }} onDragLeave={() => setSprintOver(false)} onDrop={(e) => { setSprintOver(false); const id = e.dataTransfer.getData('text/plain'); if (id && plan.backlog.includes(id)) setPlan((p) => moveToSprint(p, id)) }} data-testid="sprint-zone" style={sprintOver ? { outline: '2px solid var(--primary)' } : undefined}>
          <div className="flex items-center gap-2.5 bg-muted px-3.5 py-2.5 text-sm">
            <Play className="size-4 text-primary" />
            <b className="font-semibold">Sprint học {sprint.id.slice(1)}</b>
            <span className="inline-flex items-center gap-1 text-muted-foreground"><CalendarDays className="size-3.5" />{fmt(sprint.start)}–{fmt(sprint.end)}</span>
            <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="size-3.5" />{total}’</span>
            <span className="ml-auto rounded-full bg-ok px-2.5 py-0.5 text-xs font-semibold text-ok-text">Đang chạy</span>
          </div>
          {inSprint.length === 0 && <p className="m-0 px-4 py-5 text-sm text-muted-foreground">Chưa có bài nào. Kéo bài từ Backlog vào đây.</p>}
          {inSprint.map((l, i) => (
            <Row key={l.id} l={l} n={i + 1} actions={<button type="button" className={btn} aria-label={`Trả ${l.name} về Backlog`} title="Trả về Backlog" onClick={() => setPlan((p) => moveToBacklog(p, l.id, 0))}><ArrowDown className="size-4" /></button>} />
          ))}
        </section>
        <section className="overflow-hidden rounded-xl border bg-card" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData('text/plain'); if (id && sprint.items.includes(id)) setPlan((p) => moveToBacklog(p, id)) }} data-testid="backlog-zone">
          <div className="flex items-center gap-2.5 bg-muted px-3.5 py-2.5 text-sm">
            <ListChecks className="size-4 text-primary" />
            <b className="font-semibold">Backlog</b>
            <span className="text-muted-foreground">{backlog.length} bài</span>
            <Button type="button" size="sm" variant="outline" className="ml-auto rounded-full" disabled={!backlog.length} onClick={() => setPlan(startNextSprint)}>
              <Play /> Sprint kế tiếp
            </Button>
          </div>
          {backlog.map((l, i) => (
            <Row
              key={l.id}
              l={l}
              n={sprint.items.length + i + 1}
              onDrop={(id) => id && (plan.backlog.includes(id) ? setPlan((p) => reorderBacklog(p, id, i)) : setPlan((p) => moveToBacklog(p, id, i)))}
              actions={
                <span className="flex">
                  <button type="button" className={btn} aria-label={`Đưa ${l.name} vào Sprint`} title="Đưa vào Sprint" onClick={() => setPlan((p) => moveToSprint(p, l.id))}><ArrowUp className="size-4" /></button>
                </span>
              }
            />
          ))}
        </section>
      </PageBody>
    </>
  )
}

import { useState } from 'react'
import { motion } from 'motion/react'
import { AlertTriangle, CalendarDays, Clock, Copy, Flag, GripVertical, Inbox, Play, RefreshCw, Target, CircleCheck } from 'lucide-react'
import { currentSprint, startNextSprint, STATUS_LABEL, STATUS_ORDER } from '@shared/plan'
import type { LessonStatus } from '@shared/types'
import { useApp } from '../store'
import { lessonsOf, planOf, type Lesson } from '../lib/lessons'
import { tintOf } from '../lib/chapter'
import { PageHeader } from './Page'
import { Button } from '@/components/ui/button'

const COL_ICON = { todo: Inbox, doing: Play, review: RefreshCw, done: CircleCheck }
const COL_COLOR: Record<LessonStatus, string> = { todo: 'var(--muted-foreground)', doing: 'var(--c2)', review: 'var(--c3)', done: 'var(--c1)' }
const fmt = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}`

export function LessonCard({ l, draggable = true }: { l: Lesson; draggable?: boolean }) {
  const study = () => {
    useApp.getState().startFeed({ kind: 'concept', conceptId: l.id })
    useApp.setState({ route: 'feed' })
  }
  return (
    <motion.div
      layout
      draggable={draggable}
      onDragStart={(e) => {
        ;(e as unknown as DragEvent).dataTransfer?.setData('text/plain', l.id)
      }}
      data-testid="lesson"
      data-id={l.id}
      className="mb-2 cursor-grab rounded-[10px] border bg-card p-3 active:cursor-grabbing"
    >
      <div className="mb-2 flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold" style={{ color: l.color, background: tintOf(l.color) }}>
          <GripVertical className="size-3 opacity-60" /> {l.chapter}
        </span>
        <span className="ml-auto text-xs text-muted-foreground">{l.key}</span>
      </div>
      <div className="mb-2.5 text-sm font-medium leading-snug">{l.name}</div>
      <div className="flex items-center gap-2">
        <span className="h-1 flex-1 rounded-full bg-border"><i className="block h-1 rounded-full" style={{ width: `${l.pct}%`, background: l.color }} /></span>
        <b className="text-xs font-semibold">{l.pct}%</b>
      </div>
      <div className="mt-2 flex items-center gap-3.5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1"><Copy className="size-3" /> {l.cards}</span>
        <span className="inline-flex items-center gap-1"><Clock className="size-3" /> {l.mins}’</span>
        {l.due > 0 && <span className="inline-flex items-center gap-1 font-semibold text-bad-text"><AlertTriangle className="size-3" /> {l.due} đến hạn</span>}
        <button type="button" aria-label={`Học ${l.name}`} title="Học bài này" onClick={study} className="ml-auto flex size-6 items-center justify-center rounded-md hover:bg-muted"><Play className="size-3.5" /></button>
      </div>
    </motion.div>
  )
}

export function BoardView() {
  const progress = useApp((s) => s.progress)
  const moveLesson = useApp((s) => s.moveLesson)
  const setPlan = useApp((s) => s.setPlan)
  const [over, setOver] = useState<LessonStatus | null>(null)
  const plan = planOf(progress)
  const sprint = currentSprint(plan)
  const lessons = lessonsOf(progress, sprint.items)
  const days = Math.max(0, Math.round((new Date(`${sprint.end}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000))
  return (
    <>
      <PageHeader title={`Sprint học ${sprint.id.slice(1)}`} icon={<CalendarDays className="size-4" />}>
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">{fmt(sprint.start)}–{fmt(sprint.end)} · còn {days} ngày</span>
        <Button type="button" size="sm" className="rounded-full" disabled={!plan.backlog.length} title={plan.backlog.length ? 'Kết thúc Sprint và bắt đầu Sprint kế tiếp' : 'Backlog đã hết'} onClick={() => setPlan(startNextSprint)}>
          <Flag /> Kết thúc
        </Button>
      </PageHeader>
      <div className="flex min-h-0 flex-1 flex-col px-6 pb-5 pt-4">
        <div className="mb-3.5 flex items-center gap-2.5 text-sm">
          <Target className="size-[18px] text-primary" />
          <span className="font-medium">{sprint.goal || 'Chưa đặt mục tiêu Sprint'}</span>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-4 gap-3">
          {STATUS_ORDER.map((st) => {
            const Icon = COL_ICON[st]
            const list = lessons.filter((l) => l.status === st)
            return (
              <div
                key={st}
                data-testid={`col-${st}`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOver(st)
                }}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => {
                  e.preventDefault()
                  setOver(null)
                  const id = e.dataTransfer.getData('text/plain')
                  if (id && sprint.items.includes(id)) moveLesson(id, st)
                }}
                className={`flex min-h-0 flex-col rounded-xl bg-muted/70 p-2.5 transition-colors ${over === st ? 'ring-2 ring-primary' : ''}`}
              >
                <div className="mb-2 flex items-center gap-2 px-1 text-[13px] font-semibold">
                  <Icon className="size-[17px]" style={{ color: COL_COLOR[st] }} /> {STATUS_LABEL[st]}
                  <span className="ml-auto rounded-full bg-card px-2 text-xs font-medium text-muted-foreground">{list.length}</span>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">{list.map((l) => <LessonCard key={l.id} l={l} />)}</div>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

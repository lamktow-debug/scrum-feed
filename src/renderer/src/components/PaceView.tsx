import { CalendarDays, ChartLine, Clock, Copy, Zap } from 'lucide-react'
import { addDays, burndown, currentSprint, velocity } from '@shared/plan'
import { useApp, todayStr } from '../store'
import { cardsOf, planOf } from '../lib/lessons'
import { PageBody, PageHeader } from './Page'

const Stat = ({ icon: I, n, l, c }: { icon: typeof Copy; n: string; l: string; c: string }) => (
  <div className="mr-6 flex items-center gap-2.5 border-r pr-6 last:border-0">
    <I className="size-5" style={{ color: c }} />
    <b className="text-xl font-semibold">{n}</b>
    <span className="text-[13px] text-muted-foreground">{l}</span>
  </div>
)

export function PaceView() {
  const progress = useApp((s) => s.progress)
  const plan = planOf(progress)
  const today = todayStr()
  const sprint = currentSprint(plan)
  const b = burndown(sprint, cardsOf, progress.answers, today)
  const v = velocity(plan, cardsOf, progress.answers)
  const known = b.remaining.filter((x): x is number => x !== null)
  const left = known.length ? known[known.length - 1] : b.total
  const elapsed = Math.max(1, known.length - 1)
  const rate = (b.total - left) / elapsed
  const eta = rate > 0 ? addDays(today, Math.ceil(left / rate)) : null
  const avg = v.length ? Math.round(v.reduce((a, x) => a + x.done, 0) / v.length) : 0
  const idealNow = b.ideal[Math.min(known.length - 1, b.ideal.length - 1)] ?? b.total
  const behind = left - idealNow
  const W = 540, H = 220, X = (i: number) => 40 + (i * (W - 56)) / (b.days.length - 1), Y = (n: number) => 12 + (1 - n / Math.max(1, b.total)) * (H - 40)
  const actual = b.remaining.map((r, i) => (r === null ? null : `${X(i)},${Y(r)}`)).filter(Boolean).join(' ')
  const vmax = Math.max(1, ...v.map((x) => x.done))
  return (
    <>
      <PageHeader title="Tốc độ học" icon={<ChartLine className="size-4" />}>
        <span className="text-[13px] opacity-80">Sprint học {sprint.id.slice(1)}</span>
      </PageHeader>
      <PageBody>
        <div className="mb-4 flex flex-wrap">
          <Stat icon={Copy} n={String(left)} l="thẻ còn lại" c="var(--c1)" />
          <Stat icon={Zap} n={String(avg)} l="thẻ / Sprint" c="var(--c2)" />
          <Stat icon={CalendarDays} n={eta ? eta.slice(8) + '/' + eta.slice(5, 7) : '—'} l="dự kiến xong" c="var(--c3)" />
          <Stat icon={Clock} n={behind > 0 ? `+${behind}` : String(behind)} l="thẻ so với lý tưởng" c="var(--c4)" />
        </div>
        <div className="flex gap-3.5">
          <section className="rounded-xl border bg-card p-4" style={{ width: 600 }}>
            <h3 className="mb-2 flex items-center gap-2 text-[15px] font-semibold"><ChartLine className="size-[18px] text-primary" /> Burndown</h3>
            <svg width={W} height={H + 24} role="img" aria-label="Burndown: số thẻ chưa nhớ còn lại theo ngày so với đường lý tưởng" data-testid="burndown">
              {[0, 0.5, 1].map((t) => <g key={t}><line x1="40" x2={W - 16} y1={Y(b.total * t)} y2={Y(b.total * t)} stroke="var(--border)" /><text x="32" y={Y(b.total * t) + 4} fontSize="12" textAnchor="end" fill="var(--muted-foreground)">{Math.round(b.total * t)}</text></g>)}
              {b.days.map((d, i) => <text key={d} x={X(i)} y={H + 12} fontSize="12" textAnchor="middle" fill="var(--muted-foreground)">{d.slice(8)}</text>)}
              <polyline points={b.ideal.map((n, i) => `${X(i)},${Y(n)}`).join(' ')} fill="none" stroke="var(--muted-foreground)" strokeDasharray="5 5" strokeWidth="1.6" />
              {actual && <polyline points={actual} fill="none" stroke="var(--primary)" strokeWidth="2.6" />}
              {b.remaining.map((r, i) => (r === null ? null : <circle key={i} cx={X(i)} cy={Y(r)} r="4" fill="var(--primary)" />))}
            </svg>
          </section>
          <section className="min-w-0 flex-1 rounded-xl border bg-card p-4">
            <h3 className="mb-2 flex items-center gap-2 text-[15px] font-semibold"><Zap className="size-[18px] text-primary" /> Velocity</h3>
            <svg viewBox="0 0 360 244" className="w-full" role="img" aria-label="Velocity: số thẻ nhớ được mỗi Sprint">
              {v.map((x, i) => {
                const h = (x.done / vmax) * 170
                const cur = i === v.length - 1
                return <g key={x.id}><rect x={24 + i * 56} y={200 - h} width="38" height={Math.max(2, h)} rx="6" fill="var(--primary)" opacity={cur ? 1 : 0.45} /><text x={43 + i * 56} y={192 - h} fontSize="12" fontWeight="600" textAnchor="middle" fill="var(--foreground)">{x.done}</text><text x={43 + i * 56} y="220" fontSize="12" textAnchor="middle" fill="var(--muted-foreground)">{x.id}</text></g>
              })}
              {avg > 0 && <line x1="16" x2="350" y1={200 - (avg / vmax) * 170} y2={200 - (avg / vmax) * 170} stroke="var(--c3)" strokeDasharray="4 4" strokeWidth="1.6" />}
            </svg>
          </section>
        </div>
      </PageBody>
    </>
  )
}

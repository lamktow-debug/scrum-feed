import { useState } from 'react'
import { CalendarClock, Play } from 'lucide-react'
import { MEETINGS } from '@shared/meeting'
import { useApp } from '../store'
import { PageBody, PageHeader } from './Page'
import { Button } from '@/components/ui/button'

export function MeetingView() {
  const [id, setId] = useState(MEETINGS[0].id)
  const m = MEETINGS.find((x) => x.id === id)!
  return (
    <>
      <PageHeader title="Chuẩn bị họp" icon={<CalendarClock className="size-4" />} />
      <PageBody>
        <p className="mb-5 max-w-[640px] text-muted-foreground">Chọn cuộc họp sắp tới. App gom khoảng 7 thẻ liên quan (khái niệm, hiểu lầm, tình huống, câu hỏi) để bạn lướt trong 3 phút, kèm những ý chính theo sách.</p>
        <div className="flex flex-wrap gap-6">
          <ul className="m-0 flex w-[280px] shrink-0 list-none flex-col gap-1 p-0" aria-label="Cuộc họp">
            {MEETINGS.map((x) => (
              <li key={x.id}>
                <button type="button" data-testid={`meeting-${x.id}`} aria-pressed={x.id === id} onClick={() => setId(x.id)} className={`w-full rounded-lg px-3 py-2.5 text-left ${x.id === id ? 'bg-muted font-semibold' : 'hover:bg-muted/60'}`}>
                  <div className="text-sm">{x.name}</div>
                  <div className="text-[12.5px] font-normal text-muted-foreground">{x.blurb}</div>
                </button>
              </li>
            ))}
          </ul>
          <section className="min-w-[320px] max-w-[560px] flex-1 rounded-2xl border bg-card p-6" aria-label={m.name}>
            <h2 className="mb-1 mt-0 font-serif text-2xl font-semibold">{m.name}</h2>
            <p className="mb-4 mt-0 text-sm text-muted-foreground">{m.blurb}</p>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Nhớ trước khi vào họp</div>
            <ul className="mb-6 mt-0 list-disc space-y-2 pl-5 leading-relaxed">
              {m.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <Button type="button" className="rounded-full" data-testid="meeting-start" onClick={() => useApp.getState().startMeeting(m.id)}>
              <Play /> Lướt thẻ chuẩn bị (3 phút)
            </Button>
          </section>
        </div>
      </PageBody>
    </>
  )
}

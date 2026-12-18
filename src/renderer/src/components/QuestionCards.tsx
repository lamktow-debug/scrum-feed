import { BookOpen, CircleCheck, CircleX } from 'lucide-react'
import type { ReactNode } from 'react'
import type { QuizCard, ScenarioCard } from '@shared/types'
import { useApp } from '../store'
import { printedPage } from '../content'
import { shuffledOrder } from './util'
import { Button } from '@/components/ui/button'

export function OptionRow(p: { n: number; text: string; state?: 'ok' | 'bad' | 'dim' | 'picked'; onClick?: () => void; disabled?: boolean; testId?: string; index?: number }) {
  const cls =
    p.state === 'ok' ? 'border-ok-line bg-ok' : p.state === 'bad' ? 'border-bad-line bg-bad' : p.state === 'picked' ? 'border-primary bg-brand-tint ring-2 ring-primary/30' : 'border-border bg-card hover:border-foreground/30'
  return (
    <button
      type="button"
      data-testid={p.testId}
      data-index={p.index}
      aria-disabled={p.disabled}
      aria-pressed={p.state === 'picked'}
      onClick={p.onClick}
      className={`mb-2.5 flex w-full items-center gap-3.5 rounded-xl border px-4 py-3 text-left text-[17px] transition-colors ${cls} ${p.state === 'dim' ? 'opacity-60' : ''}`}
    >
      <b className={`flex size-[26px] shrink-0 items-center justify-center rounded-[7px] text-[13px] font-semibold ${p.state === 'picked' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'} ${p.state === 'ok' ? '!text-ok-text' : ''} ${p.state === 'bad' ? '!text-bad-text' : ''}`}>{p.n}</b>
      <span className="flex-1">{p.text}</span>
      {p.state === 'ok' && <CircleCheck className="size-5 text-ok-text" aria-label="Đúng" />}
      {p.state === 'bad' && <CircleX className="size-5 text-bad-text" aria-label="Sai" />}
    </button>
  )
}

export function Explain({ rows, source, label }: { rows: { icon: 'book' | 'bad'; text: ReactNode }[]; source: { page: number; quote: string }; label: string }) {
  const openSource = useApp((s) => s.openSource)
  return (
    <div role="status" className="mt-4">
      <div className="rounded-xl bg-muted px-4.5 py-1.5 px-[18px] text-[15px] leading-relaxed">
        {rows.map((r, i) => (
          <div key={i} className={`flex gap-3 py-2.5 ${i ? 'border-t' : ''}`}>
            {r.icon === 'book' ? <BookOpen className="mt-0.5 size-[18px] shrink-0 text-primary" /> : <CircleX className="mt-0.5 size-[18px] shrink-0 text-bad-text" />}
            <span>{r.text}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Button type="button" size="sm" className="rounded-full" data-testid="open-source" data-quote={source.quote} onClick={() => openSource(source)}>
          <BookOpen /> {label}
        </Button>
        <span className="text-xs text-muted-foreground">Trang {printedPage(source.page)}</span>
      </div>
    </div>
  )
}

export function QuizBody({ itemKey, card }: { itemKey: string; card: QuizCard }) {
  const ans = useApp((s) => s.answered[itemKey])
  const answer = useApp((s) => s.answerQuestion)
  const order = shuffledOrder(itemKey, card.options.length)
  const wrongChosen = ans && !ans.correct ? card.options[ans.chosen] : null
  return (
    <>
      <h2 className="mb-5 mt-0 font-serif text-[28px] font-semibold leading-snug tracking-tight">{card.question}</h2>
      <div>
        {order.map((orig, pos) => {
          const o = card.options[orig]
          const state = ans ? (o.correct ? 'ok' : ans.chosen === orig ? 'bad' : 'dim') : undefined
          return <OptionRow key={orig} n={pos + 1} text={o.text} state={state} testId="option" index={orig} disabled={!!ans} onClick={() => !ans && answer(itemKey, orig)} />
        })}
      </div>
      {ans && (
        <Explain
          label="Giải thích trong sách"
          source={card.source}
          rows={[{ icon: 'book', text: <><strong>{ans.correct ? 'Đúng. ' : 'Chưa đúng. '}</strong>{card.explanation}</> }, ...(wrongChosen?.why ? [{ icon: 'bad' as const, text: wrongChosen.why }] : [])]}
        />
      )}
    </>
  )
}

export function ScenarioBody({ itemKey, card }: { itemKey: string; card: ScenarioCard }) {
  const ans = useApp((s) => s.answered[itemKey])
  const answer = useApp((s) => s.answerQuestion)
  const order = shuffledOrder(itemKey, card.options.length)
  const chosenOpt = ans ? card.options[ans.chosen] : null
  const best = card.options.find((o) => o.best)
  return (
    <>
      <h2 className="mb-3 mt-0 font-serif text-[28px] font-semibold leading-snug tracking-tight">{card.title}</h2>
      <p className="mb-5 font-serif text-lg leading-relaxed text-foreground/85">{card.situation}</p>
      <div>
        {order.map((orig, pos) => {
          const o = card.options[orig]
          const state = ans ? (o.best ? 'ok' : ans.chosen === orig ? 'bad' : 'dim') : undefined
          return <OptionRow key={orig} n={pos + 1} text={o.text} state={state} testId="option" index={orig} disabled={!!ans} onClick={() => !ans && answer(itemKey, orig)} />
        })}
      </div>
      {ans && (
        <Explain
          label="Căn cứ trong sách"
          source={card.source}
          rows={[
            ...(chosenOpt && !chosenOpt.best ? [{ icon: 'bad' as const, text: chosenOpt.feedback }] : []),
            { icon: 'book', text: <>{best && <strong>{best.text}. </strong>}{best?.feedback} <span className="text-muted-foreground">Sách nói: {card.bookSays}</span></> }
          ]}
        />
      )}
    </>
  )
}

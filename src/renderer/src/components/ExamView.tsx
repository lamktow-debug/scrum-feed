import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, Flag, RefreshCw, SquareCheckBig, TrendingUp, X, Zap } from 'lucide-react'
import { useApp } from '../store'
import { CARDS, CONCEPT_BY_ID } from '../content'
import { EXAM_SIZES } from '@shared/exam'
import type { QuestionCard } from '@shared/types'
import { shuffledOrder } from './util'
import { OptionRow, Explain } from './QuestionCards'
import { PageBody, PageHeader } from './Page'
import { Button } from '@/components/ui/button'

const MAX_REVIEW = 60
const isRight = (q: QuestionCard, c: number) => c >= 0 && (q.type === 'quiz' ? !!q.options[c]?.correct : !!q.options[c]?.best)
const qText = (q: QuestionCard) => (q.type === 'quiz' ? q.question : q.title)
const rightText = (q: QuestionCard) => (q.type === 'quiz' ? q.options.find((o) => o.correct)?.text : q.options.find((o) => o.best)?.text) ?? ''
const why = (q: QuestionCard) => (q.type === 'quiz' ? q.explanation : `${q.options.find((o) => o.best)?.feedback ?? ''} ${q.bookSays}`)

function ExplainToggle() {
  const mode = useApp((s) => s.progress.settings.examExplain)
  const update = useApp((s) => s.updateSettings)
  return (
    <div className="flex rounded-lg bg-muted p-0.5 text-[13px] font-medium" role="group" aria-label="Chế độ giải thích">
      {([['instant', Zap, 'Ngay'], ['end', Flag, 'Cuối bài']] as const).map(([m, I, l]) => (
        <button key={m} type="button" aria-pressed={mode === m} onClick={() => update({ examExplain: m })} className={`flex items-center gap-1.5 rounded-md px-3 py-1 ${mode === m ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>
          <I className="size-3.5" /> {l}
        </button>
      ))}
    </div>
  )
}

export function ExamView() {
  const exam = useApp((s) => s.exam)
  const exams = useApp((s) => s.progress.exams)
  const mode = useApp((s) => s.progress.settings.examExplain)
  const { startExam, answerExam, nextExam, closeExam } = useApp.getState()
  const [onlyWrong, setOnlyWrong] = useState(false)

  if (!exam) {
    return (
      <>
        <PageHeader title="Kiểm tra" icon={<SquareCheckBig className="size-4" />}>
          <span className="text-[13px] opacity-80">Giải thích:</span>
          <ExplainToggle />
        </PageHeader>
        <PageBody narrow>
          <p className="text-muted-foreground">Bài gồm câu hỏi và tình huống. Chọn xem giải thích ngay sau mỗi câu hoặc gộp ở cuối bài.</p>
          <div className="my-4 flex gap-2.5">
            {EXAM_SIZES.map((n) => (
              <Button key={n} type="button" className="rounded-full" onClick={() => startExam(n)}>
                Làm bài {n} câu
              </Button>
            ))}
          </div>
          <h3 className="mb-2 mt-8 text-sm font-semibold">Lịch sử điểm</h3>
          {exams.length === 0 ? (
            <p className="text-muted-foreground">Chưa có bài kiểm tra nào.</p>
          ) : (
            <ul className="m-0 list-none p-0">
              {[...exams].reverse().map((r) => (
                <li key={r.t} className="flex justify-between border-b py-2.5 text-sm">
                  <span>{new Date(r.t).toLocaleString('vi-VN')}</span>
                  <b>{r.correct}/{r.total} ({Math.round((r.correct / r.total) * 100)}%)</b>
                </li>
              ))}
            </ul>
          )}
        </PageBody>
      </>
    )
  }

  if (exam.result) {
    const r = exam.result
    const prev = exams.length > 1 ? exams[exams.length - 2] : null
    const diff = prev ? Math.round((r.correct / r.total) * 100) - Math.round((prev.correct / prev.total) * 100) : null
    const rows = exam.questions.map((q, i) => ({ q, c: exam.chosen[i], ok: isRight(q, exam.chosen[i]) }))
    const shown = onlyWrong ? rows.filter((x) => !x.ok) : rows
    const reviewWeak = () => {
      const wrong = rows.filter((x) => !x.ok).map((x) => x.q.id)
      const weakIds = CARDS.filter((c) => r.weak.includes(c.conceptId)).map((c) => c.id)
      const ids = [...new Set([...wrong, ...weakIds])].slice(0, MAX_REVIEW)
      closeExam()
      if (ids.length) {
        useApp.getState().startFeed({ kind: 'cards', ids })
        useApp.setState({ route: 'feed' })
      }
    }
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <PageHeader title="Kết quả" icon={<Flag className="size-4" />}>
          <Button type="button" size="icon" variant="outline" aria-label="Đóng" onClick={closeExam}>
            <X />
          </Button>
        </PageHeader>
        <div className="flex min-h-0 flex-1">
          <div className="min-w-0 flex-1 overflow-y-auto px-7 py-5">
            <div className="mb-3 flex items-center gap-3">
              <h2 className="m-0 font-serif text-4xl font-semibold" data-testid="score">{r.correct} / {r.total}</h2>
              {diff !== null && (
                <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold" style={{ color: 'var(--c2)', background: 'color-mix(in srgb, var(--c2) 14%, var(--card))' }}>
                  <TrendingUp className="size-3.5" /> {diff >= 0 ? '+' : ''}{diff}
                </span>
              )}
              <div className="flex-1" />
              <div className="flex rounded-lg bg-muted p-0.5 text-[13px] font-medium">
                <button type="button" aria-pressed={!onlyWrong} onClick={() => setOnlyWrong(false)} className={`rounded-md px-3 py-1 ${!onlyWrong ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>Tất cả {rows.length}</button>
                <button type="button" aria-pressed={onlyWrong} onClick={() => setOnlyWrong(true)} className={`flex items-center gap-1 rounded-md px-3 py-1 ${onlyWrong ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}><CircleX className="size-3.5" /> {rows.filter((x) => !x.ok).length}</button>
              </div>
            </div>
            {shown.map(({ q, c, ok }, i) => (
              <div key={q.id} className="mb-2.5 rounded-xl border bg-card px-4 py-3">
                <div className="flex items-start gap-2.5">
                  {ok ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-ok-text" /> : <CircleX className="mt-0.5 size-5 shrink-0 text-bad-text" />}
                  <span className="flex-1 font-serif text-base font-semibold leading-snug">{qText(q)}</span>
                  <span className="text-xs text-muted-foreground">{rows.findIndex((x) => x.q.id === q.id) + 1 || i + 1}</span>
                </div>
                <div className="ml-[30px] mt-1.5 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                  {ok ? <Check className="size-3.5 text-ok-text" /> : <X className="size-3.5 text-bad-text" />}
                  <b className="font-medium text-foreground">{c >= 0 ? q.options[c].text : 'Chưa trả lời'}</b>
                  {!ok && (<><ArrowRight className="size-3.5" /><Check className="size-3.5 text-ok-text" /><b className="font-semibold text-ok-text">{rightText(q)}</b></>)}
                </div>
                <p className="ml-[30px] mt-1.5 text-sm leading-relaxed text-foreground/80">{why(q)}</p>
              </div>
            ))}
          </div>
          <aside className="flex w-[300px] shrink-0 flex-col gap-2 border-l bg-muted/50 p-5">
            <div className="mb-1 text-[13px] font-semibold">Theo khái niệm</div>
            {Object.entries(r.perConcept).map(([id, v]) => {
              const p = Math.round((v.correct / v.total) * 100)
              return (
                <div key={id} className="flex items-center gap-2.5 text-[13px]">
                  <span className="w-28 truncate text-muted-foreground">{CONCEPT_BY_ID.get(id)?.name ?? id}</span>
                  <span className="h-1.5 flex-1 rounded-full bg-border"><i className="block h-1.5 rounded-full" style={{ width: `${p}%`, background: p >= 75 ? 'var(--primary)' : 'var(--c3)' }} /></span>
                  <b className="w-9 text-right font-semibold">{p}%</b>
                </div>
              )
            })}
            <div className="flex-1" />
            <Button type="button" className="rounded-full" onClick={reviewWeak}><RefreshCw /> Ôn thẻ yếu</Button>
            <Button type="button" variant="outline" className="rounded-full" onClick={closeExam}><SquareCheckBig /> Làm lại bài mới</Button>
          </aside>
        </div>
      </div>
    )
  }

  const q = exam.questions[exam.index]
  const chosen = exam.chosen[exam.index]
  const order = shuffledOrder(`exam:${q.id}`, q.options.length)
  const last = exam.index + 1 >= exam.questions.length
  const instant = mode === 'instant'
  const pct = Math.round(((exam.index + 1) / exam.questions.length) * 100)
  return (
    <>
      <PageHeader title={`Bài kiểm tra · ${exam.questions.length} câu`} icon={<SquareCheckBig className="size-4" />}>
        <span className="text-[13px] opacity-80">Giải thích: {instant ? 'ngay' : 'cuối bài'}</span>
        <Button type="button" size="icon" variant="outline" aria-label="Thoát bài" onClick={closeExam}><X /></Button>
      </PageHeader>
      <PageBody narrow>
        <div className="mb-10 flex items-center gap-3.5">
          <div className="h-1 flex-1 rounded-full bg-border"><div className="h-1 rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} /></div>
          <span className="text-[13px] font-semibold" data-testid="exam-progress">{exam.index + 1} / {exam.questions.length}</span>
        </div>
        {q.type === 'quiz' ? (
          <h2 className="mb-5 mt-0 font-serif text-[28px] font-semibold leading-snug">{q.question}</h2>
        ) : (
          <>
            <h2 className="mb-3 mt-0 font-serif text-[28px] font-semibold leading-snug">{q.title}</h2>
            <p className="mb-5 font-serif text-lg leading-relaxed">{q.situation}</p>
          </>
        )}
        {order.map((orig, pos) => {
          const state = instant && chosen !== -1 ? (isRight(q, orig) ? 'ok' : chosen === orig ? 'bad' : 'dim') : chosen === orig ? 'picked' : undefined
          return <OptionRow key={orig} n={pos + 1} text={q.options[orig].text} state={state} testId="exam-option" index={orig} disabled={instant && chosen !== -1} onClick={() => answerExam(orig)} />
        })}
        {instant && chosen !== -1 && (
          <Explain label="Xem trong sách" source={q.source} rows={[{ icon: 'book', text: why(q) }, ...(q.type === 'quiz' && !isRight(q, chosen) && q.options[chosen]?.why ? [{ icon: 'bad' as const, text: q.options[chosen].why! }] : [])]} />
        )}
        <div className="mt-6 flex items-center gap-3">
          <div className="flex-1" />
          {!instant && <span className="text-[13px] text-muted-foreground">Đáp án hiện ở cuối bài</span>}
          <Button type="button" className="rounded-full" disabled={chosen === -1} onClick={nextExam}>
            {last ? <><Flag /> Nộp bài</> : <><ArrowRight /> Câu tiếp</>}
          </Button>
        </div>
      </PageBody>
    </>
  )
}

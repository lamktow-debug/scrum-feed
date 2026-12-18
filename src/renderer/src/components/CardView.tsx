import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, BookOpen, Bookmark, Check, RefreshCw } from 'lucide-react'
import type { Card, Grade } from '@shared/types'
import { canEasy } from '@shared/srs'
import { useApp } from '../store'
import { TYPE_LABEL, printedPage } from '../content'
import { chapterOf } from '../lib/chapter'
import { Chip } from './Chip'
import { NoteBox } from './NoteBox'
import { QuizBody, ScenarioBody } from './QuestionCards'
import { Button } from '@/components/ui/button'

const GRADE_LABEL: Record<Grade, string> = { again: 'Chưa nhớ', good: 'Đã nhớ', easy: 'Dễ' }
const Kbd = ({ children }: { children: string }) => <kbd className="rounded bg-black/10 px-1.5 text-xs font-medium dark:bg-white/15">{children}</kbd>

export function CardView({ itemKey, card }: { itemKey: string; card: Card }) {
  const saved = useApp((s) => s.progress.saved.includes(card.id))
  const toggleSave = useApp((s) => s.toggleSave)
  const graded = useApp((s) => s.graded[itemKey])
  const gradeCard = useApp((s) => s.gradeCard)
  const openSource = useApp((s) => s.openSource)
  const srs = useApp((s) => s.progress.srs[card.id])
  const [revealed, setRevealed] = useState(false)
  const isQ = card.type === 'quiz' || card.type === 'scenario'
  const ch = chapterOf(card.conceptId)
  const source = 'source' in card ? card.source : null

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
      data-testid="card"
      data-card-id={card.id}
      data-type={card.type}
      style={{ ['--s' as string]: 'calc(var(--d) * 1px)' }}
    >
      {(card.type === 'concept' || card.type === 'didyouknow') && (
        <>
          <h2 className="mb-5 mt-0 font-serif text-[34px] font-semibold leading-tight tracking-tight">{card.title}</h2>
          <p className="mb-4 font-serif leading-[1.7] text-foreground/90" style={{ fontSize: 'var(--card-fs)' }}>{card.body}</p>
          {card.hook && <p className="m-0 font-serif italic leading-relaxed text-primary" style={{ fontSize: 'var(--card-fs)' }}>{card.hook}</p>}
        </>
      )}

      {card.type === 'outside' && (
        <>
          <h2 className="mb-5 mt-0 font-serif text-[34px] font-semibold leading-tight tracking-tight">{card.title}</h2>
          <p className="mb-4 font-serif leading-[1.7]" style={{ fontSize: 'var(--card-fs)' }}>{card.body}</p>
          <div className="rounded-xl bg-muted px-5 py-4 text-[15px] leading-relaxed">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Ví dụ ERP</div>
            {card.example}
          </div>
        </>
      )}

      {card.type === 'myth' && (
        <>
          <div className="rounded-xl bg-bad px-5 py-4 font-serif text-xl leading-relaxed text-bad-text">
            <div className="mb-1 font-sans text-xs font-semibold uppercase tracking-wider">Hiểu lầm</div>
            {card.myth}
          </div>
          {revealed ? (
            <div className="mt-3 rounded-xl bg-ok px-5 py-4 font-serif text-xl leading-relaxed text-ok-text">
              <div className="mb-1 font-sans text-xs font-semibold uppercase tracking-wider">Sự thật</div>
              {card.truth}
            </div>
          ) : (
            <Button type="button" variant="outline" className="mt-4 rounded-full" onClick={() => {
                setRevealed(true)
                if (useApp.getState().progress.settings.autoOpenPdf) openSource(card.source)
              }}>
              Bấm để xem sự thật
            </Button>
          )}
        </>
      )}

      {card.type === 'quiz' && <QuizBody itemKey={itemKey} card={card} />}
      {card.type === 'scenario' && <ScenarioBody itemKey={itemKey} card={card} />}

      <div className="mt-8 flex flex-wrap items-center gap-2.5">
        {!isQ &&
          (graded ? (
            <span className="text-sm text-muted-foreground">Đã chấm: {GRADE_LABEL[graded]}</span>
          ) : (
            <>
              <Button type="button" className="rounded-full" onClick={() => gradeCard(itemKey, 'good')}>
                <Check /> Đã nhớ <Kbd>Space</Kbd>
              </Button>
              <Button type="button" variant="outline" size="icon" className="rounded-full" aria-label="Chưa nhớ, ôn lại" title="Chưa nhớ, ôn lại" onClick={() => gradeCard(itemKey, 'again')}>
                <RefreshCw />
              </Button>
              {canEasy(srs) && (
                <Button type="button" variant="outline" className="rounded-full" onClick={() => gradeCard(itemKey, 'easy')}>
                  Dễ
                </Button>
              )}
            </>
          ))}
        <Button type="button" variant={saved ? 'secondary' : 'outline'} size="icon" className="rounded-full" data-testid="save" aria-pressed={saved} aria-label={saved ? 'Bỏ lưu thẻ' : 'Lưu thẻ'} title="Lưu (S)" onClick={() => toggleSave(card.id)}>
          <Bookmark className={saved ? 'fill-current' : ''} />
        </Button>
        <NoteBox cardId={card.id} />
        <div className="flex-1" />
        <Chip color={card.type === 'outside' ? 'var(--c4)' : ch.color} title={ch.name}>
          {card.type === 'outside' ? 'Ngoài sách' : TYPE_LABEL[card.type]}
        </Chip>
        {source && (
          <>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <BookOpen className="size-3.5" /> {printedPage(source.page)}
            </span>
            {!isQ && (
              <Button type="button" variant="outline" size="icon" className="rounded-full" data-testid="open-source" data-quote={source.quote} aria-label="Xem trong sách" title="Xem trong sách (P)" onClick={() => openSource(source)}>
                <BookOpen />
              </Button>
            )}
          </>
        )}
      </div>
      {!isQ && !graded && (
        <p className="mt-10 flex items-center justify-between rounded-xl border border-dashed px-5 py-3.5 text-sm text-muted-foreground">
          Vuốt hoặc nhấn j để sang thẻ tiếp theo <ArrowRight className="size-4" />
        </p>
      )}
    </motion.article>
  )
}

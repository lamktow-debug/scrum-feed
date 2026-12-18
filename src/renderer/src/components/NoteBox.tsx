import { useEffect, useState } from 'react'
import { StickyNote } from 'lucide-react'
import { useApp } from '../store'
import { Button } from '@/components/ui/button'

/** Ghi chú cá nhân trên thẻ (lưu theo cardId, tự lưu khi gõ). */
export function NoteBox({ cardId }: { cardId: string }) {
  const note = useApp((s) => s.progress.notes?.[cardId] ?? '')
  const setNote = useApp((s) => s.setNote)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(note)
  useEffect(() => setText(note), [note, cardId])
  return (
    <>
      <Button type="button" variant={note ? 'secondary' : 'outline'} size="icon" className="rounded-full" data-testid="note-toggle" aria-pressed={open} aria-label="Ghi chú" title="Ghi chú cá nhân" onClick={() => setOpen(!open)}>
        <StickyNote className={note ? 'fill-current' : ''} />
      </Button>
      {open && (
        <div className="order-last mt-1 w-full">
          <textarea
            data-testid="note-input"
            autoFocus
            value={text}
            placeholder="Ghi chú của bạn: bên mình đang làm sai chỗ này, cần hỏi ai..."
            onChange={(e) => {
              setText(e.target.value)
              setNote(cardId, e.target.value)
            }}
            className="min-h-[84px] w-full resize-y rounded-xl border bg-background px-4 py-3 text-[15px] leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      )}
    </>
  )
}

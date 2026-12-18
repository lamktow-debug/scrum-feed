import { StickyNote } from 'lucide-react'
import { useApp } from '../store'
import { CARD_BY_ID, CONCEPT_BY_ID } from '../content'
import { PageBody, PageHeader } from './Page'
import { cardTitle } from './ui'
import { Button } from '@/components/ui/button'

const NONE: Record<string, string> = {}

/** Mọi ghi chú cá nhân gom một chỗ; bấm để mở thẻ chứa ghi chú. */
export function NotesView() {
  const notes = useApp((s) => s.progress.notes ?? NONE)
  const setNote = useApp((s) => s.setNote)
  const rows = Object.entries(notes)
    .map(([id, text]) => ({ id, text, card: CARD_BY_ID.get(id) }))
    .filter((r) => r.card)
  const open = (id: string) => {
    useApp.getState().startFeed({ kind: 'cards', ids: [id] })
    useApp.setState({ route: 'feed' })
  }
  return (
    <>
      <PageHeader title="Ghi chú của tôi" icon={<StickyNote className="size-4" />} />
      <PageBody narrow>
        {rows.length === 0 ? (
          <p className="text-muted-foreground">Chưa có ghi chú nào. Bấm biểu tượng ghi chú trên một thẻ để viết điều bạn muốn nhớ hoặc cần hỏi.</p>
        ) : (
          <ul className="m-0 list-none p-0" data-testid="notes-list">
            {rows.map((r) => (
              <li key={r.id} className="border-b py-4">
                <button type="button" className="mb-1 flex w-full items-baseline gap-3 text-left" onClick={() => open(r.id)}>
                  <span className="min-w-0 flex-1 truncate font-medium">{cardTitle(r.card!)}</span>
                  <span className="shrink-0 text-[13px] text-muted-foreground">{CONCEPT_BY_ID.get(r.card!.conceptId)?.name}</span>
                </button>
                <p className="mb-2 mt-0 whitespace-pre-wrap leading-relaxed">{r.text}</p>
                <Button type="button" size="sm" variant="ghost" onClick={() => setNote(r.id, '')}>
                  Xoá ghi chú
                </Button>
              </li>
            ))}
          </ul>
        )}
      </PageBody>
    </>
  )
}

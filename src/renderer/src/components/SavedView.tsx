import { Bookmark } from 'lucide-react'
import { useApp, savedCards } from '../store'
import { CONCEPT_BY_ID, TYPE_LABEL } from '../content'
import { chapterOf } from '../lib/chapter'
import { Chip } from './Chip'
import { cardTitle } from './ui'
import { PageBody, PageHeader } from './Page'
import { Button } from '@/components/ui/button'

export function SavedView() {
  const progress = useApp((s) => s.progress)
  const toggleSave = useApp((s) => s.toggleSave)
  const cards = savedCards(progress)
  const open = (i: number) => {
    const ids = cards.map((c) => c.id)
    useApp.getState().startFeed({ kind: 'cards', ids: [...ids.slice(i), ...ids.slice(0, i)] })
    useApp.setState({ route: 'feed' })
  }
  return (
    <>
      <PageHeader title="Đã lưu" icon={<Bookmark className="size-4" />} />
      <PageBody narrow>
        {cards.length === 0 ? (
          <p className="text-muted-foreground">Chưa lưu thẻ nào. Bấm biểu tượng đánh dấu trên thẻ để giữ lại xem sau.</p>
        ) : (
          <ul className="m-0 list-none p-0">
            {cards.map((c, i) => (
              <li key={c.id} className="flex items-center gap-3 border-b py-3">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => open(i)}>
                  <Chip color={chapterOf(c.conceptId).color}>{TYPE_LABEL[c.type]}</Chip>
                  <span className="min-w-0 flex-1 truncate font-medium">{cardTitle(c)}</span>
                  <span className="text-[13px] text-muted-foreground">{CONCEPT_BY_ID.get(c.conceptId)?.name}</span>
                </button>
                <Button type="button" size="sm" variant="outline" onClick={() => toggleSave(c.id)}>
                  Bỏ lưu
                </Button>
              </li>
            ))}
          </ul>
        )}
      </PageBody>
    </>
  )
}

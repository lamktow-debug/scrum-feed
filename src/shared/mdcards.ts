// Chuyển thẻ viết bằng Markdown đơn giản sang đối tượng thẻ (JSON). Hàm thuần, chỉ cú pháp erasable.
// Định dạng: các khối cách nhau bằng dòng "---", mỗi dòng "Khoá: giá trị". Xem docs/CARD-FORMAT.md.

type Json = Record<string, unknown>

const PREFIX: Record<string, string> = { concept: 'c', didyouknow: 'd', myth: 'm', quiz: 'q', scenario: 's', outside: 'o' }
const TYPE_ALIAS: Record<string, string> = {
  concept: 'concept', 'khái niệm': 'concept', 'khai niem': 'concept',
  didyouknow: 'didyouknow', 'bạn có biết': 'didyouknow', 'ban co biet': 'didyouknow',
  myth: 'myth', 'hiểu lầm': 'myth', 'hieu lam': 'myth',
  quiz: 'quiz', 'câu hỏi': 'quiz', 'cau hoi': 'quiz',
  scenario: 'scenario', 'tình huống': 'scenario', 'tinh huong': 'scenario',
  outside: 'outside', 'ngoài sách': 'outside', 'ngoai sach': 'outside'
}
const KEY: Record<string, string> = {
  'loại': 'type', loai: 'type', type: 'type',
  id: 'id',
  'khái niệm': 'conceptId', 'khai niem': 'conceptId', concept: 'conceptId',
  'độ khó': 'difficulty', 'do kho': 'difficulty',
  trang: 'page', page: 'page',
  'trích': 'quote', trich: 'quote', quote: 'quote',
  'tiêu đề': 'title', 'tieu de': 'title',
  'nội dung': 'body', 'noi dung': 'body',
  'gợi mở': 'hook', 'goi mo': 'hook',
  'tiếp theo': 'nextId', 'tiep theo': 'nextId',
  'hiểu lầm': 'myth', 'hieu lam': 'myth',
  'sự thật': 'truth', 'su that': 'truth',
  'câu hỏi': 'question', 'cau hoi': 'question',
  'giải thích': 'explanation', 'giai thich': 'explanation',
  'tình huống': 'situation', 'tinh huong': 'situation',
  'sách nói': 'bookSays', 'sach noi': 'bookSays',
  'ví dụ': 'example', 'vi du': 'example'
}

export interface MdResult {
  cards: Json[]
  errors: string[]
}

export function parseMdCards(md: string): MdResult {
  const errors: string[] = []
  const cards: Json[] = []
  const lines = md.replace(/\r/g, '').split('\n')
  const blocks: { start: number; lines: string[] }[] = []
  let cur: { start: number; lines: string[] } = { start: 1, lines: [] }
  lines.forEach((ln, i) => {
    if (/^-{3,}\s*$/.test(ln)) {
      blocks.push(cur)
      cur = { start: i + 2, lines: [] }
    } else cur.lines.push(ln)
  })
  blocks.push(cur)
  const counters: Record<string, number> = {}

  for (const b of blocks) {
    const fields: Record<string, string> = {}
    const opts: { good: boolean; text: string; extra: string }[] = []
    let lastKey: string | null = null
    for (const [k, raw] of b.lines.entries()) {
      const ln = raw.trimEnd()
      if (!ln.trim() || ln.trim().startsWith('<!--') || ln.trim().startsWith('#')) {
        lastKey = null
        continue
      }
      const o = /^([+-])\s+(.*)$/.exec(ln)
      if (o) {
        const [text, ...rest] = o[2].split('::')
        opts.push({ good: o[1] === '+', text: text.trim(), extra: rest.join('::').trim() })
        lastKey = null
        continue
      }
      const m = /^([^:]{1,24}):\s*(.*)$/.exec(ln)
      const key = m ? KEY[m[1].trim().toLowerCase()] : undefined
      if (m && key) {
        fields[key] = m[2].trim()
        lastKey = key
      } else if (lastKey && /^\s+/.test(raw)) {
        fields[lastKey] += ' ' + ln.trim() // dòng tiếp theo (thụt vào) nối vào giá trị trước
      } else errors.push(`dòng ${b.start + k}: không hiểu "${ln.slice(0, 40)}"`)
    }
    if (!Object.keys(fields).length && !opts.length) continue
    const where = `khối từ dòng ${b.start}`
    const type = TYPE_ALIAS[(fields.type ?? '').toLowerCase()]
    if (!type) {
      errors.push(`${where}: thiếu hoặc sai "Loại" (concept, didyouknow, myth, quiz, scenario, outside)`)
      continue
    }
    const conceptId = fields.conceptId
    if (!conceptId) errors.push(`${where}: thiếu "Khái niệm"`)
    const diff = Number(fields.difficulty || 2)
    const id = fields.id || `${PREFIX[type]}-${conceptId}-${String(900 + (counters[type + conceptId] = (counters[type + conceptId] ?? -1) + 1)).padStart(3, '0')}`
    const card: Json = { id, type, conceptId, difficulty: diff }
    const need = (k: string, label: string): string => {
      if (!fields[k]) errors.push(`${where}: thiếu "${label}"`)
      return fields[k] ?? ''
    }
    const source = () => {
      const page = Number(need('page', 'Trang'))
      return { page, quote: need('quote', 'Trích') }
    }
    if (type === 'concept' || type === 'didyouknow') {
      Object.assign(card, { title: need('title', 'Tiêu đề'), body: need('body', 'Nội dung'), source: source() })
      if (fields.hook) Object.assign(card, { hook: fields.hook, nextId: need('nextId', 'Tiếp theo') })
    } else if (type === 'myth') {
      Object.assign(card, { myth: need('myth', 'Hiểu lầm'), truth: need('truth', 'Sự thật'), source: source() })
    } else if (type === 'outside') {
      Object.assign(card, { title: need('title', 'Tiêu đề'), body: need('body', 'Nội dung'), example: need('example', 'Ví dụ') })
    } else if (type === 'quiz') {
      Object.assign(card, {
        question: need('question', 'Câu hỏi'),
        options: opts.map((o) => (o.good ? { text: o.text, correct: true } : { text: o.text, correct: false, why: o.extra })),
        explanation: need('explanation', 'Giải thích'),
        source: source()
      })
      if (opts.length !== 4 || opts.filter((o) => o.good).length !== 1) errors.push(`${where}: quiz cần đúng 4 đáp án, 1 đáp án đúng (+), còn lại (-) kèm ":: lý do sai"`)
      if (opts.some((o) => !o.good && !o.extra)) errors.push(`${where}: đáp án sai thiếu lý do (dạng "- đáp án :: lý do sai")`)
    } else {
      Object.assign(card, {
        title: need('title', 'Tiêu đề'),
        situation: need('situation', 'Tình huống'),
        options: opts.map((o) => ({ text: o.text, feedback: o.extra, best: o.good })),
        bookSays: need('bookSays', 'Sách nói'),
        source: source()
      })
      if (opts.length < 3 || opts.length > 4 || opts.filter((o) => o.good).length !== 1) errors.push(`${where}: tình huống cần 3-4 lựa chọn, đúng 1 lựa chọn tốt nhất (+)`)
      if (opts.some((o) => !o.extra)) errors.push(`${where}: mỗi lựa chọn cần phản hồi (dạng "+ lựa chọn :: phản hồi")`)
    }
    cards.push(card)
  }
  return { cards, errors }
}

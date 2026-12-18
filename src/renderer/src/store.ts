// Trạng thái ứng dụng (zustand). UI chỉ đọc state và gọi action.
import { create } from 'zustand'
import { CARDS, CARD_BY_ID, CONCEPTS, CONCEPT_BY_ID, CONCEPT_ORDER, setUserCards } from './content'
import { cardsFileSchema } from '@shared/schema'
import { allMastery, isWeak, type Mastery } from '@shared/mastery'
import { buildSession, requeueIndex, SESSION_SIZE } from '@shared/scheduler'
import { dateStr, isDue, review } from '@shared/srs'
import { buildExam, gradeExam, isQuestion } from '@shared/exam'
import { newPlan } from '@shared/plan'
import { MEETINGS, pickMeetingCards } from '@shared/meeting'
import { applyAppearance } from './lib/appearance'
import { emptyProgress, type Appearance, type LessonStatus, type Plan, type Card, type CardType, type ExamResult, type Grade, type Progress, type QuestionCard, type SessionMode, type Settings, type Source } from '@shared/types'

export type Route = 'feed' | 'review' | 'board' | 'backlog' | 'timeline' | 'pace' | 'map' | 'exam' | 'saved' | 'settings' | 'meeting' | 'assess' | 'notes'

export interface FeedItem {
  /** khoá duy nhất của vị trí trong feed (một thẻ có thể xuất hiện lại sau "Chưa nhớ") */
  key: string
  card?: Card
  summary?: boolean
}
export interface Answered {
  chosen: number
  correct: boolean
}
export interface SessionStats {
  seen: number
  right: number
  wrong: number
  weakConcepts: string[]
}
export interface ExamState {
  size: number
  questions: QuestionCard[]
  /** chỉ số đáp án đã chọn theo thứ tự trong `options` gốc, -1 chưa trả lời */
  chosen: number[]
  index: number
  result: ExamResult | null
}
export type FeedKind = { kind: 'feed' } | { kind: 'review' } | { kind: 'concept'; conceptId: string } | { kind: 'cards'; ids: string[]; title?: string } | { kind: 'filter'; conceptId: string | null; types: CardType[] }

interface State {
  ready: boolean
  progress: Progress
  route: Route
  toast: string | null
  // feed
  feedKind: FeedKind
  items: FeedItem[]
  activeIndex: number
  answered: Record<string, Answered>
  graded: Record<string, Grade>
  seenKeys: Record<string, true>
  stats: SessionStats
  sessionTarget: number
  // pdf
  pdfOpen: boolean
  pdfRequest: (Source & { seq: number }) | null
  // exam
  exam: ExamState | null
  appearanceOpen: boolean
  searchOpen: boolean
  sidebarOpenMobile: boolean

  init(): Promise<void>
  setRoute(r: Route): void
  showToast(msg: string | null): void
  startFeed(kind?: FeedKind, mode?: SessionMode): void
  loadMore(): void
  setActive(i: number): void
  /** gọi khi thẻ được hiển thị (một lần mỗi key) */
  markSeen(key: string): void
  /** thẻ không phải câu hỏi: Đã nhớ / Chưa nhớ / Dễ */
  gradeCard(key: string, grade: Grade): void
  /** quiz / scenario: chosen = chỉ số trong card.options gốc */
  answerQuestion(key: string, chosen: number): void
  toggleSave(cardId: string): void
  updateSettings(p: Partial<Settings>): void
  setAppearanceOpen(v: boolean): void
  setSearchOpen(v: boolean): void
  /** nhập thẻ riêng (đã parse); trả về thông báo lỗi hoặc null nếu thành công */
  importUserCards(raw: unknown[]): { added: number; errors: string[] }
  clearUserCards(): void
  setNote(cardId: string, text: string): void
  setAssess(itemId: string, rating: number): void
  startMeeting(id: string): void
  setAppearance(patch: Partial<Appearance>): void
  setPlan(fn: (p: Plan) => Plan): void
  moveLesson(conceptId: string, status: LessonStatus | null): void
  setPdfOpen(open: boolean): void
  openSource(src: Source): void
  startExam(size: number, only?: string[]): void
  answerExam(chosen: number): void
  nextExam(): void
  finishExam(): void
  closeExam(): void
  importProgress(p: Progress): void
}

const rngFn = Math.random
let keySeq = 0
const mkKey = (id: string) => `${id}#${++keySeq}`
let seq = 0

export const todayStr = () => dateStr(new Date())

function mastery(p: Progress): Record<string, Mastery> {
  return allMastery(CONCEPTS, CARDS, p.answers, p.srs)
}
export const dueCards = (p: Progress): Card[] => {
  const t = todayStr()
  return CARDS.filter((c) => isDue(p.srs[c.id], t))
}

let saveTimer: ReturnType<typeof setTimeout> | undefined
function persist(p: Progress): void {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => void window.api.saveProgress(p), 300)
}

const blankStats = (): SessionStats => ({ seen: 0, right: 0, wrong: 0, weakConcepts: [] })

export const useApp = create<State>((set, get) => {
  const commit = (fn: (p: Progress) => Progress) => {
    const p = fn(get().progress)
    set({ progress: p })
    persist(p)
  }
  const build = (kind: FeedKind, size: number, exclude: Set<string>): Card[] => {
    const p = get().progress
    if (kind.kind === 'cards') return kind.ids.map((id) => CARD_BY_ID.get(id)!).filter(Boolean)
    return buildSession({
      size,
      cards: CARDS,
      progress: p,
      mastery: mastery(p),
      conceptOrder: CONCEPT_ORDER,
      today: todayStr(),
      rng: rngFn,
      exclude,
      onlyConcept: kind.kind === 'concept' ? kind.conceptId : undefined,
      onlyDue: kind.kind === 'review',
      filter:
        kind.kind === 'filter'
          ? (c) => (!kind.conceptId || c.conceptId === kind.conceptId) && (kind.types.length === 0 || kind.types.includes(c.type))
          : undefined
    })
  }

  return {
    ready: false,
    progress: emptyProgress(),
    route: 'feed',
    toast: null,
    feedKind: { kind: 'feed' },
    items: [],
    activeIndex: 0,
    answered: {},
    graded: {},
    seenKeys: {},
    stats: blankStats(),
    sessionTarget: 12,
    pdfOpen: false,
    pdfRequest: null,
    exam: null,
    appearanceOpen: false,
    searchOpen: false,
    sidebarOpenMobile: false,

    async init() {
      let p = await window.api.loadProgress()
      if (!p.plan) p = { ...p, plan: newPlan(CONCEPT_ORDER, todayStr()) }
      applyAppearance(p.settings.appearance, p.settings.themeMode)
      const okCards = (p.userCards ?? []).filter((c) => cardsFileSchema.safeParse([c]).success)
      setUserCards(okCards)
      set({ progress: p, ready: true })
      get().startFeed({ kind: 'feed' })
    },
    setRoute(r) {
      set({ route: r })
      if (r === 'review') get().startFeed({ kind: 'review' })
      if (r === 'feed' && get().feedKind.kind !== 'feed') get().startFeed({ kind: 'feed' })
    },
    showToast(msg) {
      set({ toast: msg })
      if (msg) setTimeout(() => get().toast === msg && set({ toast: null }), 3500)
    },
    startFeed(kind = { kind: 'feed' }, mode) {
      const m = mode ?? get().progress.settings.sessionMode
      if (mode && mode !== get().progress.settings.sessionMode) get().updateSettings({ sessionMode: mode })
      const size = kind.kind === 'feed' ? SESSION_SIZE[m] : kind.kind === 'concept' ? 12 : kind.kind === 'filter' ? 20 : kind.kind === 'review' ? 40 : 999
      const cards = build(kind, size, new Set())
      const items: FeedItem[] = cards.map((c) => ({ key: mkKey(c.id), card: c }))
      if (items.length) items.push({ key: mkKey('summary'), summary: true })
      set({
        feedKind: kind,
        items,
        activeIndex: 0,
        answered: {},
        graded: {},
        seenKeys: {},
        stats: blankStats(),
        sessionTarget: cards.length
      })
    },
    loadMore() {
      const { feedKind, items } = get()
      if (feedKind.kind !== 'feed' && feedKind.kind !== 'filter') return
      const shown = new Set(items.filter((i) => i.card).map((i) => i.card!.id))
      let more = build(feedKind, 12, shown)
      if (!more.length) more = build(feedKind, 12, new Set())
      if (!more.length) return
      set({ items: [...items, ...more.map((c) => ({ key: mkKey(c.id), card: c }))] })
    },
    setActive(i) {
      set({ activeIndex: i })
      const { items, feedKind } = get()
      if ((feedKind.kind === 'feed' || feedKind.kind === 'filter') && i >= items.length - 3) get().loadMore()
    },
    markSeen(key) {
      const { seenKeys, items } = get()
      const it = items.find((x) => x.key === key)
      if (seenKeys[key] || !it?.card) return
      const t = todayStr()
      set({ seenKeys: { ...seenKeys, [key]: true }, stats: { ...get().stats, seen: get().stats.seen + 1 } })
      commit((p) => ({
        ...p,
        daily: { ...p.daily, [t]: (p.daily[t] ?? 0) + 1 },
        seenSinceExam: p.seenSinceExam + 1,
        viewed: { ...p.viewed, [it.card!.id]: (p.viewed[it.card!.id] ?? 0) + 1 }
      }))
    },
    gradeCard(key, grade) {
      const s = get()
      const it = s.items.find((x) => x.key === key)
      if (!it?.card || s.graded[key]) return
      const card = it.card
      const t = todayStr()
      commit((p) => ({
        ...p,
        srs: { ...p.srs, [card.id]: review(p.srs[card.id], grade, t, p.settings.srsAlgorithm) },
        answers: [...p.answers, { t: Date.now(), cardId: card.id, conceptId: card.conceptId, grade }]
      }))
      const stats = { ...s.stats }
      let items = s.items
      if (grade === 'again') {
        // đưa lại trong cùng phiên sau ~3–5 thẻ
        const at = Math.min(requeueIndex(s.items.indexOf(it), s.items.length, rngFn), s.items.filter((x) => !x.summary).length + (s.items.some((x) => x.summary) ? 0 : 0))
        const insertAt = Math.min(at, s.items.length)
        items = [...s.items.slice(0, insertAt), { key: mkKey(card.id), card }, ...s.items.slice(insertAt)]
        if (!stats.weakConcepts.includes(card.conceptId)) stats.weakConcepts = [...stats.weakConcepts, card.conceptId]
      }
      set({ graded: { ...s.graded, [key]: grade }, stats, items })
    },
    answerQuestion(key, chosen) {
      const s = get()
      const it = s.items.find((x) => x.key === key)
      if (!it?.card || s.answered[key] || !isQuestion(it.card)) return
      const card = it.card
      const correct = card.type === 'quiz' ? !!card.options[chosen]?.correct : !!card.options[chosen]?.best
      const grade: Grade = correct ? 'good' : 'again'
      const t = todayStr()
      commit((p) => ({
        ...p,
        srs: { ...p.srs, [card.id]: review(p.srs[card.id], grade, t, p.settings.srsAlgorithm) },
        answers: [...p.answers, { t: Date.now(), cardId: card.id, conceptId: card.conceptId, grade }]
      }))
      const stats = { ...s.stats, right: s.stats.right + (correct ? 1 : 0), wrong: s.stats.wrong + (correct ? 0 : 1) }
      let items = s.items
      if (!correct) {
        if (!stats.weakConcepts.includes(card.conceptId)) stats.weakConcepts = [...stats.weakConcepts, card.conceptId]
        const at = Math.min(requeueIndex(s.items.indexOf(it), s.items.length, rngFn), s.items.length)
        items = [...s.items.slice(0, at), { key: mkKey(card.id), card }, ...s.items.slice(at)]
      }
      set({ answered: { ...s.answered, [key]: { chosen, correct } }, stats, items })
      if (get().progress.settings.autoOpenPdf) get().openSource(card.source)
    },
    toggleSave(id) {
      commit((p) => ({ ...p, saved: p.saved.includes(id) ? p.saved.filter((x) => x !== id) : [...p.saved, id] }))
    },
    updateSettings(patch) {
      commit((p) => ({ ...p, settings: { ...p.settings, ...patch } }))
      if (patch.launchAtLogin !== undefined) void window.api.setLaunchAtLogin(patch.launchAtLogin)
      const st = get().progress.settings
      if (patch.appearance || patch.themeMode) applyAppearance(st.appearance, st.themeMode)
    },
    setSearchOpen(v) {
      set({ searchOpen: v })
    },
    importUserCards(raw) {
      const errors: string[] = []
      const have = new Map((get().progress.userCards ?? []).map((c) => [c.id, c]))
      const fresh: Card[] = []
      raw.forEach((item, i) => {
        const r = cardsFileSchema.safeParse([item])
        const id = (item as { id?: string })?.id ?? `#${i + 1}`
        if (!r.success) return void errors.push(`${id}: ${r.error.issues[0].path.slice(1).join('.')} ${r.error.issues[0].message}`)
        const c = r.data[0] as Card
        if (!CONCEPT_BY_ID.has(c.conceptId)) return void errors.push(`${id}: khái niệm "${c.conceptId}" không có trong concepts.json`)
        if (CARD_BY_ID.has(c.id) && !have.has(c.id)) return void errors.push(`${id}: trùng id với thẻ có sẵn`)
        fresh.push(c)
      })
      if (errors.length) return { added: 0, errors }
      for (const c of fresh) have.set(c.id, c)
      const all = [...have.values()]
      setUserCards(all)
      commit((p) => ({ ...p, userCards: all }))
      return { added: fresh.length, errors }
    },
    clearUserCards() {
      setUserCards([])
      commit((p) => ({ ...p, userCards: [] }))
      get().startFeed({ kind: 'feed' })
    },
    setNote(cardId, text) {
      commit((p) => {
        const notes = { ...(p.notes ?? {}) }
        if (text.trim()) notes[cardId] = text
        else delete notes[cardId]
        return { ...p, notes }
      })
    },
    setAssess(itemId, rating) {
      commit((p) => ({ ...p, assess: { ratings: { ...(p.assess?.ratings ?? {}), [itemId]: rating }, updatedAt: Date.now() } }))
    },
    startMeeting(id) {
      const m = MEETINGS.find((x) => x.id === id)
      if (!m) return
      const cards = pickMeetingCards(CARDS, m, get().progress.srs)
      get().startFeed({ kind: 'cards', ids: cards.map((c) => c.id), title: m.name })
      set({ route: 'feed' })
    },
    setAppearanceOpen(v) {
      set({ appearanceOpen: v })
    },
    setAppearance(patch) {
      get().updateSettings({ appearance: { ...get().progress.settings.appearance, ...patch } })
    },
    setPlan(fn) {
      commit((p) => ({ ...p, plan: fn(p.plan ?? newPlan(CONCEPT_ORDER, todayStr())) }))
    },
    moveLesson(id, status) {
      commit((p) => {
        const plan = p.plan ?? newPlan(CONCEPT_ORDER, todayStr())
        const st = { ...plan.status }
        if (status) st[id] = status
        else delete st[id]
        return { ...p, plan: { ...plan, status: st } }
      })
    },
    setPdfOpen(open) {
      set({ pdfOpen: open })
    },
    openSource(src) {
      set({ pdfOpen: true, pdfRequest: { ...src, seq: ++seq } })
    },
    startExam(size, only) {
      const p = get().progress
      const pool = only ? CARDS.filter((c) => only.includes(c.conceptId)) : CARDS
      const questions = buildExam(size, pool, mastery(p), rngFn)
      set({ route: 'exam', exam: { size, questions, chosen: questions.map(() => -1), index: 0, result: null } })
    },
    answerExam(chosen) {
      const e = get().exam
      if (!e || e.result) return
      if (e.chosen[e.index] !== -1 && get().progress.settings.examExplain === 'instant') return
      const c = e.chosen.slice()
      c[e.index] = chosen
      set({ exam: { ...e, chosen: c } })
    },
    nextExam() {
      const e = get().exam
      if (!e) return
      if (e.index + 1 >= e.questions.length) get().finishExam()
      else set({ exam: { ...e, index: e.index + 1 } })
    },
    finishExam() {
      const e = get().exam
      if (!e) return
      const t = todayStr()
      const rows = e.questions.map((q, i) => ({
        card: q,
        correct: e.chosen[i] >= 0 && (q.type === 'quiz' ? !!q.options[e.chosen[i]]?.correct : !!q.options[e.chosen[i]]?.best)
      }))
      const result = gradeExam(rows)
      commit((p) => {
        let srs = p.srs
        const answers = [...p.answers]
        for (const r of rows) {
          const grade: Grade = r.correct ? 'good' : 'again'
          srs = { ...srs, [r.card.id]: review(srs[r.card.id], grade, t, p.settings.srsAlgorithm) }
          answers.push({ t: Date.now(), cardId: r.card.id, conceptId: r.card.conceptId, grade })
        }
        return { ...p, srs, answers, exams: [...p.exams, result], lastExamAt: Date.now(), seenSinceExam: 0 }
      })
      set({ exam: { ...e, result } })
    },
    closeExam() {
      set({ exam: null })
    },
    importProgress(p0) {
      const p = p0.plan ? p0 : { ...p0, plan: newPlan(CONCEPT_ORDER, todayStr()) }
      applyAppearance(p.settings.appearance, p.settings.themeMode)
      set({ progress: p })
      get().startFeed({ kind: 'feed' })
    }
  }
})

export const weakConceptIds = (p: Progress): string[] => {
  const m = mastery(p)
  return CONCEPTS.filter((c) => isWeak(m[c.id])).map((c) => c.id)
}
export const masteryOf = mastery
export const savedCards = (p: Progress): Card[] => p.saved.map((id) => CARD_BY_ID.get(id)).filter(Boolean) as Card[]
export const todayCount = (p: Progress): number => p.daily[todayStr()] ?? 0

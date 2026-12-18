// Kiểu dùng chung main / preload / renderer / scripts. Chỉ cú pháp erasable.

export type CardType = 'concept' | 'didyouknow' | 'myth' | 'quiz' | 'scenario' | 'outside'
export type Difficulty = 1 | 2 | 3
export type Grade = 'again' | 'good' | 'easy'

/** page = số trang PDF 1-based (đúng pdf.js). UI hiển thị "Trang {page - 1}". */
export interface Source {
  page: number
  quote: string
}

export interface Group {
  id: string
  name: string
}

export interface Concept {
  id: string
  name: string
  group: string
  /** gợi ý trang PDF liên quan (chỉ để người soạn tham khảo) */
  pages: number[]
  summary: string
  outside?: boolean
}

export interface ConceptsFile {
  groups: Group[]
  concepts: Concept[]
}

interface CardBase {
  id: string
  conceptId: string
  difficulty: Difficulty
}

export interface ConceptCard extends CardBase {
  type: 'concept'
  title: string
  /** ≤ 60 từ */
  body: string
  source: Source
  /** câu bỏ lửng cuối thẻ */
  hook?: string
  /** id thẻ giải đáp, xếp ngay sau */
  nextId?: string
}

export interface DidYouKnowCard extends CardBase {
  type: 'didyouknow'
  title: string
  body: string
  source: Source
  hook?: string
  nextId?: string
}

export interface MythCard extends CardBase {
  type: 'myth'
  myth: string
  truth: string
  source: Source
}

export interface QuizOption {
  text: string
  correct: boolean
  /** bắt buộc với đáp án sai: vì sao sai */
  why?: string
}

export interface QuizCard extends CardBase {
  type: 'quiz'
  question: string
  options: QuizOption[]
  explanation: string
  source: Source
}

export interface ScenarioOption {
  text: string
  feedback: string
  best: boolean
}

export interface ScenarioCard extends CardBase {
  type: 'scenario'
  title: string
  situation: string
  options: ScenarioOption[]
  /** "sách nói gì" */
  bookSays: string
  source: Source
}

export interface OutsideCard extends CardBase {
  type: 'outside'
  title: string
  body: string
  /** ví dụ gắn ERP */
  example: string
}

export type Card =
  | ConceptCard
  | DidYouKnowCard
  | MythCard
  | QuizCard
  | ScenarioCard
  | OutsideCard

/** Thẻ là câu hỏi (trả lời đúng/sai tự động chấm). */
export type QuestionCard = QuizCard | ScenarioCard

export interface SrsState {
  ease: number
  /** ngày */
  interval: number
  reps: number
  /** YYYY-MM-DD theo giờ địa phương */
  due: string
  lapses: number
  lastGrade: Grade | null
  /** số lần Good/Easy liên tiếp gần nhất (để hiện nút Dễ) */
  goodStreak: number
  /** FSRS: độ ổn định (ngày) và độ khó 1..10; ngày ôn gần nhất (YYYY-MM-DD) */
  stability?: number
  difficulty?: number
  lastReview?: string
}

export interface AnswerLog {
  /** epoch ms */
  t: number
  cardId: string
  conceptId: string
  grade: Grade
}

export interface ExamResult {
  t: number
  total: number
  correct: number
  perConcept: Record<string, { correct: number; total: number }>
  weak: string[]
}

export type SrsAlgorithm = 'sm2' | 'fsrs'
export type SessionMode = 'quick' | 'standard'
export type ThemeMode = 'light' | 'dark' | 'system'
export type ExamExplain = 'instant' | 'end'

/** Giao diện: bộ màu nhấn + từng phần. */
export interface Appearance {
  /** id trong ACCENTS (renderer/lib/appearance.ts) */
  accent: string
  topbar: 'white' | 'accent'
  sidebar: 'white' | 'gray' | 'dark' | 'accent'
  content: 'white' | 'gray' | 'cream'
  lines: boolean
  density: 'compact' | 'normal' | 'roomy'
  fontSize: 'sm' | 'md' | 'lg'
  radius: 'square' | 'md' | 'round'
  motion: 'on' | 'reduced' | 'off'
  sidebarCollapsed: boolean
  iconOnlyMenu: boolean
  /** id bộ có sẵn đang áp dụng, null nếu đã tùy chỉnh */
  preset: string | null
}
export const DEFAULT_APPEARANCE: Appearance = {
  accent: 'graphite',
  topbar: 'white',
  sidebar: 'white',
  content: 'white',
  lines: true,
  density: 'normal',
  fontSize: 'md',
  radius: 'md',
  motion: 'on',
  sidebarCollapsed: false,
  iconOnlyMenu: false,
  preset: 'minimal'
}

export type LessonStatus = 'todo' | 'doing' | 'review' | 'done'
/** Sprint học: mỗi bài học = một khái niệm (conceptId). */
export interface Sprint {
  id: string
  /** YYYY-MM-DD */
  start: string
  end: string
  goal: string
  items: string[]
}
export interface Plan {
  sprints: Sprint[]
  /** thứ tự các khái niệm chưa vào Sprint nào */
  backlog: string[]
  /** ghi đè trạng thái do kéo thả tay */
  status: Record<string, LessonStatus>
}

export interface Settings {
  autoOpenPdf: boolean
  notifyEnabled: boolean
  /** "HH:MM" */
  notifyTimes: string[]
  /** nhắc khi số thẻ đến hạn >= ngưỡng */
  notifyDueThreshold: number
  launchAtLogin: boolean
  pdfPanelWidth: number
  pdfZoom: number
  sessionMode: SessionMode
  themeMode: ThemeMode
  examExplain: ExamExplain
  appearance: Appearance
  /** sao lưu tự động hằng ngày vào thư mục backupDir */
  backupEnabled: boolean
  backupDir: string | null
  srsAlgorithm: SrsAlgorithm
}

export interface Progress {
  schemaVersion: 1
  createdAt: number
  srs: Record<string, SrsState>
  saved: string[]
  answers: AnswerLog[]
  /** cardId -> số lần đã xem (kể cả chưa chấm) */
  viewed: Record<string, number>
  exams: ExamResult[]
  settings: Settings
  /** YYYY-MM-DD -> số thẻ đã xem */
  daily: Record<string, number>
  /** thẻ đã xem từ lần kiểm tra gần nhất */
  seenSinceExam: number
  lastExamAt: number | null
  plan?: Plan
  /** thẻ do người dùng nhập từ file (JSON/Markdown), gộp vào kho lúc chạy */
  userCards?: Card[]
  /** cardId -> ghi chú cá nhân */
  notes?: Record<string, string>
  /** tự đánh giá team: id mục -> 0 chưa đúng, 1 một phần, 2 đúng */
  assess?: { ratings: Record<string, number>; updatedAt: number }
}

export const DEFAULT_SETTINGS: Settings = {
  autoOpenPdf: false,
  notifyEnabled: true,
  notifyTimes: ['12:15', '20:30'],
  notifyDueThreshold: 10,
  launchAtLogin: false,
  pdfPanelWidth: 520,
  pdfZoom: 1,
  sessionMode: 'quick',
  themeMode: 'system',
  examExplain: 'end',
  appearance: DEFAULT_APPEARANCE,
  backupEnabled: false,
  backupDir: null,
  srsAlgorithm: 'fsrs'
}

export function emptyProgress(now: number = Date.now()): Progress {
  return {
    schemaVersion: 1,
    createdAt: now,
    srs: {},
    saved: [],
    answers: [],
    viewed: {},
    exams: [],
    settings: { ...DEFAULT_SETTINGS },
    daily: {},
    seenSinceExam: 0,
    lastExamAt: null
  }
}

/** API preload (window.api) */
export interface Api {
  loadProgress(): Promise<Progress>
  saveProgress(p: Progress): Promise<void>
  exportProgress(): Promise<{ ok: boolean; path?: string }>
  importProgress(): Promise<{ ok: boolean; progress?: Progress; error?: string }>
  setLaunchAtLogin(v: boolean): Promise<void>
  /** mở hộp thoại chọn file thẻ (.json/.md) và đọc nội dung */
  openCardsFile(): Promise<{ ok: boolean; name?: string; text?: string }>
  /** chọn thư mục sao lưu; null nếu huỷ */
  chooseBackupDir(): Promise<string | null>
  /** sao lưu ngay vào backupDir (đã lưu trong progress) */
  backupNow(): Promise<{ ok: boolean; path?: string; error?: string }>
  /** renderer báo số thẻ đến hạn + cài đặt để main lên lịch nhắc */
  syncReminders(info: { due: number; settings: Settings }): void
  onNavigate(cb: (route: string) => void): () => void
}

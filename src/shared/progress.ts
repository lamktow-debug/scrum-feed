// Kiểm tra/di trú dữ liệu tiến độ (dùng ở main khi đọc file và khi nhập).
import { DEFAULT_APPEARANCE, DEFAULT_SETTINGS, emptyProgress, type Progress } from './types.ts'

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Trả về Progress hợp lệ (điền mặc định) hoặc null nếu không phải file tiến độ của app. */
export function parseProgress(raw: unknown, now: number = Date.now()): Progress | null {
  if (!isObj(raw) || raw.schemaVersion !== 1) return null
  const base = emptyProgress(now)
  const out: Progress = {
    ...base,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : base.createdAt,
    srs: isObj(raw.srs) ? (raw.srs as Progress['srs']) : {},
    saved: Array.isArray(raw.saved) ? raw.saved.filter((x): x is string => typeof x === 'string') : [],
    answers: Array.isArray(raw.answers) ? (raw.answers as Progress['answers']) : [],
    viewed: isObj(raw.viewed) ? (raw.viewed as Progress['viewed']) : {},
    exams: Array.isArray(raw.exams) ? (raw.exams as Progress['exams']) : [],
    settings: { ...DEFAULT_SETTINGS, ...(isObj(raw.settings) ? (raw.settings as object) : {}) },
    daily: isObj(raw.daily) ? (raw.daily as Progress['daily']) : {},
    seenSinceExam: typeof raw.seenSinceExam === 'number' ? raw.seenSinceExam : 0,
    lastExamAt: typeof raw.lastExamAt === 'number' ? raw.lastExamAt : null,
    plan: isObj(raw.plan) ? (raw.plan as unknown as Progress['plan']) : undefined,
    userCards: Array.isArray(raw.userCards) ? (raw.userCards as Progress['userCards']) : undefined,
    notes: isObj(raw.notes) ? (raw.notes as Record<string, string>) : undefined,
    assess: isObj(raw.assess) && isObj(raw.assess.ratings) ? (raw.assess as unknown as Progress['assess']) : undefined
  }
  out.settings.appearance = { ...DEFAULT_APPEARANCE, ...(isObj(out.settings.appearance) ? out.settings.appearance : {}) }
  return out
}

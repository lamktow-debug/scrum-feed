// Giao diện: 12 màu nhấn, 6 bộ có sẵn, và đổi từng phần. Tính ra biến CSS gán lên <html>.
import type { Appearance, ThemeMode } from '@shared/types'
import { DEFAULT_APPEARANCE } from '@shared/types'

export interface AccentDef {
  id: string
  name: string
  light: string
  dark: string
}
export const ACCENTS: AccentDef[] = [
  { id: 'graphite', name: 'Than chì', light: '#18181B', dark: '#F2F2F3' },
  { id: 'teal', name: 'Xanh ngọc', light: '#0F766E', dark: '#2DD4BF' },
  { id: 'cobalt', name: 'Cô-ban', light: '#2563EB', dark: '#7AA7FF' },
  { id: 'indigo', name: 'Chàm', light: '#4F46E5', dark: '#A5A1FF' },
  { id: 'violet', name: 'Tím', light: '#7C3AED', dark: '#B794FF' },
  { id: 'rose', name: 'Hồng đậm', light: '#BE185D', dark: '#F472B6' },
  { id: 'red', name: 'Đỏ', light: '#DC2626', dark: '#F87171' },
  { id: 'rust', name: 'Cam gạch', light: '#C2410C', dark: '#FB923C' },
  { id: 'amber', name: 'Hổ phách', light: '#B45309', dark: '#FBBF24' },
  { id: 'green', name: 'Xanh lá', light: '#15803D', dark: '#4ADE80' },
  { id: 'cyan', name: 'Xanh lơ', light: '#0E7490', dark: '#22D3EE' },
  { id: 'brown', name: 'Nâu', light: '#78350F', dark: '#D6A27E' }
]
export const accentOf = (id: string): AccentDef => ACCENTS.find((a) => a.id === id) ?? ACCENTS[0]

export interface PresetDef {
  id: string
  name: string
  desc: string
  patch: Partial<Appearance>
}
export const PRESETS: PresetDef[] = [
  { id: 'minimal', name: 'Trắng tối giản', desc: 'Mặc định', patch: { accent: 'graphite', topbar: 'white', sidebar: 'white', content: 'white', lines: true } },
  { id: 'dark-menu', name: 'Sidebar tối', desc: 'Nền trắng, menu đen', patch: { accent: 'cobalt', topbar: 'white', sidebar: 'dark', content: 'white', lines: true } },
  { id: 'teal', name: 'Xanh ngọc', desc: 'Thanh trên màu nhấn', patch: { accent: 'teal', topbar: 'accent', sidebar: 'gray', content: 'white', lines: true } },
  { id: 'paper', name: 'Giấy ấm', desc: 'Nền kem dịu mắt', patch: { accent: 'rust', topbar: 'white', sidebar: 'gray', content: 'cream', lines: true } },
  { id: 'indigo', name: 'Chàm đậm', desc: 'Menu và thanh trên đồng màu', patch: { accent: 'indigo', topbar: 'accent', sidebar: 'accent', content: 'white', lines: true } },
  { id: 'flat', name: 'Xám phẳng', desc: 'Không đường kẻ', patch: { accent: 'cyan', topbar: 'white', sidebar: 'gray', content: 'gray', lines: false } }
]

const NEUTRAL = {
  light: { bg: '#FFFFFF', fg: '#18181B', card: '#FFFFFF', mu: '#62626B', ln: '#E7E7EA', chip: '#F0F0F2', gray: '#F7F7F8', dark: '#18181B', onDark: '#D4D4D8' },
  dark: { bg: '#0B0B0C', fg: '#F2F2F3', card: '#161618', mu: '#A1A1AA', ln: '#27272A', chip: '#1C1C1F', gray: '#131315', dark: '#000000', onDark: '#D4D4D8' }
}
const CONTENT_BG = {
  light: { white: '#FFFFFF', gray: '#F4F4F5', cream: '#FBF8F1' },
  dark: { white: '#0B0B0C', gray: '#131315', cream: '#14130F' }
}
const RADIUS = { square: '0.25rem', md: '0.75rem', round: '1.25rem' }
const FONT = { sm: '18px', md: '21px', lg: '24px' }
const DENSITY = { compact: '0.7', normal: '1', roomy: '1.3' }

export function computeVars(a: Appearance, dark: boolean): Record<string, string> {
  const n = dark ? NEUTRAL.dark : NEUTRAL.light
  const acc = dark ? accentOf(a.accent).dark : accentOf(a.accent).light
  const onAcc = dark ? '#0B0B0C' : '#FFFFFF'
  const bg = (dark ? CONTENT_BG.dark : CONTENT_BG.light)[a.content]
  const line = a.lines ? n.ln : 'transparent'
  const tint = `color-mix(in srgb, ${acc} 13%, ${n.card})`
  let sbBg = n.card
  let sbFg = n.mu
  let sbAct = tint
  let sbActFg = acc
  if (a.sidebar === 'gray') sbBg = n.gray
  if (a.sidebar === 'dark') {
    sbBg = n.dark
    sbFg = n.onDark
    sbAct = 'rgba(255,255,255,0.14)'
    sbActFg = '#FFFFFF'
  }
  if (a.sidebar === 'accent') {
    sbBg = acc
    sbFg = dark ? 'rgba(11,11,12,0.75)' : 'rgba(255,255,255,0.8)'
    sbAct = dark ? 'rgba(11,11,12,0.16)' : 'rgba(255,255,255,0.18)'
    sbActFg = onAcc
  }
  return {
    '--background': bg,
    '--foreground': n.fg,
    '--card': n.card,
    '--card-foreground': n.fg,
    '--popover': n.card,
    '--popover-foreground': n.fg,
    '--primary': acc,
    '--primary-foreground': onAcc,
    '--secondary': n.chip,
    '--secondary-foreground': n.fg,
    '--muted': n.chip,
    '--muted-foreground': n.mu,
    '--accent': n.chip,
    '--accent-foreground': n.fg,
    '--border': line,
    '--input': n.ln,
    '--ring': acc,
    '--brand': acc,
    '--brand-tint': tint,
    '--sidebar': sbBg,
    '--sidebar-foreground': sbFg,
    '--sidebar-accent': sbAct,
    '--sidebar-accent-foreground': sbActFg,
    '--topbar': a.topbar === 'accent' ? acc : bg,
    '--topbar-foreground': a.topbar === 'accent' ? onAcc : n.fg,
    '--radius': RADIUS[a.radius],
    '--card-fs': FONT[a.fontSize],
    '--d': DENSITY[a.density],
    '--sep': line
  }
}

let mq: MediaQueryList | null = null
let off: (() => void) | null = null

/** Áp giao diện lên toàn app; theo dõi chế độ hệ thống khi mode = system. */
export function applyAppearance(a: Appearance, mode: ThemeMode): void {
  off?.()
  const root = document.documentElement
  const run = () => {
    mq = mq ?? window.matchMedia('(prefers-color-scheme: dark)')
    const dark = mode === 'dark' || (mode === 'system' && mq.matches)
    root.classList.toggle('dark', dark)
    root.style.colorScheme = dark ? 'dark' : 'light'
    for (const [k, v] of Object.entries(computeVars({ ...DEFAULT_APPEARANCE, ...a }, dark))) root.style.setProperty(k, v)
    root.dataset.motion = a.motion
  }
  run()
  if (mode === 'system') {
    mq!.addEventListener('change', run)
    off = () => mq!.removeEventListener('change', run)
  } else off = null
}

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Bookmark, BookOpen, Check, CircleCheck, Kanban, ListChecks, RefreshCw, Rows2, SquareCheckBig, LayoutGrid, X } from 'lucide-react'
import { DEFAULT_APPEARANCE, type Appearance, type ThemeMode } from '@shared/types'
import { useApp } from '../store'
import { ACCENTS, PRESETS, accentOf, computeVars } from '../lib/appearance'
import { Logo } from './Logo'
import { Button } from '@/components/ui/button'

type Tab = 'color' | 'display'

/** Bản thu nhỏ của app, vẽ bằng đúng các lớp màu thật nên xem trước chính xác. */
export function MiniApp({ a, dark, view, className = '' }: { a: Appearance; dark: boolean; view: 'feed' | 'board'; className?: string }) {
  const vars = computeVars(a, dark) as CSSProperties
  const items = [Rows2, RefreshCw, Kanban, ListChecks, LayoutGrid, SquareCheckBig]
  const names = ['Feed', 'Ôn hôm nay', 'Bảng học', 'Backlog', 'Bản đồ', 'Kiểm tra']
  return (
    <div style={vars} className={`flex h-[390px] w-[620px] overflow-hidden border bg-background font-sans text-foreground ${className}`} aria-hidden>
      <div className="flex w-[150px] flex-col gap-0.5 border-r border-[var(--sep)] bg-sidebar p-2 text-sidebar-foreground">
        <div className="flex items-center gap-1.5 px-1.5 pb-2.5 pt-0.5 text-xs font-semibold text-sidebar-accent-foreground">
          <Logo size={18} /> Scrum Feed
        </div>
        {items.map((I, i) => (
          <div key={i} className={`flex h-7 items-center gap-2 rounded-md px-2 text-[11.5px] ${i === 0 ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground' : ''}`}>
            <I className="size-3.5" /> {names[i]}
          </div>
        ))}
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex h-9 items-center gap-2 border-b border-[var(--sep)] bg-topbar px-3.5 text-[11.5px] text-topbar-foreground">
          <Rows2 className="size-3.5" /> 4 / 12
          <div className="flex-1" />
          <BookOpen className="size-3.5" /> Sách
        </div>
        {view === 'feed' ? (
          <div className="flex flex-1 flex-col gap-2.5 px-11 py-6">
            <div className="h-1 rounded-full bg-border/80"><i className="block h-1 w-[35%] rounded-full bg-primary" /></div>
            <div className="mt-3 font-serif font-semibold" style={{ fontSize: `calc(var(--card-fs) * 1)` }}>Sprint là trái tim của Scrum</div>
            {[100, 94, 72].map((w) => <div key={w} className="h-[7px] rounded bg-foreground/15" style={{ width: `${w}%` }} />)}
            <div className="mt-1 font-serif text-[13px] italic text-primary">Vậy ai mới có quyền huỷ một Sprint?</div>
            <div className="mt-2 flex items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11.5px] text-primary-foreground"><Check className="size-3.5" /> Đã nhớ</span>
              <span className="flex size-7 items-center justify-center rounded-full border bg-card"><Bookmark className="size-3.5" /></span>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 gap-2.5 p-4">
            {['Cần học', 'Đang học', 'Đã nhớ'].map((n, c) => (
              <div key={n} className="flex-1 rounded-[var(--radius)] bg-muted p-2">
                <div className="mb-1.5 text-[11px] font-semibold">{n}</div>
                {Array.from({ length: c === 1 ? 2 : 3 }, (_, j) => (
                  <div key={j} className="mb-1.5 rounded-md border bg-card p-1.5">
                    <div className="mb-1.5 h-1.5 rounded bg-foreground/25" style={{ width: `${60 + j * 12}%` }} />
                    <div className="h-1 rounded bg-border"><i className="block h-1 rounded bg-primary" style={{ width: `${30 + j * 25}%` }} /></div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Radio({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick} className="mr-7 inline-flex items-center gap-2.5 text-[15px]">
      <span className={`flex size-[22px] items-center justify-center rounded-full border-2 ${on ? 'border-primary' : 'border-muted-foreground/60'}`}>{on && <i className="size-2.5 rounded-full bg-primary" />}</span>
      {label}
    </button>
  )
}
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="radiogroup" aria-label={title} className="mt-4">
      <div className="mb-2 text-[15px] font-semibold">{title}</div>
      <div className="flex flex-wrap gap-y-2">{children}</div>
    </div>
  )
}

export function AppearanceDialog() {
  const open = useApp((s) => s.appearanceOpen)
  const settings = useApp((s) => s.progress.settings)
  const [draft, setDraft] = useState<Appearance>(settings.appearance)
  const [mode, setMode] = useState<ThemeMode>(settings.themeMode)
  const [tab, setTab] = useState<Tab>('color')
  const [how, setHow] = useState<'preset' | 'custom'>(settings.appearance.preset ? 'preset' : 'custom')
  const [shot, setShot] = useState(0)

  useEffect(() => {
    if (open) {
      setDraft(settings.appearance)
      setMode(settings.themeMode)
      setHow(settings.appearance.preset ? 'preset' : 'custom')
      setTab('color')
      setShot(0)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => useApp.getState().setAppearanceOpen(false)
  const save = () => {
    useApp.getState().updateSettings({ appearance: draft, themeMode: mode })
    close()
  }
  const dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  const patch = (p: Partial<Appearance>) => setDraft((d) => ({ ...d, ...p, preset: null }))

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const tabBtn = (t: Tab, l: string) => (
    <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`mr-7 border-b-[3px] px-1 pb-2.5 pt-2.5 text-[17px] ${tab === t ? 'border-primary font-semibold' : 'border-transparent'}`}>
      {l}
    </button>
  )

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div role="dialog" aria-modal="true" aria-label="Thiết lập màu sắc và hiển thị" data-testid="appearance-dialog" initial={{ scale: 0.97, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.97, y: 8 }} className="flex h-[min(780px,94vh)] w-[min(1240px,96vw)] flex-col overflow-hidden rounded-2xl bg-card text-card-foreground shadow-2xl">
            <div className="flex items-center px-7 pt-6">
              <h2 className="m-0 text-2xl font-semibold">Thiết lập màu sắc và hiển thị</h2>
              <div className="flex-1" />
              <Button type="button" variant="ghost" size="icon" aria-label="Đóng" onClick={close}><X /></Button>
            </div>
            <div role="tablist" className="flex border-b px-7 pt-1.5">{tabBtn('color', 'Thiết lập màu sắc')}{tabBtn('display', 'Thiết lập hiển thị')}</div>
            <div className="flex min-h-0 flex-1 gap-5 bg-muted p-5">
              <div className="w-[600px] shrink-0 overflow-y-auto rounded-2xl bg-card px-7 py-6">
                {tab === 'color' ? (
                  <>
                    <div className="mb-5 flex rounded-[10px] bg-muted p-1" role="group" aria-label="Cách áp dụng">
                      {([['preset', 'Dùng bộ có sẵn'], ['custom', 'Tùy chỉnh từng phần']] as const).map(([k, l]) => (
                        <button key={k} type="button" aria-pressed={how === k} onClick={() => setHow(k)} className={`flex-1 rounded-lg py-2 text-[15px] font-semibold ${how === k ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>{l}</button>
                      ))}
                    </div>
                    {how === 'preset' ? (
                      <>
                        <div className="mb-3 text-[15px] font-semibold">Chọn bộ có sẵn</div>
                        <div className="grid grid-cols-3 gap-3">
                          {PRESETS.map((p) => {
                            const on = draft.preset === p.id
                            return (
                              <button key={p.id} type="button" data-testid={`preset-${p.id}`} aria-pressed={on} onClick={() => setDraft((d) => ({ ...d, ...p.patch, preset: p.id }))} className={`rounded-2xl border-2 p-2 text-left ${on ? 'border-primary bg-muted' : 'border-border'}`}>
                                <div className="relative h-[84px] overflow-hidden rounded-lg">
                                  <div className="absolute left-0 top-0 origin-top-left scale-[0.232]"><MiniApp a={{ ...draft, ...p.patch }} dark={dark} view="feed" /></div>
                                </div>
                                <div className="mt-2 flex items-center justify-between text-[13.5px] font-semibold">{p.name}{on && <CircleCheck className="size-[18px]" />}</div>
                                <div className="text-xs leading-tight text-muted-foreground">{p.desc}</div>
                              </button>
                            )
                          })}
                        </div>
                        <p className="mt-4 flex gap-2 text-[13.5px] text-muted-foreground">Bộ có sẵn đổi toàn bộ cùng lúc. Muốn đổi riêng từng phần, chọn "Tùy chỉnh từng phần".</p>
                      </>
                    ) : (
                      <>
                        <div className="mb-3 text-[15px] font-semibold">Màu nhấn</div>
                        <div className="grid grid-cols-6 gap-x-1 gap-y-3" role="radiogroup" aria-label="Màu nhấn">
                          {ACCENTS.map((c) => {
                            const on = draft.accent === c.id
                            const col = dark ? c.dark : c.light
                            return (
                              <button key={c.id} type="button" role="radio" aria-checked={on} data-testid={`accent-${c.id}`} onClick={() => patch({ accent: c.id })} className="flex flex-col items-center gap-1.5">
                                <span className="relative flex size-[54px] items-center justify-center rounded-[14px]" style={{ background: on ? `color-mix(in srgb, ${col} 14%, var(--card))` : 'var(--muted)' }}>
                                  <i className="size-[30px] rounded-full" style={{ background: `linear-gradient(90deg, color-mix(in srgb, ${col} 14%, var(--card)) 50%, ${col} 50%)` }} />
                                  {on && <span className="absolute -right-1.5 -top-1.5 flex size-[22px] items-center justify-center rounded-full border-2 border-card text-white" style={{ background: col }}><Check className="size-3" strokeWidth={3} /></span>}
                                </span>
                                <span className={`text-[13px] ${on ? 'font-semibold' : 'text-muted-foreground'}`}>{c.name}</span>
                              </button>
                            )
                          })}
                        </div>
                        <Group title="Thanh trên">
                          <Radio on={draft.topbar === 'white'} label="Trắng" onClick={() => patch({ topbar: 'white' })} />
                          <Radio on={draft.topbar === 'accent'} label="Màu nhấn" onClick={() => patch({ topbar: 'accent' })} />
                        </Group>
                        <Group title="Nền menu (sidebar)">
                          {([['white', 'Trắng'], ['gray', 'Xám nhạt'], ['dark', 'Tối'], ['accent', 'Màu nhấn']] as const).map(([k, l]) => <Radio key={k} on={draft.sidebar === k} label={l} onClick={() => patch({ sidebar: k })} />)}
                        </Group>
                        <Group title="Nền nội dung">
                          {([['white', 'Trắng'], ['gray', 'Xám nhạt'], ['cream', 'Kem']] as const).map(([k, l]) => <Radio key={k} on={draft.content === k} label={l} onClick={() => patch({ content: k })} />)}
                        </Group>
                        <Group title="Đường kẻ phân cách">
                          <Radio on={draft.lines} label="Có" onClick={() => patch({ lines: true })} />
                          <Radio on={!draft.lines} label="Không" onClick={() => patch({ lines: false })} />
                        </Group>
                      </>
                    )}
                    <Group title="Chế độ sáng tối">
                      {([['light', 'Sáng'], ['dark', 'Tối'], ['system', 'Tự động']] as const).map(([k, l]) => <Radio key={k} on={mode === k} label={l} onClick={() => setMode(k)} />)}
                    </Group>
                  </>
                ) : (
                  <>
                    <Group title="Mật độ">{([['compact', 'Gọn'], ['normal', 'Vừa'], ['roomy', 'Rộng']] as const).map(([k, l]) => <Radio key={k} on={draft.density === k} label={l} onClick={() => setDraft({ ...draft, density: k })} />)}</Group>
                    <Group title="Cỡ chữ nội dung thẻ">{([['sm', 'Nhỏ'], ['md', 'Vừa'], ['lg', 'Lớn']] as const).map(([k, l]) => <Radio key={k} on={draft.fontSize === k} label={l} onClick={() => setDraft({ ...draft, fontSize: k })} />)}</Group>
                    <Group title="Menu (sidebar)">
                      <Radio on={!draft.iconOnlyMenu} label="Icon và chữ" onClick={() => setDraft({ ...draft, iconOnlyMenu: false })} />
                      <Radio on={draft.iconOnlyMenu} label="Chỉ icon" onClick={() => setDraft({ ...draft, iconOnlyMenu: true })} />
                    </Group>
                    <Group title="Bo góc">{([['square', 'Vuông'], ['md', 'Vừa'], ['round', 'Tròn']] as const).map(([k, l]) => <Radio key={k} on={draft.radius === k} label={l} onClick={() => setDraft({ ...draft, radius: k })} />)}</Group>
                    <Group title="Chuyển động">{([['on', 'Bật'], ['reduced', 'Giảm'], ['off', 'Tắt']] as const).map(([k, l]) => <Radio key={k} on={draft.motion === k} label={l} onClick={() => setDraft({ ...draft, motion: k })} />)}</Group>
                    <p className="mt-5 flex gap-2 text-[13.5px] text-muted-foreground"><CircleCheck className="size-4 shrink-0" /> Giảm hoặc tắt chuyển động cũng được áp dụng khi macOS bật "Giảm chuyển động".</p>
                  </>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-5 rounded-2xl bg-card">
                <div style={{ zoom: 0.86 }}><MiniApp a={draft} dark={dark} view={tab === 'display' ? 'board' : shot === 0 ? 'feed' : 'board'} className="rounded-[var(--radius)] shadow-lg" /></div>
                <div className="relative flex w-[520px] items-center justify-center gap-3.5">
                  <Button type="button" variant="outline" size="icon" className="rounded-full" aria-label="Ảnh trước" onClick={() => setShot(0)}><ArrowLeft /></Button>
                  <Button type="button" variant="outline" size="icon" className="rounded-full" aria-label="Ảnh sau" onClick={() => setShot(1)}><ArrowRight /></Button>
                  <span className="absolute right-0 text-sm text-muted-foreground">Ảnh {shot + 1}/2</span>
                </div>
                <div className="text-[13px] text-muted-foreground">Màu đang chọn: {accentOf(draft.accent).name}</div>
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t px-7 py-3.5">
              <Button type="button" variant="outline" className="px-8" onClick={close}>Hủy</Button>
              <Button type="button" className="px-8" data-testid="appearance-save" onClick={save}>Lưu</Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
export { DEFAULT_APPEARANCE }

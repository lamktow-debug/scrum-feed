import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Bookmark, CalendarClock, ClipboardCheck, Search, StickyNote, ChartGantt, ChartLine, Kanban, LayoutGrid, ListChecks, PanelLeft, RefreshCw, Rows2, SlidersHorizontal, SquareCheckBig, type LucideIcon } from 'lucide-react'
import { useApp, dueCards, todayCount, type Route } from '../store'
import { Logo } from './Logo'
import { MOD } from '../lib/platform'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface Item {
  route: Route
  label: string
  icon: LucideIcon
}
const GROUPS: { title: string; items: Item[] }[] = [
  { title: 'Học', items: [{ route: 'feed', label: 'Feed', icon: Rows2 }, { route: 'review', label: 'Ôn hôm nay', icon: RefreshCw }, { route: 'meeting', label: 'Chuẩn bị họp', icon: CalendarClock }] },
  {
    title: 'Lộ trình',
    items: [
      { route: 'board', label: 'Bảng học', icon: Kanban },
      { route: 'backlog', label: 'Backlog', icon: ListChecks },
      { route: 'timeline', label: 'Timeline', icon: ChartGantt },
      { route: 'pace', label: 'Tốc độ học', icon: ChartLine }
    ]
  },
  {
    title: 'Theo dõi',
    items: [
      { route: 'map', label: 'Bản đồ', icon: LayoutGrid },
      { route: 'exam', label: 'Kiểm tra', icon: SquareCheckBig },
      { route: 'assess', label: 'Team tôi', icon: ClipboardCheck },
      { route: 'saved', label: 'Đã lưu', icon: Bookmark },
      { route: 'notes', label: 'Ghi chú', icon: StickyNote }
    ]
  }
]
const SETTINGS: Item = { route: 'settings', label: 'Cài đặt', icon: SlidersHorizontal }

function useFullscreen(): boolean {
  const [fs, setFs] = useState(false)
  useEffect(() => {
    const check = () => setFs(window.innerWidth === screen.width && window.innerHeight === screen.height)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])
  return fs
}

export function Sidebar() {
  const fs = useFullscreen()
  const route = useApp((s) => s.route)
  const progress = useApp((s) => s.progress)
  const setRoute = useApp((s) => s.setRoute)
  const setAppearance = useApp((s) => s.setAppearance)
  const a = progress.settings.appearance
  const collapsed = a.sidebarCollapsed || a.iconOnlyMenu
  const due = dueCards(progress).length
  const saved = progress.saved.length

  const row = (it: Item) => {
    const on = route === it.route
    const badge = it.route === 'review' && due > 0 ? due : it.route === 'saved' && saved > 0 ? saved : 0
    const btn = (
      <button
        type="button"
        aria-label={it.label}
        aria-current={on ? 'page' : undefined}
        onClick={() => setRoute(it.route)}
        className={`relative flex h-9 items-center gap-2.5 rounded-lg text-sm font-medium transition-colors ${collapsed ? 'w-10 justify-center' : 'w-full px-2.5'} ${on ? 'bg-sidebar-accent text-sidebar-accent-foreground font-semibold' : 'text-sidebar-foreground hover:bg-sidebar-accent/60'}`}
      >
        <it.icon className="size-[18px] shrink-0" />
        {!collapsed && <span className="truncate">{it.label}</span>}
        {badge > 0 &&
          (collapsed ? (
            <i className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary" />
          ) : it.route === 'review' ? (
            <span className="ml-auto rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">{badge}</span>
          ) : (
            <span className="ml-auto text-xs opacity-70">{badge}</span>
          ))}
      </button>
    )
    return collapsed ? (
      <Tooltip key={it.route}>
        <TooltipTrigger asChild>{btn}</TooltipTrigger>
        <TooltipContent side="right">{it.label}</TooltipContent>
      </Tooltip>
    ) : (
      <div key={it.route}>{btn}</div>
    )
  }

  const toggle = (
    <button
      type="button"
      aria-label={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
      title={collapsed ? `Mở rộng (${MOD}B)` : `Thu gọn (${MOD}B)`}
      onClick={() => setAppearance({ sidebarCollapsed: !a.sidebarCollapsed, iconOnlyMenu: false })}
      className="no-drag flex size-7 items-center justify-center rounded-md text-sidebar-foreground hover:bg-sidebar-accent"
    >
      <PanelLeft className="size-[17px]" />
    </button>
  )

  return (
    <motion.nav
      aria-label="Điều hướng"
      initial={false}
      animate={{ width: collapsed ? 78 : 232 }}
      transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
      className={`flex shrink-0 flex-col overflow-hidden border-r border-[var(--sep)] bg-sidebar py-5 ${collapsed ? 'items-center px-0' : 'px-3'}`}
    >
      {/* Hàng trên cùng cao bằng thanh trên của trang. Cửa sổ thường: chừa chỗ cho 3 nút macOS.
          Toàn màn hình: không có 3 nút nên logo và tên app lên hàng này, thẳng với nút thu gọn. */}
      <div className={`drag -mt-5 mb-2 flex h-14 shrink-0 items-center ${collapsed ? 'w-full justify-center' : 'w-full gap-2.5 pl-2.5 pr-3'}`}>
        {fs ? (
          <>
            <Logo size={28} />
            {!collapsed && <span className="text-[15px] font-semibold text-sidebar-accent-foreground">Scrum Feed</span>}
            {!collapsed && <div className="flex-1" />}
            {!collapsed && toggle}
          </>
        ) : (
          <>
            <div className="flex-1" />
            {!collapsed && toggle}
          </>
        )}
      </div>
      {fs ? (
        collapsed && <div className="mb-3 flex justify-center">{toggle}</div>
      ) : (
        <div className={`mb-3 flex items-center gap-2.5 ${collapsed ? 'flex-col' : 'px-2.5'} text-sidebar-accent-foreground`}>
          <Logo size={28} />
          {!collapsed && <span className="text-[15px] font-semibold text-sidebar-accent-foreground">Scrum Feed</span>}
          {collapsed && toggle}
        </div>
      )}
      <div className={collapsed ? 'mb-1 flex justify-center' : 'mb-1'}>
        {(() => {
          const b = (
            <button type="button" aria-label="Tìm kiếm" data-testid="open-search" onClick={() => useApp.getState().setSearchOpen(true)} className={`flex h-9 items-center gap-2.5 rounded-lg text-sm text-sidebar-foreground hover:bg-sidebar-accent/60 ${collapsed ? 'w-10 justify-center' : 'w-full px-2.5'}`}>
              <Search className="size-[18px] shrink-0" />
              {!collapsed && <span className="flex-1 text-left">Tìm kiếm</span>}
              {!collapsed && <kbd className="rounded bg-black/10 px-1.5 text-xs dark:bg-white/15">{MOD}K</kbd>}
            </button>
          )
          return collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>{b}</TooltipTrigger>
              <TooltipContent side="right">Tìm kiếm ({MOD}K)</TooltipContent>
            </Tooltip>
          ) : (
            b
          )
        })()}
      </div>
      {GROUPS.map((g, gi) => (
        <div key={g.title} className={collapsed ? 'flex flex-col items-center' : ''}>
          {collapsed ? (
            gi > 0 && <div className="my-2 h-px w-6 bg-sidebar-foreground/25" />
          ) : (
            <div className="px-2.5 pb-1.5 pt-3.5 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/80">{g.title}</div>
          )}
          <div className={`flex flex-col gap-0.5 ${collapsed ? 'items-center' : ''}`}>{g.items.map(row)}</div>
        </div>
      ))}
      <div className="flex-1" />
      {row(SETTINGS)}
      {!collapsed && (
        <div className="mx-1 mt-2 flex items-center justify-between rounded-xl bg-sidebar-accent px-3.5 py-2.5 text-[13px] text-sidebar-foreground">
          <span>Hôm nay</span>
          <b className="font-semibold text-sidebar-accent-foreground">{todayCount(progress)} thẻ</b>
        </div>
      )}
    </motion.nav>
  )
}

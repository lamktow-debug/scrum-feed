import { useEffect } from 'react'
import { MotionConfig } from 'motion/react'
import { useApp } from './store'
import { isMod } from './lib/platform'
import { Sidebar } from './components/Sidebar'
import { Feed } from './components/Feed'
import { MapView } from './components/MapView'
import { ExamView } from './components/ExamView'
import { SavedView } from './components/SavedView'
import { SettingsView } from './components/SettingsView'
import { BoardView } from './components/BoardView'
import { BacklogView } from './components/BacklogView'
import { TimelineView } from './components/TimelineView'
import { PaceView } from './components/PaceView'
import { NotesView } from './components/NotesView'
import { MeetingView } from './components/MeetingView'
import { AssessView } from './components/AssessView'
import { SearchDialog } from './components/SearchDialog'
import { AppearanceDialog } from './components/AppearanceDialog'
import { PdfPanel } from './pdf/PdfPanel'
import { TooltipProvider } from '@/components/ui/tooltip'

export function App() {
  const route = useApp((s) => s.route)
  const ready = useApp((s) => s.ready)
  const toast = useApp((s) => s.toast)
  const motionMode = useApp((s) => s.progress.settings.appearance.motion)

  // ⌘B: thu gọn / mở rộng thanh bên
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isMod(e) && (e.key === 'k' || e.key === 'K')) {
        const s = useApp.getState()
        s.setSearchOpen(!s.searchOpen)
        e.preventDefault()
      }
      if (isMod(e) && (e.key === 'b' || e.key === 'B')) {
        const s = useApp.getState()
        const a = s.progress.settings.appearance
        s.setAppearance({ sidebarCollapsed: !(a.sidebarCollapsed || a.iconOnlyMenu), iconOnlyMenu: false })
        e.preventDefault()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <MotionConfig reducedMotion={motionMode === 'on' ? 'user' : 'always'} transition={motionMode === 'off' ? { duration: 0 } : undefined}>
      <TooltipProvider delayDuration={200}>
        <div className="flex h-screen overflow-hidden bg-background text-foreground">
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-foreground focus:px-3 focus:py-1.5 focus:text-background" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>Bỏ qua tới nội dung</a>
          <Sidebar />
          <main id="main" tabIndex={-1} aria-label="Nội dung" className="flex min-w-0 flex-1 flex-col">
            {!ready ? (
              <div className="p-8 text-muted-foreground">Đang tải...</div>
            ) : route === 'feed' || route === 'review' ? (
              <Feed review={route === 'review'} />
            ) : route === 'board' ? (
              <BoardView />
            ) : route === 'backlog' ? (
              <BacklogView />
            ) : route === 'timeline' ? (
              <TimelineView />
            ) : route === 'pace' ? (
              <PaceView />
            ) : route === 'map' ? (
              <MapView />
            ) : route === 'exam' ? (
              <ExamView />
            ) : route === 'meeting' ? (
              <MeetingView />
            ) : route === 'assess' ? (
              <AssessView />
            ) : route === 'notes' ? (
              <NotesView />
            ) : route === 'saved' ? (
              <SavedView />
            ) : (
              <SettingsView />
            )}
          </main>
          <PdfPanel />
          {toast && (
            <div role="status" className="fixed bottom-5 left-1/2 z-50 max-w-[80vw] -translate-x-1/2 rounded-lg bg-foreground px-4 py-2.5 text-sm text-background shadow-lg">
              {toast}
            </div>
          )}
          <AppearanceDialog />
          <SearchDialog />
        </div>
      </TooltipProvider>
    </MotionConfig>
  )
}

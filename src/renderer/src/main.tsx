import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/source-serif-4'
import '@fontsource-variable/source-serif-4/wght-italic.css'
import './globals.css'
import { App } from './App'
import { useApp, dueCards, type Route } from './store'

const ROUTES: Route[] = ['feed', 'review', 'board', 'backlog', 'timeline', 'pace', 'map', 'exam', 'saved', 'settings']

createRoot(document.getElementById('root')!).render(<App />)
void useApp.getState().init()
// Chỉ khi chạy với thư mục dữ liệu riêng (e2e): cho test truy cập store
if (new URLSearchParams(location.search).get('e2e')) (window as unknown as { __app: typeof useApp }).__app = useApp

window.api.onNavigate((r) => {
  if ((ROUTES as string[]).includes(r)) useApp.getState().setRoute(r as Route)
})

let lastDue = -1
let lastSettings: unknown = null
const sync = (force = false) => {
  const { ready, progress } = useApp.getState()
  if (!ready) return
  const due = dueCards(progress).length
  if (!force && due === lastDue && progress.settings === lastSettings) return
  lastDue = due
  lastSettings = progress.settings
  window.api.syncReminders({ due, settings: progress.settings })
}
useApp.subscribe(() => sync())
setInterval(() => sync(true), 60_000)

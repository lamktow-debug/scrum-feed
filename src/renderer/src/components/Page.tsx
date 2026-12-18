import type { ReactNode } from 'react'

/** Thanh trên của mỗi trang: màu theo thiết lập (trắng hoặc màu nhấn). */
export function PageHeader({ title, icon, children }: { title: ReactNode; icon?: ReactNode; children?: ReactNode }) {
  return (
    <header className="drag @container flex h-14 min-w-0 shrink-0 items-center gap-3 border-b border-[var(--sep)] bg-topbar px-6 text-topbar-foreground">
      {icon}
      <h1 className="m-0 text-[15px] font-semibold">{title}</h1>
      <div className="flex-1" />
      {children}
    </header>
  )
}

export function PageBody({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className={`mx-auto px-6 py-6 ${narrow ? 'max-w-[680px]' : 'max-w-[1180px]'}`}>{children}</div>
    </div>
  )
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useStore } from '../lib/store'
import { DARREN, WARGI } from '../lib/data'
import { timeAgo } from '../lib/utils'
import { Avatar, Icon } from './ui'

/** Bilah atas untuk menguji peran: evaluator vs peserta pada kelas yang sama. */
export function DemoBar() {
  const { user, switchUser, logout, state } = useStore()
  const demo = [
    { id: DARREN, label: 'Darren Jason Watkins Jr', role: 'Evaluator' },
    { id: WARGI, label: 'Wargi Jabar', role: 'Peserta · Ketua Kelompok 01' },
  ]
  const other = user && !demo.some((d) => d.id === user.id) ? user : null
  return (
    <div className="sticky top-0 z-[60] flex h-11 items-center gap-3 bg-ink-2 px-3 text-white sm:px-5">
      <span className="hidden shrink-0 text-[11px] font-bold tracking-[0.14em] text-blue-mid sm:block">MODE UJI PERAN</span>
      <div role="tablist" aria-label="Beralih peran" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-full bg-white/10 p-1 no-scrollbar sm:flex-none">
        {demo.map((d) => {
          const on = user?.id === d.id
          return (
            <button key={d.id} role="tab" aria-selected={on} onClick={() => !on && switchUser(d.id)} className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold transition ${on ? 'bg-blue text-white shadow' : 'text-white/75 hover:bg-white/10 hover:text-white'}`}>
              <span className={`h-2 w-2 rounded-full ${on ? 'bg-green' : 'bg-white/30'}`} />
              <span>{d.label}</span>
              <span className={`hidden font-medium md:inline ${on ? 'text-white/80' : 'text-white/45'}`}>· {d.role}</span>
            </button>
          )
        })}
        {other && <span className="shrink-0 rounded-full bg-blue px-3 py-1 text-xs font-semibold">{other.name}</span>}
      </div>
      <div className="flex-1" />
      <span className="hidden text-[11px] text-white/50 lg:block">{state.users.length} pengguna tiruan</span>
      <button onClick={logout} className="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white">
        <Icon n="logout" s={14} /> Keluar
      </button>
    </div>
  )
}

export function NotifBell({ compact }: { compact?: boolean }) {
  const { state, user, readNotifs, refreshData } = useStore()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const mine = state.notifs.filter((n) => n.userId === user?.id && !n.read)
  const unread = mine.length
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  const toggleOpen = () => {
    setOpen((o) => {
      const next = !o
      if (next) void refreshData()
      return next
    })
  }
  return (
    <div className="relative" ref={ref}>
      <button onClick={toggleOpen} aria-label="Notifikasi" className={`relative flex items-center gap-2 border border-[#65748c] text-ink-2 transition hover:bg-white ${compact ? 'h-10 w-10 justify-center rounded-full' : 'h-10 rounded-[20px] px-4 text-[13px] font-medium'}`}>
        <Icon n="bell" s={17} />
        {!compact && 'Notifikasi'}
        {unread > 0 && <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-orange px-1 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="anim-pop absolute right-0 top-12 z-50 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-bold text-navy">Notifikasi</p>
            {mine.length > 0 && (
              <button onClick={readNotifs} className="text-xs font-semibold text-blue hover:underline">Tandai semua dibaca</button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {mine.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">Belum ada notifikasi.</li>}
            {mine.map((n) => (
              <li key={n.id} className="flex gap-3 border-b border-line/60 bg-blue-soft/60 px-4 py-3 last:border-0">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange" />
                <div>
                  <p className="text-[13px] leading-snug text-ink-2">{n.text}</p>
                  <p className="mt-0.5 text-[11px] text-muted">{timeAgo(n.at)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export function Logo({ className = '' }: { className?: string }) {
  return <img src="/assets/logo.svg" alt="Peyek" className={className} draggable={false} />
}

export function Page({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-canvas">{children}</div>
}

export { Avatar }

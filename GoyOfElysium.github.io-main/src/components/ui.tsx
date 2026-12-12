import { useEffect, useRef, useState, type ReactNode, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../lib/store'
import { MAX_FILE, fmtSize, initials } from '../lib/utils'
import type { FileRef } from '../lib/types'

const P: Record<string, ReactNode> = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  users: (<><circle cx="9" cy="8" r="3.2" /><path d="M2.8 20c.4-3.4 3-5.4 6.2-5.4s5.8 2 6.2 5.4" /><circle cx="17.2" cy="9" r="2.6" /><path d="M17.5 14.4c2.3.2 3.9 1.8 4.3 4.6" /></>),
  plus: <path d="M12 5v14M5 12h14" />,
  bell: <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9ZM10 19a2 2 0 0 0 4 0" />,
  back: <path d="m14.5 6-6 6 6 6" />,
  right: <path d="m9 6 6 6-6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  copy: (<><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  download: <path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" />,
  upload: <path d="M12 16V5m0 0-4 4m4-4 4 4M5 20h14" />,
  cap: (<><path d="m12 4 10 5-10 5L2 9z" /><path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5" /></>),
  chart: <path d="M5 20V13M11 20V5M17 20v-9M3 20h18" />,
  medal: (<><circle cx="12" cy="9" r="5" /><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" /></>),
  gear: (<><circle cx="12" cy="12" r="3" /><path d="M19.4 14a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>),
  x: <path d="M6 6l12 12M18 6 6 18" />,
  file: (<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></>),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" />,
  star: <path d="m12 3.5 2.7 5.5 6 .9-4.4 4.2 1 6-5.3-2.8-5.4 2.8 1-6L3.3 9.9l6-.9z" />,
  shuffle: <path d="M16 4h4v4M20 4l-6.5 6.5M4 20l16-16M16 20h4v-4M20 20l-5-5M4 4l5 5" />,
  grip: (<><circle cx="9" cy="6" r="1" /><circle cx="15" cy="6" r="1" /><circle cx="9" cy="12" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="9" cy="18" r="1" /><circle cx="15" cy="18" r="1" /></>),
  lock: (<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
  eye: (<><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>),
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />,
  search: (<><circle cx="11" cy="11" r="6" /><path d="m20 20-4-4" /></>),
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  swap: <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />,
  logout: <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M16 8l4 4-4 4M20 12H9" />,
}

export function Icon({ n, s = 18, className = '', fill = false }: { n: keyof typeof P; s?: number; className?: string; fill?: boolean }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden>
      {P[n]}
    </svg>
  )
}

export function Avatar({ name, size = 36, tone = 'soft' }: { name: string; size?: number; tone?: 'soft' | 'mid' }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-blue-deep ${tone === 'soft' ? 'bg-blue-soft' : 'bg-blue-mid'}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      title={name}
    >
      {initials(name)}
    </span>
  )
}

type BtnProps = { variant?: 'primary' | 'ghost' | 'orange' | 'green' | 'danger' | 'soft'; size?: 'sm' | 'md' | 'lg' } & React.ButtonHTMLAttributes<HTMLButtonElement>
export function Btn({ variant = 'primary', size = 'md', className = '', ...p }: BtnProps) {
  const v = {
    primary: 'bg-blue text-white hover:bg-[#0050d8] active:bg-[#0045bb]',
    ghost: 'bg-white text-blue border border-line hover:border-blue hover:bg-blue-soft',
    soft: 'bg-blue-soft text-navy border border-line hover:bg-blue-mid/40',
    orange: 'bg-gradient-to-b from-orange to-[#cc3300] text-white shadow-[0_4px_4px_rgba(0,0,0,0.2)] hover:brightness-110',
    green: 'bg-green-deep text-white hover:brightness-110',
    danger: 'bg-white text-danger border border-danger/40 hover:bg-danger/5',
  }[variant]
  const z = { sm: 'h-8 px-3 text-xs rounded-lg', md: 'h-10 px-4 text-sm rounded-[9px]', lg: 'h-12 px-6 text-base rounded-[10px]' }[size]
  return (
    <button
      {...p}
      className={`inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue ${v} ${z} ${className}`}
    />
  )
}

export function Field({ label, required, hint, error, children, className = '' }: { label?: string; required?: boolean; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      {label && (
        <span className="mb-1.5 block text-[13px] font-medium text-ink-2">
          {label}
          {required && <span className="text-danger">*</span>}
        </span>
      )}
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-danger">{error}</span>}
    </label>
  )
}
const inputCls = 'w-full rounded-[9px] border border-line bg-white px-3.5 text-sm text-ink placeholder:text-muted/60 transition focus:border-blue focus:outline-none focus:ring-3 focus:ring-blue/15 disabled:bg-canvas disabled:text-muted'
export const Input = ({ className = '', ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`h-11 ${inputCls} ${className}`} />
export const Textarea = ({ className = '', ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={`py-2.5 ${inputCls} ${className}`} />
export const Select = ({ className = '', children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...p} className={`h-11 appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%2365748c' stroke-width='1.8' stroke-linecap='round'%3E%3Cpath d='m1 1.5 5 5 5-5'/%3E%3C/svg%3E")] bg-[length:12px] bg-[right_14px_center] bg-no-repeat pr-9 ${inputCls} ${className}`}>
    {children}
  </select>
)

export function Modal({ open, onClose, title, subtitle, children, width = 520 }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', h)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="anim-fade fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-ink/45 p-4 backdrop-blur-[2px] sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal aria-label={title} className="anim-pop my-6 w-full rounded-[20px] bg-white shadow-2xl" style={{ maxWidth: width }}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-navy">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="Tutup" className="rounded-lg p-1.5 text-muted hover:bg-canvas hover:text-ink">
            <Icon n="x" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function ToastHost() {
  const { toasts, dismissToast } = useStore()
  return createPortal(
    <div className="pointer-events-none fixed right-4 top-14 z-[100] flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`anim-pop pointer-events-auto flex items-start gap-3 rounded-xl border bg-white px-4 py-3 text-sm shadow-lg ${t.kind === 'error' ? 'border-danger/40' : t.kind === 'info' ? 'border-blue-mid' : 'border-green/50'}`}>
          <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${t.kind === 'error' ? 'bg-danger' : t.kind === 'info' ? 'bg-blue' : 'bg-green-deep'}`}>
            <Icon n={t.kind === 'error' ? 'x' : 'check'} s={12} />
          </span>
          <p className="flex-1 font-medium text-ink-2">{t.msg}</p>
          <button onClick={() => dismissToast(t.id)} className="text-muted hover:text-ink" aria-label="Tutup notifikasi"><Icon n="x" s={14} /></button>
        </div>
      ))}
    </div>,
    document.body,
  )
}

/** Unggah file tiruan: memvalidasi ukuran maksimal 25 MB. */
export function FileDrop({ file, onChange, hint = 'PDF, JPG, PNG, DOCX, PPTX · maks. 25 MB', accept = '.pdf,.jpg,.jpeg,.png,.docx,.pptx,.zip', compact = false, label = 'Unggah file' }: { file?: FileRef; onChange: (f?: FileRef) => void; hint?: string; accept?: string; compact?: boolean; label?: string }) {
  const { toast } = useStore()
  const ref = useRef<HTMLInputElement>(null)
  return (
    <div className={`rounded-[9px] border border-line bg-[#f8fafd] ${compact ? 'p-2.5' : 'p-3'}`}>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          if (f.size > MAX_FILE) {
            toast(`"${f.name}" berukuran ${fmtSize(f.size)}. Maksimal 25 MB.`, 'error')
            return
          }
          const reader = new FileReader()
          reader.onload = () => {
            onChange({ name: f.name, size: f.size, url: String(reader.result ?? ''), type: f.type })
          }
          reader.onerror = () => {
            toast(`Gagal membaca file "${f.name}".`, 'error')
          }
          reader.readAsDataURL(f)
        }}
      />
      {file ? (
        <div className="flex items-center gap-2">
          <Icon n="file" className="text-blue" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-blue">{file.name}</p>
            <p className="text-xs text-muted">{fmtSize(file.size)}</p>
          </div>
          <button type="button" onClick={() => onChange(undefined)} className="rounded-md p-1 text-muted hover:bg-white hover:text-danger" aria-label="Hapus file"><Icon n="x" s={16} /></button>
        </div>
      ) : (
        <button type="button" onClick={() => ref.current?.click()} className="block w-full text-left">
          <span className="text-sm font-medium text-blue">+ {label}</span>
          <span className="block text-xs text-muted">{hint}</span>
        </button>
      )}
    </div>
  )
}

export function Badge({ tone, children, dot = true }: { tone: 'green' | 'yellow' | 'red' | 'blue' | 'orange' | 'gray'; children: ReactNode; dot?: boolean }) {
  const c = {
    green: 'bg-[#e8f7ec] text-[#1b7a35]',
    yellow: 'bg-[#fff2df] text-[#9a5b00]',
    red: 'bg-[#fdebe9] text-[#c4281c]',
    blue: 'bg-blue-soft text-blue',
    orange: 'bg-[#ffeee7] text-[#c04a1a]',
    gray: 'bg-canvas text-muted',
  }[tone]
  const d = { green: 'bg-green-deep', yellow: 'bg-[#f0a000]', red: 'bg-danger', blue: 'bg-blue', orange: 'bg-orange', gray: 'bg-muted' }[tone]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${c}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${d}`} />}
      {children}
    </span>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[20px] bg-white p-5 shadow-[0_1px_2px_rgba(33,61,124,0.04)] ${className}`}>{children}</section>
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-blue-mid bg-blue-soft/40 px-6 py-10 text-center">
      <p className="text-base font-bold text-navy">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Stars({ value, onChange, readOnly }: { value: number; onChange?: (v: number) => void; readOnly?: boolean }) {
  const [hover, setHover] = useState(0)
  return (
    <span className="inline-flex gap-0.5" role="radiogroup" aria-label="Penilaian 1 sampai 5">
      {[1, 2, 3, 4, 5].map((i) => {
        const on = (hover || value) >= i
        return (
          <button key={i} type="button" disabled={readOnly} onMouseEnter={() => !readOnly && setHover(i)} onMouseLeave={() => setHover(0)} onClick={() => onChange?.(i)} aria-label={`${i} bintang`} className={`rounded p-0.5 transition ${readOnly ? 'cursor-default' : 'hover:scale-110'} ${on ? 'text-[#f5a300]' : 'text-line'}`}>
            <Icon n="star" s={22} fill />
          </button>
        )
      })}
    </span>
  )
}

export function ProgressBar({ pct, color = 'bg-blue', h = 'h-2' }: { pct: number; color?: string; h?: string }) {
  return (
    <div className={`w-full overflow-hidden rounded-full bg-blue-soft ${h}`}>
      <div className={`${h} rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  )
}

export function FileChip({ f, onOpen }: { f: FileRef; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="flex max-w-full items-center gap-2 rounded-lg bg-[#f6f8fc] px-3 py-1.5 text-left text-xs font-semibold text-blue transition hover:bg-blue-soft">
      <Icon n="download" s={13} />
      <span className="truncate">{f.name}</span>
    </button>
  )
}

export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null
  return (
    <div className="flex gap-2">
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <button key={p} onClick={() => onPage(p)} aria-current={p === page} className={`h-8 w-8 rounded-full border text-xs font-semibold transition ${p === page ? 'border-blue bg-blue text-white' : 'border-line bg-white text-blue hover:border-blue'}`}>
          {p}
        </button>
      ))}
    </div>
  )
}

export function usePage<T>(items: T[], size: number) {
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(items.length / size))
  const p = Math.min(page, pages)
  return { page: p, pages, setPage, slice: items.slice((p - 1) * size, p * size), from: items.length ? (p - 1) * size + 1 : 0, to: Math.min(items.length, p * size) }
}

export function Confirm({ open, title, text, confirmLabel, onConfirm, onClose, danger }: { open: boolean; title: string; text: string; confirmLabel: string; onConfirm: () => void; onClose: () => void; danger?: boolean }) {
  return (
    <Modal open={open} onClose={onClose} title={title} width={440}>
      <p className="text-sm text-muted">{text}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Btn variant="ghost" onClick={onClose}>Batal</Btn>
        <Btn variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Btn>
      </div>
    </Modal>
  )
}

export function FilePreview({ file, onClose }: { file: FileRef | null; onClose: () => void }) {
  const isImg = file && (file.type?.startsWith('image/') || /\.(png|jpe?g)$/i.test(file.name)) && file.url
  return (
    <Modal open={!!file} onClose={onClose} title="Pratinjau berkas" subtitle={file?.name} width={560}>
      {file && (
        <div>
          <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-line bg-[#f8fafd] p-4">
            {isImg ? (
              <img src={file.url} alt={file.name} className="max-h-72 rounded-lg object-contain" />
            ) : (
              <div className="text-center">
                <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-soft text-blue"><Icon n="file" s={28} /></span>
                <p className="text-sm font-bold text-navy">{file.name}</p>
                <p className="text-xs text-muted">{fmtSize(file.size)} · Pratinjau tidak tersedia untuk tipe berkas ini</p>
              </div>
            )}
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Btn variant="ghost" onClick={onClose}>Tutup</Btn>
            <DownloadBtn file={file} />
          </div>
        </div>
      )}
    </Modal>
  )
}

import { downloadMock } from '../lib/utils'
export function DownloadBtn({ file, size = 'md' }: { file: FileRef; size?: 'sm' | 'md' }) {
  const { toast } = useStore()
  return (
    <Btn size={size} onClick={() => { downloadMock(file.name, file.url); toast(`Mengunduh ${file.name}`, 'info') }}>
      <Icon n="download" s={15} /> Unduh
    </Btn>
  )
}

import type { Group, Project } from './types'

export const uid = (p = 'id') => p + Math.random().toString(36).slice(2, 9)

const ALNUM = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'
export function genCode(existing: Set<string>) {
  let c = ''
  do {
    c = Array.from({ length: 6 }, () => ALNUM[Math.floor(Math.random() * ALNUM.length)]).join('')
  } while (existing.has(c))
  return c
}

export const initials = (name: string) =>
  name
    .replace(/\(.*?\)/g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
export const fmtDateLong = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
export const fmtTime = (iso: string) => {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')} WIB`
}
export const fmtDateTime = (iso: string) => `${fmtDate(iso)}, ${fmtTime(iso)}`
export const fmtTenggat = (iso: string) => {
  const d = new Date(iso)
  return `Tenggat | ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}, ${d.getDate()} ${d.toLocaleDateString('id-ID', { month: 'short' })} ${d.getFullYear()}`
}
export const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const fmtSize = (n: number) =>
  n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`
export const timeAgo = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'Baru saja'
  if (m < 60) return `${m} menit lalu`
  if (m < 1440) return `${Math.round(m / 60)} jam lalu`
  return `${Math.round(m / 1440)} hari lalu`
}
export const pad2 = (n: number) => String(n).padStart(2, '0')

export const MAX_FILE = 50 * 1024 * 1024

/** Ringkasan Kontribusi: porsi entri logbook tiap anggota terhadap total logbook kelompok. */
export function contribution(g: Group) {
  const totalLogs = g.logs.length
  return g.memberIds.map((id) => {
    const logs = g.logs.filter((l) => l.userId === id).length
    return { id, logs, pct: totalLogs ? Math.round((logs / totalLogs) * 100) : 0 }
  })
}

export type PStatus = 'Selesai' | 'Berjalan' | 'Terlambat'
export function projectStatus(p: Project, group?: Group | null): PStatus {
  const late = new Date(p.deadline).getTime() < Date.now()
  const groups = group ? [group] : p.groups
  if (p.groupsPublished && groups.length && groups.every((g) => g.grade?.published)) return 'Selesai'
  if (late && (!p.groupsPublished || !groups.length || groups.some((g) => !g.submission))) return 'Terlambat'
  return 'Berjalan'
}

export function calcTotal(scores: Record<string, number>, rubric: { id: string; weight: number }[]) {
  const t = rubric.reduce((a, r) => a + ((scores[r.id] ?? 0) * r.weight) / 100, 0)
  return Math.round(t * 10) / 10
}
export const fmtNum = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','))

export function downloadMock(name: string, url?: string) {
  const a = document.createElement('a')
  let revokeUrl: string | undefined
  if (url?.startsWith('data:')) {
    const [meta, b64] = url.split(',')
    const mime = meta.match(/data:(.*?);/)?.[1] ?? 'application/octet-stream'
    const bin = atob(b64 ?? '')
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    const blob = new Blob([bytes], { type: mime })
    revokeUrl = URL.createObjectURL(blob)
    a.href = revokeUrl
  } else if (url) {
    a.href = url
  } else {
    const blob = new Blob([`Berkas contoh: ${name}\nDibuat oleh prototipe SIPPEK.`], { type: 'text/plain' })
    revokeUrl = URL.createObjectURL(blob)
    a.href = revokeUrl
  }
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  if (revokeUrl) setTimeout(() => URL.revokeObjectURL(revokeUrl!), 10_000)
}

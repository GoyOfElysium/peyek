import { useEffect, useRef, useState } from 'react'
import { useClassCtx } from '../../lib/store'
import type { Group, Method, Project } from '../../lib/types'
import { Avatar, Badge, Btn, Card, Empty, Field, Icon, Input, ProgressBar } from '../../components/ui'
import { fmtDate } from '../../lib/utils'

const shuffle = <T,>(a: T[]) => {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
const deal = (ids: string[], total: number) => {
  const g: string[][] = Array.from({ length: total }, () => [])
  shuffle(ids).forEach((id, i) => g[i % total].push(id))
  return g
}

export default function Groups({ project }: { project: Project }) {
  const { isEval } = useClassCtx()
  const [wizard, setWizard] = useState(isEval && !project.groupsPublished)
  return (
    <div className="space-y-5">
      {isEval && (wizard ? (
        <Wizard project={project} onClose={() => setWizard(false)} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-dashed border-blue-mid bg-blue-soft/50 px-5 py-4">
          <div>
            <p className="text-[15px] font-bold text-navy">Setup Kelompok</p>
            <p className="text-[12.5px] text-muted">Metode saat ini: <b className="capitalize">{project.method === 'acak' ? 'Acak / Roulette' : project.method}</b>. Mengatur ulang akan menggantikan susunan anggota kelompok.</p>
          </div>
          <Btn variant="ghost" onClick={() => setWizard(true)}><Icon n="swap" s={15} /> Atur Ulang Kelompok</Btn>
        </div>
      ))}
      <ActiveGroups project={project} />
    </div>
  )
}

/* ---------------------------------------------------------------- Wizard */
function Wizard({ project, onClose }: { project: Project; onClose: () => void }) {
  const { klass, nameOf, publishGroups, toast } = useClassCtx()
  const peserta = klass.memberIds
  const [step, setStep] = useState(1)
  const [total, setTotal] = useState(project.groups.length || 4)
  const [max, setMax] = useState(project.maxMembers || 4)
  const [method, setMethod] = useState<Method>(project.method ?? 'acak')
  const [draft, setDraft] = useState<string[][]>([])
  const [leaders, setLeaders] = useState<Record<number, string>>({})
  const [sel, setSel] = useState<{ gi: number; uid: string } | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [ticker, setTicker] = useState('')
  const [spun, setSpun] = useState(false)
  const [err, setErr] = useState('')
  const timer = useRef<number>(0)
  useEffect(() => () => window.clearInterval(timer.current), [])

  const cap = total * max
  const assigned = new Set(draft.flat())
  const pool = peserta.filter((p) => !assigned.has(p))

  const next1 = () => {
    if (!Number.isInteger(total) || total < 1 || total > 20) return setErr('Jumlah kelompok harus antara 1 dan 20.')
    if (!Number.isInteger(max) || max < 2 || max > 6) return setErr('Maksimal anggota per kelompok harus antara 2 dan 6.')
    if (cap < peserta.length) return setErr(`Kapasitas ${total} Ã— ${max} = ${cap} belum cukup untuk ${peserta.length} peserta. Tambah kelompok atau anggota maksimal.`)
    setErr('')
    setDraft((d) => (d.length === total && d.every((g) => g.length <= max) ? d : Array.from({ length: total }, () => [])))
    setSpun(false)
    setStep(2)
  }
  const chooseMethod = (m: Method) => { setMethod(m); setSel(null); setErr('') }

  const place = (uid: string, to: number) => {
    setDraft((d) => {
      const r = d.map((g) => g.filter((x) => x !== uid))
      if (to >= 0) r[to] = [...r[to], uid]
      return r
    })
  }
  const tryMove = (uid: string, from: number, to: number) => {
    if (from === to) return
    if (to >= 0 && draft[to].length >= max) return toast(`Kelompok ${String(to + 1).padStart(2, '0')} sudah penuh (maks. ${max} anggota).`, 'error')
    place(uid, to)
    setSel(null)
  }
  const swap = (a: { gi: number; uid: string }, b: { gi: number; uid: string }) => {
    if (a.uid === b.uid) return setSel(null)
    setDraft((d) => {
      const r = d.map((g) => g.map((x) => (x === a.uid ? b.uid : x === b.uid ? a.uid : x)))
      return r
    })
    setSel(null)
    toast(`${nameOf(a.uid).split(' ')[0]} dan ${nameOf(b.uid).split(' ')[0]} bertukar kelompok.`, 'info')
  }
  const dropChip = (e: React.DragEvent, to: { gi: number; uid: string }) => {
    e.preventDefault(); e.stopPropagation()
    try { swap(JSON.parse(e.dataTransfer.getData('text/plain')), to) } catch { /* abaikan */ }
  }
  const dropGroup = (e: React.DragEvent, gi: number) => {
    e.preventDefault()
    try { const s = JSON.parse(e.dataTransfer.getData('text/plain')); tryMove(s.uid, s.gi, gi) } catch { /* abaikan */ }
  }

  const spin = () => {
    if (spinning) return
    setSpinning(true); setSel(null)
    timer.current = window.setInterval(() => {
      setTicker(nameOf(peserta[Math.floor(Math.random() * peserta.length)]))
      setDraft(deal(peserta, total))
    }, 90)
    window.setTimeout(() => {
      window.clearInterval(timer.current)
      setDraft(deal(peserta, total))
      setSpinning(false); setSpun(true); setTicker('')
      toast('Roulette selesai. Tukar atau pindahkan anggota bila perlu sebelum menyimpan.', 'info')
    }, 2200)
  }

  const next2 = () => {
    if (method !== 'mandiri') {
      if (pool.length) return setErr(`Masih ada ${pool.length} peserta yang belum ditempatkan.`)
      if (draft.some((g) => g.length === 0)) return setErr('Setiap kelompok harus memiliki minimal 1 anggota.')
    }
    setErr(''); setSel(null)
    setLeaders({})
    setStep(3)
  }
  const publish = () => {
    const groups = Array.from({ length: total }, (_, i) => {
      const m = method === 'mandiri' ? [] : draft[i] ?? []
      return { memberIds: m, leaderId: leaders[i] && m.includes(leaders[i]) ? leaders[i] : m[0] }
    })
    publishGroups(klass.id, project.id, { method, maxMembers: max, groups })
    onClose()
  }

  const steps = ['Atur jumlah', 'Metode pembagian', 'Tinjau & publikasikan']
  const chip = (gi: number, uid: string, draggable = true) => {
    const on = sel?.uid === uid
    return (
      <div key={uid} draggable={draggable && !spinning} onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify({ gi, uid }))} onDragOver={(e) => e.preventDefault()} onDrop={(e) => dropChip(e, { gi, uid })}
        onClick={(e) => { e.stopPropagation(); if (spinning) return; if (!sel) setSel({ gi, uid }); else swap(sel, { gi, uid }) }}
        className={`flex cursor-grab select-none items-center gap-2 rounded-lg border px-2 py-1.5 text-[12.5px] font-medium transition active:cursor-grabbing ${on ? 'border-blue bg-blue-soft text-blue ring-2 ring-blue/30' : 'border-line bg-white text-navy hover:border-blue-mid'} ${spinning ? 'animate-pulse' : ''}`}>
        <Icon n="grip" s={13} className="text-muted" /><span className="truncate">{nameOf(uid)}</span>
      </div>
    )
  }

  return (
    <Card className="!p-0 overflow-hidden border border-blue-mid/60">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-blue-soft px-6 py-4">
        <div>
          <h3 className="text-[18px] font-bold text-navy">Setup Kelompok</h3>
          <p className="text-[12.5px] text-muted">{peserta.length} peserta di kelas Â· selesaikan 3 langkah untuk memublikasikan kelompok</p>
        </div>
        {project.groupsPublished && <button onClick={onClose} className="text-[13px] font-semibold text-muted hover:text-danger">Batalkan pengaturan</button>}
      </div>
      <ol className="flex border-b border-line px-6 py-3">
        {steps.map((s, i) => {
          const n = i + 1
          const on = step === n, done = step > n
          return (
            <li key={s} className="flex flex-1 items-center gap-2.5 last:flex-none">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-green-deep text-white' : on ? 'bg-blue text-white' : 'bg-canvas text-muted'}`}>{done ? <Icon n="check" s={14} /> : n}</span>
              <span className={`hidden text-[13px] sm:block ${on ? 'font-bold text-navy' : 'text-muted'}`}>{s}</span>
              {n < 3 && <span className={`mx-1 h-px flex-1 ${done ? 'bg-green-deep' : 'bg-line'}`} />}
            </li>
          )
        })}
      </ol>

      <div className="p-6">
        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Jumlah kelompok" hint="1â€“20 kelompok">
              <Stepper value={total} min={1} max={20} onChange={setTotal} label="Jumlah kelompok" />
            </Field>
            <Field label="Maksimal anggota per kelompok" hint="Antara 2 dan 6 anggota">
              <Stepper value={max} min={2} max={6} onChange={setMax} label="Maksimal anggota" />
            </Field>
            <div className="sm:col-span-2 rounded-xl bg-blue-soft px-4 py-3 text-[13px] text-navy">
              Kapasitas total: <b>{cap}</b> tempat untuk <b>{peserta.length}</b> peserta{cap >= peserta.length ? ' â€” cukup.' : ' â€” belum cukup.'}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <div role="tablist" className="inline-flex flex-wrap gap-1 rounded-full bg-canvas p-1">
              {([['manual', 'Manual'], ['acak', 'Acak / Roulette'], ['mandiri', 'Mandiri']] as [Method, string][]).map(([m, l]) => (
                <button key={m} role="tab" aria-selected={method === m} onClick={() => chooseMethod(m)} className={`rounded-full px-4 py-1.5 text-[13px] font-semibold transition ${method === m ? 'bg-blue text-white shadow' : 'text-muted hover:text-navy'}`}>{l}</button>
              ))}
            </div>

            {method === 'manual' && (
              <div className="mt-4">
                <p className="mb-2 text-[13px] text-muted">Tempatkan setiap peserta ke kelompok melalui dropdown. Tersisa <b className="text-navy">{pool.length}</b> peserta belum ditempatkan.</p>
                <div className="grid max-h-[360px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {peserta.map((p) => {
                    const gi = draft.findIndex((g) => g.includes(p))
                    return (
                      <div key={p} className="flex items-center gap-2 rounded-xl border border-line bg-white p-2 pl-3">
                        <Avatar name={nameOf(p)} size={28} />
                        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-navy">{nameOf(p)}</span>
                        <select aria-label={`Kelompok untuk ${nameOf(p)}`} value={gi} onChange={(e) => place(p, Number(e.target.value))} className={`h-8 cursor-pointer rounded-lg border px-2 text-xs font-semibold outline-none focus:border-blue ${gi < 0 ? 'border-orange-soft bg-[#fff2df] text-[#9a5b00]' : 'border-line bg-blue-soft text-blue'}`}>
                          <option value={-1}>Belum ditempatkan</option>
                          {draft.map((g, i) => <option key={i} value={i} disabled={g.length >= max && gi !== i}>Kelompok {String(i + 1).padStart(2, '0')} ({g.length}/{max})</option>)}
                        </select>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {method === 'acak' && (
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-5 rounded-2xl bg-gradient-to-r from-blue-soft to-white p-4">
                  <div className="relative h-[84px] w-[84px] shrink-0">
                    <div className="h-full w-full rounded-full border-4 border-white shadow-lg" style={{ background: 'conic-gradient(#ff622e 0 25%, #09de3e 0 50%, #0060ff 0 75%, #aec6ff 0 100%)', animation: spinning ? 'spin-roulette 0.9s linear infinite' : 'none' }} />
                    <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" />
                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 border-x-[7px] border-t-[11px] border-x-transparent border-t-ink-2" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-bold text-navy">{spinning ? 'Mengacak pesertaâ€¦' : spun ? 'Hasil acak siap disesuaikan' : 'Bagikan peserta secara acak'}</p>
                    <p className="h-5 truncate text-[13px] text-blue">{spinning ? ticker : 'Seret anggota ke kelompok lain, atau klik dua anggota untuk bertukar tempat.'}</p>
                  </div>
                  <Btn variant="orange" size="lg" onClick={spin} disabled={spinning}><Icon n="shuffle" s={18} /> {spun ? 'Putar Ulang' : 'Putar Acak'}</Btn>
                </div>
                {(spun || spinning) && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {draft.map((g, gi) => (
                      <div key={gi} onDragOver={(e) => e.preventDefault()} onDrop={(e) => dropGroup(e, gi)} onClick={() => sel && !spinning && tryMove(sel.uid, sel.gi, gi)} className={`min-h-[108px] rounded-xl border p-2.5 transition ${sel && sel.gi !== gi ? 'border-dashed border-blue bg-blue-soft/50' : 'border-line bg-[#fafbfe]'}`}>
                        <p className="mb-2 flex items-center justify-between text-[12px] font-bold text-navy">Kelompok {String(gi + 1).padStart(2, '0')}<span className={`font-medium ${g.length >= max ? 'text-orange' : 'text-muted'}`}>{g.length}/{max}</span></p>
                        <div className="space-y-1.5">{g.map((u) => chip(gi, u))}</div>
                      </div>
                    ))}
                  </div>
                )}
                {spun && !spinning && <p className="mt-3 text-[12px] text-muted">Tips: pilih satu anggota lalu klik kelompok lain untuk memindahkannya.</p>}
              </div>
            )}

            {method === 'mandiri' && (
              <div className="mt-4 rounded-2xl border border-dashed border-blue-mid bg-blue-soft/40 p-5">
                <p className="text-[15px] font-bold text-navy">Anggota memilih kelompok sendiri</p>
                <p className="mt-1 text-[13px] text-muted">Setelah dipublikasikan, {total} kelompok kosong (maks. {max} anggota) akan tersedia. Setiap Anggota menekan tombol <b>Gabung Kelompok</b>; peserta pertama yang bergabung otomatis menjadi Ketua Kelompok.</p>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <Badge tone="blue" dot={false}>{method === 'acak' ? 'Acak / Roulette' : method === 'manual' ? 'Manual' : 'Mandiri'}</Badge>
              <span>{total} kelompok Â· maks. {max} anggota{method !== 'mandiri' && ` Â· ${peserta.length - pool.length} peserta ditempatkan`}</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: total }, (_, i) => {
                const m = method === 'mandiri' ? [] : draft[i] ?? []
                const lead = leaders[i] && m.includes(leaders[i]) ? leaders[i] : m[0]
                return (
                  <div key={i} className="rounded-xl border border-line bg-white p-3">
                    <p className="mb-2 text-[13px] font-bold text-navy">Kelompok {String(i + 1).padStart(2, '0')}</p>
                    {m.length === 0 ? <p className="text-[12px] text-muted">{method === 'mandiri' ? 'Menunggu anggota bergabung' : 'Kosong'}</p> : (
                      <ul className="space-y-1">
                        {m.map((u) => (
                          <li key={u} className="flex items-center gap-2 text-[12.5px] text-ink-2">
                            <button type="button" aria-label={`Jadikan ${nameOf(u)} ketua`} title="Jadikan Ketua" onClick={() => setLeaders((l) => ({ ...l, [i]: u }))} className={lead === u ? 'text-[#f5a300]' : 'text-line hover:text-[#f5a300]'}><Icon n="star" s={14} fill /></button>
                            <span className="truncate">{nameOf(u)}</span>
                            {lead === u && <span className="ml-auto rounded bg-blue-soft px-1.5 text-[10px] font-bold text-blue">Ketua</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })}
            </div>
            {project.groupsPublished && <p className="mt-3 rounded-lg bg-[#fff2df] px-3 py-2 text-[12.5px] text-[#9a5b00]">Kelompok sudah pernah dipublikasikan. Susunan anggota akan diganti; topik, logbook, dan nilai yang ada tetap dipertahankan per nomor kelompok.</p>}
          </div>
        )}

        {err && <p role="alert" className="mt-4 rounded-lg bg-[#fdebe9] px-3 py-2 text-[13px] font-medium text-danger">{err}</p>}

        <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
          <Btn variant="ghost" onClick={() => { setErr(''); step === 1 ? onClose() : setStep(step - 1) }} disabled={spinning}>{step === 1 ? 'Batal' : 'Kembali'}</Btn>
          {step === 1 && <Btn onClick={next1}>Lanjut</Btn>}
          {step === 2 && <Btn onClick={next2} disabled={spinning || (method === 'acak' && !spun)}>Lanjut</Btn>}
          {step === 3 && <Btn variant="green" size="lg" onClick={publish}><Icon n="check" s={16} /> Publikasikan</Btn>}
        </div>
      </div>
    </Card>
  )
}

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label={`Kurangi ${label}`} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className="h-11 w-11 rounded-[9px] border border-line bg-white text-lg font-bold text-blue transition hover:border-blue disabled:opacity-40">âˆ’</button>
      <Input aria-label={label} type="number" value={value} min={min} max={max} onChange={(e) => onChange(Number(e.target.value))} className="text-center text-lg font-bold" />
      <button type="button" aria-label={`Tambah ${label}`} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="h-11 w-11 rounded-[9px] border border-line bg-white text-lg font-bold text-blue transition hover:border-blue disabled:opacity-40">+</button>
    </div>
  )
}

/* ---------------------------------------------------------------- Kelompok aktif */
function ActiveGroups({ project }: { project: Project }) {
  const { klass, isEval, user, nameOf, joinGroup, leaveGroup, toast } = useClassCtx()
  void klass
  if (!project.groupsPublished)
    return <Empty title="Kelompok belum dipublikasikan" text={isEval ? 'Gunakan wizard Setup Kelompok di atas untuk membuat dan memublikasikan kelompok.' : 'Evaluator belum memublikasikan kelompok untuk project ini.'} />
  const mine = project.groups.find((g) => g.memberIds.includes(user!.id))
  const mandiri = project.method === 'mandiri'
  const join = (g: Group) => { const r = joinGroup(klass.id, project.id, g.id); if (!r.ok) toast(r.error!, 'error') }
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-[19px] font-bold text-navy">Kelompok Aktif</h3>
          <p className="text-[12.5px] text-muted">{project.groups.length} kelompok Â· maks. {project.maxMembers} anggota{mandiri && ' Â· pembagian mandiri'}</p>
        </div>
        {!isEval && !mine && <Badge tone="yellow">{mandiri ? 'Pilih kelompok Anda' : 'Anda belum mendapat kelompok'}</Badge>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {project.groups.map((g) => {
          const you = mine?.id === g.id
          const full = g.memberIds.length >= project.maxMembers
          return (
            <article key={g.id} className={`anim-pop rounded-[18px] border bg-white p-4 ${you ? 'border-blue shadow-[0_0_0_3px_rgba(0,96,255,0.12)]' : 'border-line'}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-[16px] font-bold text-navy">{g.name}</h4>
                  <p className="text-[12px] text-muted">{g.memberIds.length}/{project.maxMembers} anggota</p>
                </div>
                {you ? <Badge tone="blue" dot={false}>Kelompok Anda</Badge> : full ? <Badge tone="gray" dot={false}>Penuh</Badge> : null}
              </div>
              <ul className="mt-3 space-y-1.5">
                {g.memberIds.length === 0 && <li className="rounded-lg bg-canvas px-3 py-2 text-[12px] text-muted">Belum ada anggota</li>}
                {g.memberIds.map((m) => (
                  <li key={m} className="flex items-center gap-2 text-[13px]">
                    <Avatar name={nameOf(m)} size={26} />
                    <span className={`truncate ${m === user!.id ? 'font-bold' : 'font-medium'} text-navy`}>{nameOf(m)}</span>
                    {g.leaderId === m && <span className="ml-auto rounded bg-blue-soft px-1.5 py-0.5 text-[10px] font-bold text-blue">Ketua</span>}
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {!isEval && mandiri && !mine && !full && <Btn size="sm" onClick={() => join(g)}>Gabung Kelompok</Btn>}
                {!isEval && mandiri && you && !g.submission && <Btn size="sm" variant="danger" onClick={() => leaveGroup(klass.id, project.id, g.id)}>Keluar</Btn>}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}


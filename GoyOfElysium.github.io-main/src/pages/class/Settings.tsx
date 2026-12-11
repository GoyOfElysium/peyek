import { useEffect, useState } from 'react'
import { useClassCtx } from '../../lib/store'
import { Btn, Card, Confirm, Field, Icon, Input, Select } from '../../components/ui'

export default function Settings() {
  const { klass, nameOf, state, updateClass, toggleLock, resetCode, setArchived, toast, navigate } = useClassCtx()
  const [name, setName] = useState(klass.name)
  const [teacher, setTeacher] = useState(nameOf(klass.teacherId))
  const [sem, setSem] = useState(klass.semester)
  const [err, setErr] = useState<{ name?: string; teacher?: string }>({})
  const [confirm, setConfirm] = useState<'reset' | 'archive' | null>(null)
  useEffect(() => { setName(klass.name); setTeacher(nameOf(klass.teacherId)); setSem(klass.semester) }, [klass.id]) // eslint-disable-line
  const dirty = name !== klass.name || teacher !== nameOf(klass.teacherId) || sem !== klass.semester

  const save = () => {
    const e: typeof err = {}
    if (!name.trim()) e.name = 'Nama kelas wajib diisi.'
    if (!teacher.trim()) e.teacher = 'Nama pengajar wajib diisi.'
    setErr(e)
    if (Object.keys(e).length) return
    updateClass(klass.id, { name, teacherName: teacher, semester: sem })
  }
  const copy = () => { navigator.clipboard?.writeText(klass.code).catch(() => {}); toast(`Kode ${klass.code} disalin ke papan klip.`) }

  return (
    <div>
      <div className="rounded-[20px] bg-blue/40 px-6 py-5">
        <p className="text-[11px] font-bold tracking-wider text-navy">PENGATURAN PENGAJAR</p>
        <h2 className="text-[30px] font-bold leading-tight text-navy">{klass.name}</h2>
        <p className="mt-1 text-[15px] text-navy">{nameOf(klass.teacherId)}</p>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="!p-6">
          <h3 className="text-[20px] font-bold text-navy">Edit kelas</h3>
          <p className="mt-0.5 text-[13px] text-muted">Kelola informasi kelas yang dilihat oleh siswa.</p>
          <form onSubmit={(e) => { e.preventDefault(); save() }} className="mt-5 space-y-4">
            <Field label="Nama kelas" error={err.name}><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Nama pengajar" error={err.teacher}><Input value={teacher} onChange={(e) => setTeacher(e.target.value)} /></Field>
            <Field label="Folder / semester">
              <Select value={sem} onChange={(e) => setSem(e.target.value)}>{state.folders.map((f) => <option key={f}>{f}</option>)}</Select>
            </Field>
            <div className="flex items-center justify-between pt-2">
              <Btn type="button" variant="ghost" disabled={!dirty} onClick={() => { setName(klass.name); setTeacher(nameOf(klass.teacherId)); setSem(klass.semester); setErr({}) }}>Batal</Btn>
              <Btn type="submit" disabled={!dirty} className="min-w-[200px]">Simpan perubahan</Btn>
            </div>
          </form>
        </Card>
        <div className="space-y-4">
          <Card className="!p-6">
            <h3 className="text-[20px] font-bold text-navy">Kode undangan</h3>
            <p className="mt-0.5 text-[13px] text-muted">Bagikan kode ini agar siswa dapat bergabung ke kelas.</p>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-blue-soft p-2 pl-4">
              <span className="text-[20px] font-bold tracking-wider text-navy">{klass.code}</span>
              <Btn onClick={copy} size="sm"><Icon n="copy" s={14} /> Salin</Btn>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
              <div className="flex items-center gap-2 text-[13px] text-navy"><Icon n="lock" s={15} className={klass.locked ? 'text-orange' : 'text-muted'} /><span><b>{klass.locked ? 'Kode terkunci' : 'Kode terbuka'}</b><span className="block text-[11px] text-muted">{klass.locked ? 'Peserta baru tidak dapat bergabung.' : 'Peserta dapat bergabung dengan kode.'}</span></span></div>
              <button role="switch" aria-checked={klass.locked} aria-label="Kunci kode kelas" onClick={() => toggleLock(klass.id)} className={`relative h-6 w-11 shrink-0 rounded-full transition ${klass.locked ? 'bg-orange' : 'bg-line'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${klass.locked ? 'left-[22px]' : 'left-0.5'}`} /></button>
            </div>
            <Btn variant="ghost" className="mt-3 w-full" onClick={() => setConfirm('reset')}><Icon n="shuffle" s={15} /> Atur ulang kode</Btn>
          </Card>
          <Card className="!p-6">
            <h3 className="text-[20px] font-bold text-navy">Arsip kelas</h3>
            <p className="mt-0.5 text-[13px] text-muted">Kelas yang diarsipkan tidak lagi aktif. Materi dan nilai tetap tersimpan.</p>
            {klass.archived ? (
              <Btn variant="soft" className="mt-4 w-full" onClick={() => setArchived(klass.id, false)}>Aktifkan kembali kelas</Btn>
            ) : (
              <Btn variant="soft" className="mt-4 w-full" onClick={() => setConfirm('archive')}>Arsipkan kelas</Btn>
            )}
          </Card>
        </div>
      </div>
      <Confirm open={confirm === 'reset'} title="Atur ulang kode kelas?" text="Kode lama tidak dapat dipakai lagi. Peserta yang sudah bergabung tidak terpengaruh." confirmLabel="Atur ulang" onConfirm={() => resetCode(klass.id)} onClose={() => setConfirm(null)} />
      <Confirm open={confirm === 'archive'} danger title="Arsipkan kelas ini?" text="Kelas akan ditandai Diarsipkan: pembuatan project dan anggota baru dinonaktifkan. Anda dapat mengaktifkannya kembali kapan saja." confirmLabel="Arsipkan" onConfirm={() => { setArchived(klass.id, true); navigate({ page: 'home' }) }} onClose={() => setConfirm(null)} />
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import type { Klass } from '../lib/types'
import { Btn, Field, Icon, Input, Modal, Select } from './ui'

export function CreateClassModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, user, createClass, navigate, toast } = useStore()
  const [name, setName] = useState('')
  const [sem, setSem] = useState(state.folders[0] ?? 'Semester 5')
  const [err, setErr] = useState('')
  const [made, setMade] = useState<Klass | null>(null)
  useEffect(() => {
    if (open) { setName(''); setErr(''); setMade(null); setSem(state.folders[0] ?? 'Semester 5') }
  }, [open]) // eslint-disable-line
  const submit = () => {
    if (name.trim().length < 3) return setErr('Nama kelas minimal 3 karakter.')
    setMade(createClass(name.trim(), sem))
  }
  return (
    <Modal open={open} onClose={onClose} title={made ? 'Kelas berhasil dibuat' : 'Buat Kelas Baru'} subtitle={made ? undefined : `Anda akan menjadi Evaluator kelas ini (${user?.name}).`} width={460}>
      {made ? (
        <div className="text-center">
          <p className="text-sm text-muted">Bagikan kode kelas ini kepada peserta agar mereka dapat bergabung.</p>
          <div className="mx-auto mt-4 flex w-fit items-center gap-3 rounded-2xl bg-blue-soft px-6 py-4">
            <span className="text-4xl font-black tracking-[0.22em] text-navy">{made.code}</span>
            <button aria-label="Salin kode" onClick={() => { navigator.clipboard?.writeText(made.code); toast('Kode kelas disalin ke papan klip.') }} className="rounded-lg p-2 text-blue hover:bg-white"><Icon n="copy" /></button>
          </div>
          <p className="mt-3 text-xs text-muted">6 karakter acak (huruf dan angka) · Peran Anda: <b className="text-blue">Evaluator</b></p>
          <div className="mt-6 flex justify-center gap-2">
            <Btn variant="ghost" onClick={onClose}>Tutup</Btn>
            <Btn onClick={() => { navigate({ page: 'class', classId: made.id, tab: 'beranda', projectId: undefined }); onClose() }}>Buka Kelas</Btn>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); submit() }} className="space-y-4">
          <Field label="Nama kelas" required error={err}>
            <Input autoFocus value={name} onChange={(e) => { setName(e.target.value); setErr('') }} placeholder="Contoh: Manajemen Proyek TI" />
          </Field>
          <Field label="Folder / semester">
            <Select value={sem} onChange={(e) => setSem(e.target.value)}>
              {state.folders.map((f) => <option key={f}>{f}</option>)}
            </Select>
          </Field>
          <p className="rounded-xl bg-blue-soft px-3 py-2 text-xs text-muted">Kode kelas 6 karakter akan dibuat otomatis setelah kelas disimpan.</p>
          <div className="flex justify-end gap-2 pt-1">
            <Btn type="button" variant="ghost" onClick={onClose}>Batal</Btn>
            <Btn type="submit" variant="green">Buat Kelas</Btn>
          </div>
        </form>
      )}
    </Modal>
  )
}

export function JoinClassModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { joinClass, navigate } = useStore()
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => { if (open) { setCode(''); setErr('') } }, [open])
  const submit = () => {
    if (!code.trim()) return setErr('Kode kelas wajib diisi.')
    const r = joinClass(code)
    if (!r.ok) return setErr(r.error!)
    onClose()
    navigate({ page: 'class', classId: r.klass!.id, tab: 'beranda', projectId: undefined })
  }
  return (
    <Modal open={open} onClose={onClose} title="Gabung Ke Kelas" subtitle="Masukkan kode 6 karakter dari evaluator. Anda akan bergabung sebagai Anggota." width={440}>
      <form onSubmit={(e) => { e.preventDefault(); submit() }} className="space-y-4">
        <Field label="Kode kelas" required error={err} hint="Contoh: 177013 atau AR5X21">
          <Input autoFocus value={code} maxLength={6} onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')); setErr('') }} placeholder="______" className="text-center text-2xl font-black tracking-[0.4em]" style={{ height: 56 }} />
        </Field>
        <div className="flex justify-end gap-2">
          <Btn type="button" variant="ghost" onClick={onClose}>Batal</Btn>
          <Btn type="submit" variant="orange">Gabung Kelas</Btn>
        </div>
      </form>
    </Modal>
  )
}

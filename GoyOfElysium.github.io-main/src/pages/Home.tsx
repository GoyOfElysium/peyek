import { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { projectStatus } from '../lib/utils'
import { Icon, Btn, Input, Modal, Field } from '../components/ui'
import { Avatar, Logo, NotifBell } from '../components/Shell'
import { CreateClassModal, JoinClassModal } from '../components/ClassModals'

export default function Home() {
  const { user, myClasses, roleIn, state, navigate, addFolder, setClassFolder } = useStore()
  const folderOf = (k: { id: string; semester: string }) => state.classFolders[`${user!.id}:${k.id}`] ?? k.semester
  const [create, setCreate] = useState(false)
  const [join, setJoin] = useState(false)
  const [filter, setFilter] = useState('Semua Kelas')
  const [folderModal, setFolderModal] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [folderErr, setFolderErr] = useState('')

  const list = myClasses.filter((k) => filter === 'Semua Kelas' || folderOf(k) === filter)
  const folders = ['Semua Kelas', ...state.folders]

  const addF = () => {
    const r = addFolder(folderName)
    if (!r.ok) return setFolderErr(r.error!)
    setFolderModal(false); setFolderName(''); setFolderErr('')
  }

  return (
    <div className="min-h-screen bg-canvas">
      <div className="bg-gradient-to-b from-white from-45% to-[#ffc5a8]">
        <div className="mx-auto max-w-[1000px] px-5 pb-12 pt-6 sm:px-8">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar name={user!.name} size={40} tone="mid" />
              <span className="text-[15px] font-semibold text-ink">{user!.name.split(' ')[0]}</span>
            </div>
            <NotifBell />
          </header>
          <div className="mt-8 flex flex-col items-start gap-8 md:mt-12 md:flex-row md:items-center md:justify-between">
            <Logo className="w-[240px] sm:w-[287px]" />
            <div className="flex gap-4">
              <button onClick={() => setCreate(true)} className="group relative h-[150px] w-[160px] overflow-hidden rounded-[20px] bg-gradient-to-b from-green to-[#00a82a] p-3.5 text-left shadow-md transition hover:-translate-y-1 hover:shadow-xl sm:h-[150px] sm:w-[160px]">
                <img src="/assets/people-orange.svg" alt="" className="pointer-events-none absolute inset-0 size-full" />
                <span className="relative block max-w-[110px] text-[19px] font-black leading-[1.05] text-white">Buat Kelas Baru</span>
              </button>
              <button onClick={() => setJoin(true)} className="group relative h-[150px] w-[160px] overflow-hidden rounded-[20px] bg-gradient-to-b from-orange to-[#b32c00] p-3.5 text-left shadow-md transition hover:-translate-y-1 hover:shadow-xl">
                <img src="/assets/people-green.svg" alt="" className="pointer-events-none absolute inset-0 size-full" />
                <span className="relative block max-w-[110px] text-[19px] font-black leading-[1.05] text-white">Gabung Ke Kelas</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1000px] px-5 pb-16 pt-5 sm:px-8">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-medium text-black">Kelas</h2>
          <button onClick={() => setFilter('Semua Kelas')} className="flex items-center gap-2 text-sm text-ink hover:text-blue">
            <Icon n="users" s={16} /> Semua Kelas <Icon n="right" s={14} />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {folders.map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`h-[32px] rounded-full border px-4 text-[13px] font-medium transition ${filter === f ? 'border-orange bg-orange text-white shadow-sm' : 'border-orange bg-canvas text-black hover:bg-orange/10'}`}>
              {f}
            </button>
          ))}
          <button onClick={() => setFolderModal(true)} className="flex h-[32px] items-center gap-6 rounded-full border border-[#aaa] px-4 text-[13px] text-[#999] transition hover:border-orange hover:text-orange">
            Folder Kelas Baru <Icon n="plus" s={14} />
          </button>
        </div>

        {list.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-blue-mid bg-white/60 px-6 py-14 text-center">
            <p className="text-lg font-bold text-navy">Belum ada kelas di folder ini</p>
            <p className="mt-1 text-sm text-muted">Buat kelas baru sebagai evaluator atau gabung dengan kode dari evaluator.</p>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((k, i) => {
              const evalr = roleIn(k) === 'evaluator'
              const focus = k.projects.find((p) => projectStatus(p) !== 'Selesai') ?? k.projects[0]
              const groups = Math.max(...k.projects.map((p) => p.groups.length), 0)
              return (
                <div key={k.id} style={{ animationDelay: `${i * 40}ms` }} className={`anim-pop group relative rounded-[14px] border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${evalr ? 'border-blue' : 'border-[#0aa83a]'}`}>
                  <button onClick={() => navigate({ page: 'class', classId: k.id, tab: 'beranda', projectId: undefined })} className="block w-full overflow-hidden rounded-[14px] text-left">
                    <div className={`flex items-center justify-between border-b px-4 py-2.5 ${evalr ? 'border-blue bg-blue-mid text-blue' : 'border-[#0aa83a] bg-[#b3ffc3] text-[#00a82a]'}`}>
                      <span className="text-[17px] font-bold">{evalr ? 'Evaluator' : 'Member'}</span>
                      {k.archived && <span className="mr-8 rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-bold">Diarsipkan</span>}
                    </div>
                    <div className="p-4 pb-4">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-muted">{k.name}</p>
                      <p className="mt-0.5 line-clamp-2 min-h-[2.5em] text-[17px] font-bold uppercase leading-tight text-[#6c7a96]">{focus ? focus.title : 'Belum ada project'}</p>
                      <div className="mt-6 flex items-center justify-between text-[10px] font-bold text-muted">
                        <span>{groups} Kelompok</span>
                        <span className="flex items-center gap-1 rounded-full bg-canvas px-2 py-0.5"><Icon n="folder" s={10} />{folderOf(k)}</span>
                      </div>
                    </div>
                  </button>
                  <FolderMenu current={folderOf(k)} folders={state.folders} isDefault={!state.classFolders[`${user!.id}:${k.id}`]} onPick={(f) => setClassFolder(k.id, f)} tone={evalr ? 'blue' : 'green'} />
                </div>
              )
            })}
          </div>
        )}
      </main>

      <CreateClassModal open={create} onClose={() => setCreate(false)} />
      <JoinClassModal open={join} onClose={() => setJoin(false)} />
      <Modal open={folderModal} onClose={() => setFolderModal(false)} title="Folder Kelas Baru" width={400}>
        <form onSubmit={(e) => { e.preventDefault(); addF() }} className="space-y-4">
          <Field label="Nama folder" required error={folderErr}>
            <Input autoFocus value={folderName} onChange={(e) => { setFolderName(e.target.value); setFolderErr('') }} placeholder="Contoh: Semester 6" />
          </Field>
          <div className="flex justify-end gap-2">
            <Btn type="button" variant="ghost" onClick={() => setFolderModal(false)}>Batal</Btn>
            <Btn type="submit">Tambah Folder</Btn>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function FolderMenu({ current, folders, isDefault, onPick, tone }: { current: string; folders: string[]; isDefault: boolean; onPick: (f: string | null) => void; tone: 'blue' | 'green' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  return (
    <div ref={ref} className="absolute right-2 top-1.5 z-10">
      <button onClick={() => setOpen((o) => !o)} aria-label="Pindahkan ke folder" aria-expanded={open} title="Masukkan ke folder" className={`flex h-7 w-7 items-center justify-center rounded-full bg-white/80 transition hover:bg-white ${tone === 'blue' ? 'text-blue' : 'text-[#00a82a]'}`}>
        <Icon n="folder" s={14} />
      </button>
      {open && (
        <div className="anim-pop absolute right-0 top-9 w-52 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-xl">
          <p className="px-3 pb-1 pt-2 text-[10px] font-bold tracking-wider text-muted">MASUKKAN KE FOLDER</p>
          {folders.map((f) => (
            <button key={f} onClick={() => { onPick(f); setOpen(false) }} className="flex w-full items-center justify-between px-3 py-2 text-left text-[13px] text-ink-2 hover:bg-blue-soft">
              {f}{current === f && <Icon n="check" s={14} className="text-blue" />}
            </button>
          ))}
          {!isDefault && <button onClick={() => { onPick(null); setOpen(false) }} className="w-full border-t border-line px-3 py-2 text-left text-[12px] font-medium text-muted hover:bg-canvas">Kembalikan ke folder bawaan</button>}
        </div>
      )}
    </div>
  )
}

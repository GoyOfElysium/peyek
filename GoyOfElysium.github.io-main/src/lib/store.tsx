import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type {
  Announcement, FileRef, Group, Klass, LogEntry, Method, Nav, Notif, Project, Rubric,
  User, Kind, Role,
} from './types'
import { DEFAULT_RUBRIC, DARREN, WARGI, seedClasses, seedNotifs, seedUsers } from './data'
import { MAX_FILE, calcTotal, genCode, todayStr, uid } from './utils'
import { supabase } from './supabase'

interface State {
  users: User[]
  currentUserId: string | null
  classes: Klass[]
  notifs: Notif[]
  folders: string[]
  classFolders: Record<string, string>
  nav: Nav
}
export interface ToastItem {
  id: string
  msg: string
  kind: 'success' | 'error' | 'info'
}
type Res = { ok: boolean; error?: string }
const ok: Res = { ok: true }
const fail = (error: string): Res => ({ ok: false, error })

interface Store {
  state: State
  user: User | null
  userOf: (id: string) => User | undefined
  nameOf: (id: string) => string
  myClasses: Klass[]
  roleIn: (k: Klass) => Role
  toasts: ToastItem[]
  toast: (msg: string, kind?: ToastItem['kind']) => void
  dismissToast: (id: string) => void
  navigate: (n: Partial<Nav>) => void
  login: (email: string, pw: string) => Promise<Res>
  loginAs: (id: string) => void
  register: (email: string, pw: string) => Promise<Res>
  resetPassword: (email: string, pw: string) => Promise<Res>
  logout: () => void
  switchUser: (id: string) => void
  createClass: (name: string, semester: string) => Klass
  joinClass: (code: string) => Res & { klass?: Klass }
  addFolder: (name: string) => Res
  setClassFolder: (classId: string, folder: string | null) => void
  postAnnouncement: (classId: string, a: { kind: Kind; text: string; deadline?: string; file?: FileRef }) => Res
  createProject: (classId: string, p: { title: string; description: string; deadline: string; rubric: Rubric[]; attachments: FileRef[] }) => Res
  updateClass: (classId: string, patch: Partial<Pick<Klass, 'name' | 'semester'>> & { teacherName?: string }) => Res
  toggleLock: (classId: string) => void
  resetCode: (classId: string) => void
  setArchived: (classId: string, v: boolean) => void
  removeMember: (classId: string, userId: string) => void
  publishGroups: (classId: string, projectId: string, cfg: { method: Method; maxMembers: number; groups: { memberIds: string[]; leaderId?: string }[] }) => void
  joinGroup: (classId: string, projectId: string, groupId: string) => Res
  leaveGroup: (classId: string, projectId: string, groupId: string) => void
  addLog: (classId: string, projectId: string, groupId: string, l: { date: string; text: string; attachment?: LogEntry['attachment'] }) => Res
  addComment: (classId: string, projectId: string, groupId: string, logId: string, text: string) => Res
  submitDeliverable: (classId: string, projectId: string, groupId: string, s: { kind: 'file' | 'link'; name: string; url?: string; size?: number }) => Res
  saveGrade: (classId: string, projectId: string, groupId: string, scores: Record<string, number>, feedback: string, publish: boolean) => Res
  readNotifs: () => void
  refreshData: () => Promise<void>
}

const Ctx = createContext<Store>(null!)
export const useStore = () => useContext(Ctx)

const NAV_STORAGE_KEY = 'peyek_nav_state'
const READ_NOTIFS_KEY = 'peyek_read_notifs'

const loadReadNotifIds = (): Set<string> => {
  try {
    const raw = window.localStorage.getItem(READ_NOTIFS_KEY)
    if (!raw) return new Set()
    return new Set(JSON.parse(raw) as string[])
  } catch {
    return new Set()
  }
}

const saveReadNotifIds = (ids: Set<string>) => {
  try {
    window.localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(Array.from(ids)))
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}

const mergeNotifsFromClasses = (existing: Notif[], classes: Klass[]): Notif[] => {
  const readIds = loadReadNotifIds()
  const map = new Map<string, Notif>()
  for (const n of existing) {
    map.set(n.id, { ...n, read: n.read || readIds.has(n.id) })
  }
  for (const k of classes) {
    for (const n of k.notifs ?? []) {
      const prev = map.get(n.id)
      map.set(n.id, { ...n, read: n.read || Boolean(prev?.read) || readIds.has(n.id) })
    }
  }
  return Array.from(map.values()).sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
}

const loadSavedNav = (fallback: Nav): Nav => {
  try {
    const raw = window.sessionStorage.getItem(NAV_STORAGE_KEY)
    if (!raw) return fallback
    return { ...fallback, ...(JSON.parse(raw) as Partial<Nav>) }
  } catch {
    return fallback
  }
}

const saveNav = (nav: Nav) => {
  try {
    window.sessionStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(nav))
  } catch {
    // Abaikan jika sessionStorage tidak tersedia
  }
}

const saveClassToDb = (k: Klass) => {
  supabase
    .from('classes')
    .upsert({ id: k.id, code: k.code, data: k, updated_at: new Date().toISOString() })
    .then(({ error }) => {
      if (error) console.error('Gagal simpan kelas ke Supabase:', error)
    })
}

const saveProfileToDb = (id: string, name: string, email: string) => {
  supabase
    .from('profiles')
    .upsert({ id, name, email })
    .then(({ error }) => {
      if (error) console.error('Gagal simpan profil ke Supabase:', error)
    })
}

const saveNotifsToDb = (items: Notif[]) => {
  if (!items.length) return
  supabase
    .from('notifications')
    .upsert(
      items.map((n) => ({
        id: n.id,
        user_id: n.userId,
        text: n.text,
        at: n.at,
        read: n.read,
      })),
    )
    .then(({ error }) => {
      if (error) console.error('Gagal simpan notifikasi ke Supabase:', error)
    })
}

const markNotifsReadInDb = (userId: string) => {
  supabase
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false)
    .then(({ error }) => {
      if (error) console.error('Gagal perbarui status notifikasi di Supabase:', error)
    })
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => ({
    users: seedUsers(),
    currentUserId: null,
    classes: seedClasses(),
    notifs: seedNotifs(),
    folders: ['Semester 5', 'Semester 4'],
    classFolders: {},
    nav: loadSavedNav({ page: 'auth', authView: 'login', tab: 'beranda', ptab: 'ringkasan' }),
  }))
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const ref = useRef(state)
  ref.current = state

  const loadFromDb = useCallback(async () => {
    const [{ data: dbClasses }, { data: dbProfiles }, { data: dbNotifs }] = await Promise.all([
      supabase.from('classes').select('data'),
      supabase.from('profiles').select('id, name, email'),
      supabase.from('notifications').select('id, user_id, text, at, read').order('at', { ascending: false }),
    ])
    setState((s) => {
      let nextUsers = s.users
      if (dbProfiles?.length) {
        const map = new Map(s.users.map((u) => [u.id, u]))
        for (const p of dbProfiles) {
          if (!map.has(p.id)) map.set(p.id, { id: p.id, name: p.name, email: p.email, password: '' })
        }
        nextUsers = Array.from(map.values())
      }
      let nextClasses = s.classes
      if (dbClasses?.length) {
        const map = new Map(s.classes.map((c) => [c.id, c]))
        for (const row of dbClasses) {
          const k = row.data as Klass
          if (k?.id) map.set(k.id, k)
        }
        nextClasses = Array.from(map.values())
      }
      let nextNotifs = s.notifs
      if (dbNotifs?.length) {
        const map = new Map(s.notifs.map((n) => [n.id, n]))
        for (const row of dbNotifs) {
          map.set(row.id, {
            id: row.id,
            userId: row.user_id,
            text: row.text,
            at: row.at,
            read: row.read,
          })
        }
        nextNotifs = Array.from(map.values())
      }
      nextNotifs = mergeNotifsFromClasses(nextNotifs, nextClasses)
      return { ...s, users: nextUsers, classes: nextClasses, notifs: nextNotifs }
    })
  }, [])

  useEffect(() => {
    const syncUser = (sbUser: { id: string; email?: string } | null) => {
      if (!sbUser) return
      const email = sbUser.email ?? ''
      const local = email.split('@')[0].replace(/[._-]+/g, ' ')
      const name = local.replace(/\b\w/g, (c) => c.toUpperCase()) || 'Pengguna'
      saveProfileToDb(sbUser.id, name, email)
      setState((s) => {
        const exists = s.users.some((u) => u.id === sbUser.id)
        const users = exists ? s.users : [...s.users, { id: sbUser.id, name, email, password: '' }]
        const nextNav =
          s.nav.page === 'auth'
            ? s.nav.classId
              ? { ...s.nav, page: 'class' as const }
              : { ...s.nav, page: 'home' as const }
            : s.nav
        saveNav(nextNav)
        return {
          ...s,
          users,
          currentUserId: sbUser.id,
          nav: nextNav,
        }
      })
    }

    loadFromDb()
    const onFocus = () => loadFromDb()
    window.addEventListener('focus', onFocus)
    supabase.auth.getSession().then(({ data }) => syncUser(data.session?.user ?? null))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        syncUser(session.user)
        loadFromDb()
      }
    })
    return () => {
      window.removeEventListener('focus', onFocus)
      listener.subscription.unsubscribe()
    }
  }, [loadFromDb])

  const toast = useCallback((msg: string, kind: ToastItem['kind'] = 'success') => {
    const id = uid('t')
    setToasts((t) => [...t, { id, msg, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600)
  }, [])
  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const set = (fn: (s: State) => State) => setState((s) => fn(s))
  const cur = () => ref.current.currentUserId!
  const nameOf = (id: string) => ref.current.users.find((u) => u.id === id)?.name ?? 'Pengguna'
  const getClass = (id: string) => ref.current.classes.find((c) => c.id === id)!
  const getProject = (cid: string, pid: string) => getClass(cid).projects.find((p) => p.id === pid)!

  const patchClass = (cid: string, fn: (k: Klass) => Klass) =>
    set((s) => ({
      ...s,
      classes: s.classes.map((k) => {
        if (k.id !== cid) return k
        const updated = fn(k)
        saveClassToDb(updated)
        return updated
      }),
    }))
  const patchProject = (cid: string, pid: string, fn: (p: Project) => Project) =>
    patchClass(cid, (k) => ({ ...k, projects: k.projects.map((p) => (p.id === pid ? fn(p) : p)) }))
  const patchGroup = (cid: string, pid: string, gid: string, fn: (g: Group) => Group) =>
    patchProject(cid, pid, (p) => ({ ...p, groups: p.groups.map((g) => (g.id === gid ? fn(g) : g)) }))
  const notify = (userIds: string[], text: string, classId?: string) => {
    const at = new Date().toISOString()
    const items: Notif[] = [...new Set(userIds)]
      .filter((u) => u !== ref.current.currentUserId)
      .map((u) => ({ id: uid('n'), userId: u, text, at, read: false }))
    if (items.length) {
      saveNotifsToDb(items)
      if (classId) {
        patchClass(classId, (k) => ({ ...k, notifs: [...items, ...(k.notifs ?? [])] }))
      }
      set((s) => ({ ...s, notifs: [...items, ...s.notifs] }))
    }
  }

  const value: Store = {
    state,
    user: state.users.find((u) => u.id === state.currentUserId) ?? null,
    userOf: (id) => state.users.find((u) => u.id === id),
    nameOf: (id) => state.users.find((u) => u.id === id)?.name ?? 'Pengguna',
    myClasses: state.currentUserId
      ? state.classes.filter((k) => k.evaluatorIds.includes(state.currentUserId!) || k.memberIds.includes(state.currentUserId!))
      : [],
    roleIn: (k) => (state.currentUserId && k.evaluatorIds.includes(state.currentUserId) ? 'evaluator' : 'anggota'),
    toasts,
    toast,
    dismissToast,

    navigate: (n) =>
      set((s) => {
        const nextNav = { ...s.nav, ...n }
        saveNav(nextNav)
        return { ...s, nav: nextNav }
      }),

    login: async (email, pw) => {
      const cleanEmail = email.trim().toLowerCase()
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password: pw })
      if (!error && data.user) {
        const local = cleanEmail.split('@')[0].replace(/[._-]+/g, ' ')
        const name = local.replace(/\b\w/g, (c) => c.toUpperCase())
        saveProfileToDb(data.user.id, name, cleanEmail)
        set((s) => {
          const exists = s.users.some((x) => x.id === data.user!.id)
          const users = exists ? s.users : [...s.users, { id: data.user!.id, name, email: cleanEmail, password: '' }]
          const nextNav = { ...s.nav, page: 'home' as const }
          saveNav(nextNav)
          return { ...s, users, currentUserId: data.user!.id, nav: nextNav }
        })
        toast(`Selamat datang kembali, ${name.split(' ')[0]}!`)
        return ok
      }

      const u = ref.current.users.find((x) => x.email.toLowerCase() === cleanEmail)
      if (u && u.password === pw) {
        set((s) => {
          const nextNav = { ...s.nav, page: 'home' as const }
          saveNav(nextNav)
          return { ...s, currentUserId: u.id, nav: nextNav }
        })
        toast(`Selamat datang kembali, ${u.name.split(' ')[0]}!`)
        return ok
      }
      return fail(error?.message === 'Invalid login credentials' ? 'Email atau kata sandi salah.' : (error?.message ?? 'Gagal masuk.'))
    },

    loginAs: (id) => {
      set((s) => {
        const nextNav = { ...s.nav, page: 'home' as const }
        saveNav(nextNav)
        return { ...s, currentUserId: id, nav: nextNav }
      })
      toast(`Masuk sebagai ${nameOf(id)}`)
    },

    register: async (email, pw) => {
      const cleanEmail = email.trim().toLowerCase()
      const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password: pw })
      if (error) return fail(error.message)
      if (!data.user) return fail('Gagal membuat akun.')

      const local = cleanEmail.split('@')[0].replace(/[._-]+/g, ' ')
      const name = local.replace(/\b\w/g, (c) => c.toUpperCase())
      saveProfileToDb(data.user.id, name, cleanEmail)
      const u: User = { id: data.user.id, name, email: cleanEmail, password: '' }
      set((s) => {
        const nextNav = { ...s.nav, page: 'home' as const }
        saveNav(nextNav)
        return { ...s, users: [...s.users, u], currentUserId: u.id, nav: nextNav }
      })
      toast('Akun berhasil dibuat di Supabase. Selamat datang!')
      return ok
    },

    resetPassword: async (_email, pw) => {
      const { error } = await supabase.auth.updateUser({ password: pw })
      if (error) return fail(error.message)
      toast('Kata sandi berhasil diperbarui. Silakan masuk.')
      return ok
    },

    logout: () => {
      supabase.auth.signOut()
      window.sessionStorage.removeItem(NAV_STORAGE_KEY)
      set((s) => ({ ...s, currentUserId: null, nav: { ...s.nav, page: 'auth', authView: 'login' } }))
      toast('Anda telah keluar.', 'info')
    },

    switchUser: (id) => {
      const s = ref.current
      const k = s.nav.classId ? s.classes.find((c) => c.id === s.nav.classId) : undefined
      const inClass = k && (k.evaluatorIds.includes(id) || k.memberIds.includes(id))
      const isEval = k?.evaluatorIds.includes(id)
      set((st) => {
        const nextNav =
          st.nav.page === 'class' && !inClass
            ? { ...st.nav, page: 'home' as const }
            : { ...st.nav, tab: st.nav.tab === 'pengaturan' && !isEval ? ('beranda' as const) : st.nav.tab }
        saveNav(nextNav)
        return { ...st, currentUserId: id, nav: nextNav }
      })
      toast(`Beralih ke ${nameOf(id)}`, 'info')
    },

    createClass: (name, semester) => {
      const code = genCode(new Set(ref.current.classes.map((k) => k.code)))
      const k: Klass = {
        id: uid('c'), name, semester, code, locked: false, archived: false,
        teacherId: cur(), evaluatorIds: [cur()], memberIds: [], announcements: [], projects: [],
      }
      saveClassToDb(k)
      set((s) => ({ ...s, classes: [k, ...s.classes] }))
      toast(`Kelas "${name}" berhasil dibuat. Kode kelas: ${code}`)
      return k
    },
    joinClass: (code) => {
      const c = code.trim().toUpperCase()
      if (c.length !== 6) return fail('Kode kelas harus terdiri dari 6 karakter.')
      const k = ref.current.classes.find((x) => x.code === c)
      if (!k) return fail('Kode kelas tidak ditemukan. Periksa kembali kode dari evaluator.')
      if (k.archived) return fail('Kelas ini sudah diarsipkan dan tidak menerima anggota baru.')
      if (k.evaluatorIds.includes(cur()) || k.memberIds.includes(cur())) return fail('Anda sudah tergabung di kelas ini.')
      if (k.locked) return fail('Kode kelas sedang dikunci oleh evaluator.')
      patchClass(k.id, (x) => ({ ...x, memberIds: [...x.memberIds, cur()] }))
      notify(k.evaluatorIds, `${nameOf(cur())} bergabung ke kelas ${k.name}.`, k.id)
      toast(`Berhasil bergabung ke kelas "${k.name}" sebagai Anggota.`)
      return { ok: true, klass: k }
    },
    addFolder: (name) => {
      const n = name.trim()
      if (!n) return fail('Nama folder wajib diisi.')
      if (ref.current.folders.some((f) => f.toLowerCase() === n.toLowerCase())) return fail('Folder sudah ada.')
      set((s) => ({ ...s, folders: [...s.folders, n] }))
      toast(`Folder "${n}" ditambahkan.`)
      return ok
    },

    setClassFolder: (classId, folder) => {
      const key = `${cur()}:${classId}`
      set((s) => {
        const next = { ...s.classFolders }
        if (folder) next[key] = folder
        else delete next[key]
        return { ...s, classFolders: next }
      })
      toast(folder ? `Kelas dipindahkan ke folder "${folder}".` : 'Kelas dikembalikan ke folder bawaan.', 'info')
    },

    postAnnouncement: (classId, a) => {
      if (!a.text.trim()) return fail('Deskripsi pengumuman wajib diisi.')
      if (a.kind === 'Tugas' && !a.deadline) return fail('Tanggal tenggat wajib diisi untuk tipe Tugas.')
      if (a.file && a.file.size > MAX_FILE) return fail('Ukuran file melebihi batas 25 MB.')
      const item: Announcement = {
        id: uid('a'), kind: a.kind, text: a.text.trim(), file: a.file,
        deadline: a.kind === 'Tugas' ? new Date(`${a.deadline}T23:59:00`).toISOString() : undefined,
        createdAt: new Date().toISOString(), fresh: true,
      }
      const k = getClass(classId)
      patchClass(classId, (x) => ({ ...x, announcements: [item, ...x.announcements] }))
      notify(k.memberIds, `${a.kind} baru di ${k.name}: ${item.text.slice(0, 60)}`, classId)
      toast('Pengumuman berhasil dipublikasikan.')
      return ok
    },
    createProject: (classId, p) => {
      const sum = p.rubric.reduce((a, r) => a + r.weight, 0)
      if (!p.title.trim()) return fail('Judul project wajib diisi.')
      if (!p.description.trim()) return fail('Deskripsi project wajib diisi.')
      if (!p.deadline) return fail('Tenggat project wajib diisi.')
      if (sum !== 100) return fail(`Total bobot rubrik harus 100% (saat ini ${sum}%).`)
      const k = getClass(classId)
      const proj: Project = {
        id: uid('p'), title: p.title.trim(), description: p.description.trim(),
        deadline: new Date(p.deadline).toISOString(), createdAt: new Date().toISOString(),
        rubric: p.rubric, attachments: p.attachments, groupsPublished: false, maxMembers: 4, groups: [],
      }
      patchClass(classId, (x) => ({ ...x, projects: [proj, ...x.projects] }))
      notify(k.memberIds, `Project baru di ${k.name}: ${proj.title}`, classId)
      toast(`Project "${proj.title}" berhasil dibuat.`)
      return ok
    },
    updateClass: (classId, patch) => {
      if (patch.name !== undefined && !patch.name.trim()) return fail('Nama kelas wajib diisi.')
      if (patch.teacherName !== undefined && !patch.teacherName.trim()) return fail('Nama pengajar wajib diisi.')
      patchClass(classId, (k) => ({ ...k, name: patch.name?.trim() ?? k.name, semester: patch.semester ?? k.semester }))
      if (patch.teacherName)
        set((s) => ({ ...s, users: s.users.map((u) => (u.id === getClass(classId).teacherId ? { ...u, name: patch.teacherName!.trim() } : u)) }))
      toast('Perubahan kelas berhasil disimpan.')
      return ok
    },
    toggleLock: (classId) => {
      const k = getClass(classId)
      patchClass(classId, (x) => ({ ...x, locked: !x.locked }))
      toast(k.locked ? 'Kode kelas dibuka. Anggota baru dapat bergabung.' : 'Kode kelas dikunci. Tidak ada anggota baru yang dapat bergabung.', 'info')
    },
    resetCode: (classId) => {
      const code = genCode(new Set(ref.current.classes.map((k) => k.code)))
      patchClass(classId, (x) => ({ ...x, code }))
      toast(`Kode kelas diatur ulang menjadi ${code}.`)
    },
    setArchived: (classId, v) => {
      patchClass(classId, (x) => ({ ...x, archived: v }))
      toast(v ? 'Kelas berhasil diarsipkan.' : 'Kelas diaktifkan kembali.', 'info')
    },
    removeMember: (classId, userId) => {
      patchClass(classId, (k) => ({
        ...k,
        memberIds: k.memberIds.filter((m) => m !== userId),
        projects: k.projects.map((p) => ({
          ...p,
          groups: p.groups.map((g) => ({
            ...g,
            memberIds: g.memberIds.filter((m) => m !== userId),
            leaderId: g.leaderId === userId ? g.memberIds.find((m) => m !== userId) : g.leaderId,
          })),
        })),
      }))
      toast(`${nameOf(userId)} dikeluarkan dari kelas.`, 'info')
    },

    publishGroups: (classId, projectId, cfg) => {
      const p = getProject(classId, projectId)
      const groups: Group[] = cfg.groups.map((g, i) => {
        const old = p.groups[i]
        const id = `${projectId}-g${i + 1}`
        const leader = g.leaderId && g.memberIds.includes(g.leaderId) ? g.leaderId : g.memberIds[0]
        return {
          id, name: `Kelompok ${String(i + 1).padStart(2, '0')}`, memberIds: g.memberIds, leaderId: leader,
          logs: old?.logs ?? [], submission: old?.submission, grade: old?.grade,
        }
      })
      patchProject(classId, projectId, (x) => ({ ...x, groupsPublished: true, method: cfg.method, maxMembers: cfg.maxMembers, groups }))
      const k = getClass(classId)
      notify(k.memberIds, `Kelompok untuk project ${p.title} telah dipublikasikan${cfg.method === 'mandiri' ? '. Silakan pilih kelompok Anda.' : '.'}`, classId)
      toast('Kelompok berhasil dipublikasikan.')
    },
    joinGroup: (classId, projectId, groupId) => {
      const p = getProject(classId, projectId)
      if (p.groups.some((g) => g.memberIds.includes(cur()))) return fail('Anda sudah tergabung di sebuah kelompok.')
      const g = p.groups.find((x) => x.id === groupId)!
      if (g.memberIds.length >= p.maxMembers) return fail('Kelompok sudah penuh.')
      patchGroup(classId, projectId, groupId, (x) => ({
        ...x, memberIds: [...x.memberIds, cur()], leaderId: x.leaderId ?? cur(),
      }))
      toast(g.memberIds.length ? `Anda bergabung ke ${g.name}.` : `Anda bergabung ke ${g.name} sebagai Ketua Kelompok.`)
      return ok
    },
    leaveGroup: (classId, projectId, groupId) => {
      patchGroup(classId, projectId, groupId, (x) => {
        const memberIds = x.memberIds.filter((m) => m !== cur())
        return { ...x, memberIds, leaderId: x.leaderId === cur() ? memberIds[0] : x.leaderId }
      })
      toast('Anda keluar dari kelompok.', 'info')
    },
    addLog: (classId, projectId, groupId, l) => {
      if (!l.date) return fail('Tanggal aktivitas wajib diisi.')
      if (l.date > todayStr()) return fail('Tanggal aktivitas tidak boleh melewati hari ini.')
      if (l.text.trim().length < 10) return fail('Deskripsi aktivitas minimal 10 karakter.')
      const entry: LogEntry = { id: uid('l'), date: l.date, userId: cur(), text: l.text.trim(), attachment: l.attachment, createdAt: new Date().toISOString(), comments: [] }
      patchGroup(classId, projectId, groupId, (g) => ({ ...g, logs: [entry, ...g.logs] }))
      toast('Aktivitas tersimpan di logbook.')
      return ok
    },
    addComment: (classId, projectId, groupId, logId, text) => {
      if (!text.trim()) return fail('Komentar tidak boleh kosong.')
      const g = getProject(classId, projectId).groups.find((x) => x.id === groupId)!
      patchGroup(classId, projectId, groupId, (x) => ({
        ...x, logs: x.logs.map((l) => (l.id === logId ? { ...l, comments: [...l.comments, { id: uid('c'), userId: cur(), text: text.trim(), at: new Date().toISOString() }] } : l)),
      }))
      notify(g.memberIds, `Evaluator mengomentari logbook ${g.name}.`, classId)
      toast('Komentar terkirim.')
      return ok
    },
    submitDeliverable: (classId, projectId, groupId, s) => {
      const p = getProject(classId, projectId)
      const g = p.groups.find((x) => x.id === groupId)!
      if (g.grade?.published) return fail('Nilai sudah dipublikasikan. Pengumpulan tidak dapat diubah.')
      if (s.size && s.size > MAX_FILE) return fail('Ukuran file melebihi batas 50 MB.')
      const onTime = Date.now() <= new Date(p.deadline).getTime()
      patchGroup(classId, projectId, groupId, (x) => ({ ...x, submission: { ...s, at: new Date().toISOString(), onTime, submittedBy: cur() } }))
      notify(getClass(classId).evaluatorIds, `${g.name} mengumpulkan hasil project ${p.title} (${onTime ? 'tepat waktu' : 'terlambat'}).`, classId)
      toast(onTime ? 'Hasil project terkirim: Terkumpul tepat waktu.' : 'Hasil project terkirim: Terlambat.', onTime ? 'success' : 'info')
      return ok
    },
    saveGrade: (classId, projectId, groupId, scores, feedback, publish) => {
      const p = getProject(classId, projectId)
      const g = p.groups.find((x) => x.id === groupId)!
      for (const r of p.rubric) {
        const v = scores[r.id]
        if (v === undefined || Number.isNaN(v) || v < 0 || v > 100) return fail(`Nilai "${r.label}" harus berupa angka 0–100.`)
      }
      if (publish && !feedback.trim()) return fail('Umpan balik wajib diisi sebelum nilai dipublikasikan.')
      const total = calcTotal(scores, p.rubric)
      patchGroup(classId, projectId, groupId, (x) => ({
        ...x, grade: { scores, total, feedback: feedback.trim(), published: publish, publishedAt: publish ? new Date().toISOString() : x.grade?.publishedAt },
      }))
      if (publish) notify(g.memberIds, `Nilai ${p.title} telah dipublikasikan: ${total}.`, classId)
      toast(publish ? `Nilai ${total} dipublikasikan untuk ${g.name}.` : 'Draf nilai tersimpan.')
      return ok
    },
    readNotifs: () => {
      const uidCur = ref.current.currentUserId
      if (!uidCur) return
      markNotifsReadInDb(uidCur)
      const readIds = loadReadNotifIds()
      for (const n of ref.current.notifs) {
        if (n.userId === uidCur) readIds.add(n.id)
      }
      saveReadNotifIds(readIds)
      set((s) => ({
        ...s,
        classes: s.classes.map((k) => {
          if (!k.notifs?.some((n) => n.userId === uidCur && !n.read)) return k
          const updated: Klass = {
            ...k,
            notifs: k.notifs.map((n) => (n.userId === uidCur ? { ...n, read: true } : n)),
          }
          saveClassToDb(updated)
          return updated
        }),
        notifs: s.notifs.map((n) => (n.userId === uidCur ? { ...n, read: true } : n)),
      }))
    },
    refreshData: loadFromDb,
  }
  void DEFAULT_RUBRIC; void DARREN; void WARGI
  const memo = useMemo(() => value, [state, toasts]) // eslint-disable-line react-hooks/exhaustive-deps
  return <Ctx.Provider value={memo}>{children}</Ctx.Provider>
}

export function useClassCtx() {
  const s = useStore()
  const klass = s.state.classes.find((k) => k.id === s.state.nav.classId)!
  const role = s.roleIn(klass)
  return { ...s, klass, role, isEval: role === 'evaluator' }
}
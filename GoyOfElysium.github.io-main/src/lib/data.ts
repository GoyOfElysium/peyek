import type { Group, Klass, LogEntry, Notif, Project, Rubric, User } from './types'

const DAY = 86400000
const at = (days: number, h = 23, m = 59) => {
  const d = new Date(Date.now() + days * DAY)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}
const dstr = (days: number) => {
  const d = new Date(Date.now() + days * DAY)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const DARREN = 'u-darren'
export const WARGI = 'u-wargi'
export const NADIA = 'u-nadia'

const peserta = [
  ['u-nabila', 'Nabila Putri'],
  ['u-rizky', 'Rizky Pratama'],
  ['u-sinta', 'Sinta Dewi'],
  ['u-ayu', 'Ayu Lestari'],
  ['u-zaki', 'Zaki Maulana'],
  ['u-dimas', 'Dimas Prakoso'],
  ['u-putri', 'Putri Anindya'],
  ['u-bagas', 'Bagas Wicaksono'],
  ['u-maya', 'Maya Safitri'],
  ['u-fajar', 'Fajar Nugroho'],
  ['u-rani', 'Rani Oktaviani'],
  ['u-hendra', 'Hendra Gunawan'],
  ['u-salsa', 'Salsabila Nur'],
  ['u-yoga', 'Yoga Permana'],
  ['u-citra', 'Citra Kirana'],
  ['u-ilham', 'Ilham Ramadhan'],
  ['u-dewi', 'Dewi Lestari'],
]

export const seedUsers = (): User[] => [
  { id: DARREN, name: 'Darren Jason Watkins Jr', email: 'darren@sippek.id', password: 'evaluator123' },
  { id: WARGI, name: 'Wargi Jabar', email: 'wargi@sippek.id', password: 'peserta123' },
  { id: NADIA, name: 'Nadia Rahma', email: 'nadia@sippek.id', password: 'evaluator123' },
  ...peserta.map(([id, name]) => ({
    id,
    name,
    email: `${name.split(' ')[0].toLowerCase()}@sippek.id`,
    password: 'peserta123',
  })),
]

const defaultRubric = (): Rubric[] => [
  { id: 'r1', label: 'Isi & Analisis', weight: 30 },
  { id: 'r2', label: 'Kreativitas Ide', weight: 25 },
  { id: 'r3', label: 'Kerja Sama Tim', weight: 20 },
  { id: 'r4', label: 'Kualitas Laporan & Presentasi', weight: 25 },
]

const log = (
  n: number,
  userId: string,
  text: string,
  extra: Partial<LogEntry> = {},
): LogEntry => ({
  id: `l-seed-${n}-${userId}`,
  date: dstr(-n),
  userId,
  text,
  createdAt: at(-n, 15, 20),
  comments: [],
  ...extra,
})

function group(pid: string, n: number, members: string[], extra: Partial<Group> = {}): Group {
  return {
    id: `${pid}-g${n}`,
    name: `Kelompok ${String(n).padStart(2, '0')}`,
    memberIds: members,
    leaderId: members[0],
    logs: [],
    ...extra,
  }
}

const TEAMS: string[][] = [
  [WARGI, 'u-nabila', 'u-rizky', 'u-sinta'],
  ['u-ayu', 'u-zaki', 'u-dimas', 'u-putri'],
  ['u-bagas', 'u-maya', 'u-fajar', 'u-rani'],
  ['u-hendra', 'u-salsa', 'u-yoga', 'u-citra'],
]

function finishedGroups(pid: string, scores: number[], submitted: boolean[], published = true) {
  const rub = defaultRubric()
  return TEAMS.map((m, i) => {
    const total = scores[i]
    const per: Record<string, number> = {}
    rub.forEach((r, k) => (per[r.id] = Math.max(60, Math.min(100, total + (k % 2 ? 2 : -2)))))
    return group(
      pid,
      i + 1,
      m,
      {
        submission: submitted[i]
          ? { kind: 'file', name: `Laporan-Final-${String(i + 1).padStart(2, '0')}.pdf`, size: 2400000, at: at(-8 - i), onTime: true, submittedBy: m[0] }
          : undefined,
        grade: published && submitted[i] ? { scores: per, total, feedback: 'Analisis tajam dan penyajian rapi. Pertahankan konsistensi.', published: true, publishedAt: at(-3), evaluatorId: DARREN } : undefined,
      },
    )
  })
}

function mainProject(): Project {
  const pid = 'p-kampanye'
  const g1logs: LogEntry[] = [
    log(0, 'u-rizky', 'Membuat 3 draf poster Instagram dengan palet warna brand UMKM.', { attachment: { kind: 'link', name: 'figma.com/file/kampanye-umkm', url: 'https://figma.com' } }),
    log(1, WARGI, 'Finalisasi pilar konten dan kalender 4 minggu, dibahas bersama tim lewat rapat singkat.'),
    log(1, 'u-sinta', 'Menulis 8 caption dan menyiapkan hashtag riset.'),
    log(3, 'u-nabila', 'Wawancara 5 pemilik UMKM lokal untuk memetakan kebutuhan promosi.', { attachment: { kind: 'file', name: 'catatan-wawancara.pdf' } }),
    log(4, WARGI, 'Menyusun outline strategi dan membagi tugas ke anggota.'),
  ]
  g1logs[0].comments = []
  g1logs[3].comments = [{ id: 'c-seed-1', userId: DARREN, text: 'Bagus, tambahkan ringkasan temuan utama pada laporan.', at: at(-2, 9, 0) }]
  const g2 = group(pid, 2, TEAMS[1], {
    submission: { kind: 'link', name: 'drive.google.com/folder/beli-lokal', url: 'https://drive.google.com', at: at(-1, 14, 0), onTime: true, submittedBy: 'u-ayu' },
    grade: { scores: { r1: 90, r2: 88, r3: 87, r4: 90 }, total: 88.8, feedback: 'Konsep kuat. Rapikan struktur laporan.', published: false, evaluatorId: DARREN },
    logs: [log(2, 'u-ayu', 'Menyusun moodboard dan konsep kampanye.')],
  })
  const g3 = group(pid, 3, TEAMS[2])
  const g4 = group(pid, 4, TEAMS[3])
  const g1 = group(pid, 1, TEAMS[0], { logs: g1logs })
  return {
    id: pid,
    title: 'Kampanye Digital UMKM',
    description: 'Rancang strategi dan materi kampanye digital untuk membantu UMKM lokal menjangkau pelanggan baru. Setiap kelompok memilih satu UMKM binaan, memetakan target pasar, menyusun strategi konten, memproduksi materi, lalu melaporkan hasil dan evaluasi kampanye.',
    deadline: at(12),
    createdAt: at(-20),
    rubric: defaultRubric(),
    attachments: [
      { name: 'Panduan-Project-Kampanye.pdf', size: 1800000 },
      { name: 'Template-Laporan.docx', size: 420000 },
    ],
    groupsPublished: true,
    method: 'acak',
    maxMembers: 4,
    groups: [g1, g2, g3, g4],
  }
}

function otherProjects(): Project[] {
  return [
    {
      id: 'p-konten',
      title: 'Strategi Konten Media Sosial',
      description: 'Susun kalender konten selama satu bulan sesuai audiens dan tujuan komunikasi brand.',
      deadline: at(17),
      createdAt: at(-3),
      rubric: defaultRubric(),
      attachments: [{ name: 'Brief-Strategi-Konten.pdf', size: 950000 }],
      groupsPublished: false,
      maxMembers: 4,
      groups: [],
    },
    {
      id: 'p-brand',
      title: 'Analisis Brand Lokal',
      description: 'Analisis identitas, positioning, dan keunggulan satu brand lokal sebagai dasar strategi pemasaran.',
      deadline: at(-6),
      createdAt: at(-40),
      rubric: defaultRubric(),
      attachments: [{ name: 'Rubrik-Analisis-Brand.pdf', size: 600000 }],
      groupsPublished: true,
      method: 'manual',
      maxMembers: 4,
      groups: finishedGroups('p-brand', [86, 82, 84, 87], [true, true, true, true]),
    },
    {
      id: 'p-riset',
      title: 'Riset Perilaku Konsumen',
      description: 'Petakan kebutuhan dan kebiasaan konsumen melalui wawancara, lalu rangkum temuan riset.',
      deadline: at(-12),
      createdAt: at(-50),
      rubric: defaultRubric(),
      attachments: [],
      groupsPublished: true,
      method: 'acak',
      maxMembers: 4,
      groups: finishedGroups('p-riset', [90, 85, 88, 87], [true, true, true, true]),
    },
    {
      id: 'p-video',
      title: 'Video Profil Brand',
      description: 'Produksi video profil berdurasi 90 detik yang menceritakan nilai dan identitas brand lokal.',
      deadline: at(-2),
      createdAt: at(-25),
      rubric: defaultRubric(),
      attachments: [{ name: 'Brief-Video-Profil.pdf', size: 700000 }],
      groupsPublished: true,
      method: 'manual',
      maxMembers: 4,
      groups: finishedGroups('p-video', [0, 0, 0, 0], [false, true, false, true], false),
    },
  ]
}

const emptyKlass = (id: string, name: string, teacherId: string, code: string, semester: string, members: string[]): Klass => ({
  id,
  name,
  teacherId,
  semester,
  code,
  locked: false,
  archived: false,
  evaluatorIds: [teacherId],
  memberIds: members,
  announcements: [
    { id: `a-${id}-1`, kind: 'Informasi', text: `Selamat datang di kelas ${name}. Pantau pengumuman dan materi di sini.`, createdAt: at(-9, 9, 0) },
  ],
  projects: [
    {
      id: `p-${id}-1`,
      title: `Project Awal ${name}`,
      description: `Project pengantar untuk kelas ${name}. Evaluator dapat menyiapkan kelompok kapan saja.`,
      deadline: at(20),
      createdAt: at(-2),
      rubric: defaultRubric(),
      attachments: [],
      groupsPublished: false,
      maxMembers: 4,
      groups: [],
    },
  ],
})

export function seedClasses(): Klass[] {
  const mkt: Klass = {
    id: 'c-mkt',
    name: 'Marketing Uhuy',
    teacherId: DARREN,
    semester: 'Semester 5',
    code: '177013',
    locked: false,
    archived: false,
    evaluatorIds: [DARREN, NADIA],
    memberIds: [WARGI, ...peserta.map((p) => p[0])],
    announcements: [
      { id: 'a1', kind: 'Materi', text: 'Materi pertemuan 2', file: { name: 'mrkt-Pertemuan-2.pptx', size: 3200000 }, createdAt: at(-30, 9, 0) },
      { id: 'a2', kind: 'Tugas', text: 'Tugas video marketing brand', deadline: at(9), createdAt: at(-10, 9, 0) },
      { id: 'a3', kind: 'Informasi', text: 'Asistensi shootlist max nya hari senin nanti tanggal 28 sebelum libur', createdAt: at(-10, 10, 0) },
      { id: 'a4', kind: 'Materi', text: 'Studi kasus brand UMKM yang berhasil go digital', file: { name: 'studi-kasus-umkm.pdf', size: 1400000 }, createdAt: at(-2, 8, 0) },
    ],
    projects: [mainProject(), ...otherProjects()],
  }
  return [
    mkt,
    emptyKlass('c-ar', 'Augmented Reality', DARREN, 'AR5X21', 'Semester 5', [WARGI, 'u-nabila', 'u-rizky']),
    emptyKlass('c-vr', 'Virtual Reality', DARREN, 'VR9K03', 'Semester 5', ['u-sinta', 'u-ayu', 'u-zaki']),
    emptyKlass('c-rpl', 'Rekayasa PL', NADIA, 'RPL4Q7', 'Semester 4', [WARGI, 'u-dimas', 'u-putri']),
    emptyKlass('c-ux', 'Dasar UI/UX', NADIA, 'UX7M12', 'Semester 4', [WARGI, 'u-bagas', 'u-maya']),
  ]
}

export const seedNotifs = (): Notif[] => [
  { id: 'n1', userId: WARGI, text: 'Nilai "Riset Perilaku Konsumen" telah dipublikasikan.', at: at(-3, 10, 0), read: false },
  { id: 'n2', userId: WARGI, text: 'Pengumuman baru di Marketing Uhuy: Studi kasus brand UMKM yang berhasil go digital.', at: at(-2, 8, 5), read: false },
  { id: 'n3', userId: DARREN, text: 'Kelompok 02 mengajukan topik project Kampanye Digital UMKM.', at: at(-1, 10, 2), read: false },
  { id: 'n4', userId: DARREN, text: 'Kelompok 02 mengumpulkan hasil project Kampanye Digital UMKM.', at: at(-1, 14, 3), read: false },
]

export const DEFAULT_RUBRIC = defaultRubric

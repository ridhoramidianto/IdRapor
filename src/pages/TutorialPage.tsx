import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardList,
  Cloud,
  Compass,
  FileSpreadsheet,
  Printer,
  Sparkles,
  Users,
} from 'lucide-react';
import { ContactInfoBanner } from '../components/ContactInfoBanner';
import { NavSection } from '../types/rapor';

interface TutorialPageProps {
  onNavigate: (section: NavSection) => void;
}

interface TutorialStep {
  num: string;
  shortTitle: string;
  title: string;
  summary: string;
  bullets: string[];
  primaryLabel: string;
  primarySection: NavSection;
  secondaryLabel?: string;
  secondarySection?: NavSection;
  icon: React.ComponentType<{ className?: string }>;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    num: '01',
    shortTitle: 'Data Sekolah',
    title: 'Isi Identitas Sekolah & Wali Kelas',
    summary: 'Langkah awal agar kop surat, kelas, fase, dan tanda tangan rapor terisi otomatis.',
    bullets: [
      'Buka menu Data Sekolah lalu klik tombol Edit Data Sekolah.',
      'Isi nama sekolah, kepala sekolah, wali kelas, Kelas, dan pilih Fase (A–F).',
      'Klik Simpan Data di kanan atas.',
    ],
    primaryLabel: 'Buka Data Sekolah',
    primarySection: 'school',
    icon: Building2,
  },
  {
    num: '02',
    shortTitle: 'Data Siswa',
    title: 'Masukkan Daftar Siswa',
    summary: 'Tambah siswa secara manual atau unggah sekaligus dari file Excel/CSV.',
    bullets: [
      'Klik Tambah Siswa atau pakai Impor CSV / Excel untuk banyak siswa sekaligus.',
      'Pastikan kolom Agama diisi (Islam, Kristen, Katolik, Hindu, Budha, atau Konghucu).',
      'Data biodata siswa ini otomatis tampil di Sampul & Rapor.',
    ],
    primaryLabel: 'Buka Data Siswa',
    primarySection: 'students',
    icon: Users,
  },
  {
    num: '03',
    shortTitle: 'Mapel & TP',
    title: 'Atur Mata Pelajaran & Tujuan Pembelajaran',
    summary: 'Siapkan daftar materi (Ruang Lingkup) dan TP untuk tiap mata pelajaran.',
    bullets: [
      'Pilih mata pelajaran lalu isi Ruang Lingkup dan daftar TP-nya.',
      'Kolom Capaian Kompetensi bersifat opsional (boleh dikosongkan).',
      'Untuk mapel Agama, aktifkan tombol Bedakan Per Agama agar TP tiap agama terpisah.',
    ],
    primaryLabel: 'Buka Mapel & TP',
    primarySection: 'subjects',
    icon: BookOpen,
  },
  {
    num: '04',
    shortTitle: 'Isi Nilai',
    title: 'Input Nilai Sumatif & Formatif',
    summary: 'Isi angka nilai rapor sekaligus buat deskripsi capaian siswa secara otomatis.',
    bullets: [
      'Di Asesmen Sumatif: ketik nilai UH, Tugas, UTS, dan UAS. Nilai akhir otomatis terhitung.',
      'Di Asesmen Formatif: cukup klik status tiap TP (Tercapai / Perlu Bimbingan).',
      'Bisa pakai tombol panah keyboard untuk berpindah kotak nilai dengan cepat.',
    ],
    primaryLabel: 'Isi Asesmen Sumatif',
    primarySection: 'summative',
    secondaryLabel: 'Isi Formatif',
    secondarySection: 'formative',
    icon: ClipboardList,
  },
  {
    num: '05',
    shortTitle: 'Kokurikuler & Ekstra',
    title: 'Lengkapi Kokurikuler & Ekstrakurikuler',
    summary: 'Tambahkan catatan proyek/kokurikuler dan kegiatan ekstrakurikuler siswa.',
    bullets: [
      'Di menu Kokurikuler: atur tema & pilih predikat siswa (Berkembang, Cakap, Mahir).',
      'Di menu Ekstrakurikuler: pilih kegiatan (misal Pramuka) dan predikatnya.',
    ],
    primaryLabel: 'Buka Kokurikuler',
    primarySection: 'kokurikuler',
    secondaryLabel: 'Ekstrakurikuler',
    secondarySection: 'extracurricular',
    icon: Sparkles,
  },
  {
    num: '06',
    shortTitle: 'Cetak & PDF',
    title: 'Cek Leger, Cetak Rapor & Mutasi',
    summary: 'Semua nilai sudah terkumpul rapi—tinggal periksa dan cetak ke PDF atau printer.',
    bullets: [
      'Cek Rekap Nilai (Leger) untuk melihat nilai rata-rata dan peringkat kelas.',
      'Cetak Sampul Rapor, Nilai Rapor, atau Cetak Mutasi sesuai ukuran kertas (A4/F4).',
      'Jika dialog print terblokir browser, gunakan tombol Unduh PDF.',
    ],
    primaryLabel: 'Buka Nilai Rapor',
    primarySection: 'report-print',
    secondaryLabel: 'Lihat Leger',
    secondarySection: 'rekap',
    icon: Printer,
  },
];

export function TutorialPage({ onNavigate }: TutorialPageProps) {
  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#264790] to-[#3B5FB1] p-6 sm:p-7 text-white">
        <div className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold text-[#CFDEFF]">
          <Compass className="h-3.5 w-3.5" />
          <span>Panduan Langkah demi Langkah</span>
        </div>
        <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
          Cara Mudah Menggunakan idRapor
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#CFDEFF]">
          Cukup ikuti 6 langkah berurutan di bawah ini. Tidak perlu khawatir lupa menyimpan—setiap perubahan otomatis tersimpan ke cloud.
        </p>

        {/* Visual 6-Step Horizontal Flow Map */}
        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {TUTORIAL_STEPS.map((step) => (
            <button
              key={step.num}
              type="button"
              onClick={() => onNavigate(step.primarySection)}
              className="group flex flex-col items-start rounded-xl border border-white/20 bg-white/10 p-3 text-left transition-colors hover:bg-white/20"
            >
              <span className="font-mono-num text-[11px] font-bold text-[#CFDEFF]">
                Langkah {step.num}
              </span>
              <span className="mt-1 text-xs font-bold text-white group-hover:underline">
                {step.shortTitle}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 6 Step Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {TUTORIAL_STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.num}
              className="flex flex-col justify-between rounded-2xl border border-[#E9EAEA] bg-white p-5 transition-colors hover:border-[#3B5FB1]/40"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#CFDEFF] text-[#264790]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#3B5FB1]">
                        Langkah {step.num}
                      </span>
                      <h2 className="font-display text-base font-bold text-[#141616]">
                        {step.title}
                      </h2>
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#3D4343]">{step.summary}</p>

                <ul className="mt-3.5 space-y-2 border-t border-[#E9EAEA] pt-3.5">
                  {step.bullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-[#141616]">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3B5FB1]" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate(step.primarySection)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-3.5 text-xs font-semibold text-white hover:bg-[#3B5FB1] transition-colors"
                >
                  <span>{step.primaryLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                {step.secondaryLabel && step.secondarySection && (
                  <button
                    type="button"
                    onClick={() => onNavigate(step.secondarySection!)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white px-3 text-xs font-semibold text-[#3D4343] hover:bg-[#E9EAEA]/45 hover:text-[#141616] transition-colors"
                  >
                    <span>{step.secondaryLabel}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3 Quick Practical Tips */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#E9EAEA] bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#264790]">
            <Cloud className="h-4 w-4 shrink-0" />
            <span>Simpan Otomatis</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#3D4343]">
            Tunggu sekitar 1–2 detik setelah mengetik hingga status di bilah atas kembali normal agar data tersimpan sempurna ke cloud.
          </p>
        </div>

        <div className="rounded-xl border border-[#E9EAEA] bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#264790]">
            <FileSpreadsheet className="h-4 w-4 shrink-0" />
            <span>Cetak Nilai Per Mapel</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#3D4343]">
            Di menu <strong>Asesmen Sumatif</strong>, klik <strong>Tampilkan Info Cetak</strong> untuk mencetak daftar nilai khusus 1 mata pelajaran.
          </p>
        </div>

        <div className="rounded-xl border border-[#E9EAEA] bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#264790]">
            <Award className="h-4 w-4 shrink-0" />
            <span>Cadangan (Backup)</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#3D4343]">
            Anda dapat mengunduh cadangan data ke file JSON atau CSV kapan saja dari halaman <strong>Ringkasan</strong> untuk arsip aman.
          </p>
        </div>
      </div>

      {/* Contact Person Banner */}
      <ContactInfoBanner />
    </div>
  );
}

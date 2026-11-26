import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardList,
  Cloud,
  Download,
  FileSpreadsheet,
  FileText,
  LogIn,
  LogOut,
  Printer,
  RotateCcw,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import { useRaport } from '../context/RaportContext';
import { NavSection, RaportState } from '../types/rapor';
import { exportRaportToCsv, importRaportFromCsv } from '../utils/backupCsv';
import { computeSubjectFinalScore, flattenSubjectTPs } from '../utils/calculations';

interface DashboardPageProps {
  onNavigate: (section: NavSection) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const {
    state,
    user,
    authReady,
    cloudStatus,
    authError,
    signingIn,
    lastSyncedAt,
    signInWithGoogle,
    signOutUser,
    clearAuthError,
    importFullState,
    resetToSample,
  } = useRaport();
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const totalUnits = state.subjects.reduce((acc, s) => acc + s.units.length, 0);
  const totalTPs = state.subjects.reduce(
    (acc, s) => acc + s.units.reduce((uAcc, u) => uAcc + u.tps.length, 0),
    0
  );

  const maleCount = state.students.filter((s) => s.jenisKelamin === 'L').length;
  const femaleCount = state.students.filter((s) => s.jenisKelamin === 'P').length;

  let gradedPairs = 0;
  let completePairs = 0;
  let partialPairs = 0;
  const totalPairs = state.students.length * state.subjects.length;

  for (const stu of state.students) {
    for (const subj of state.subjects) {
      const score = computeSubjectFinalScore(
        subj,
        state.summative[subj.id]?.[stu.id],
        state.weights,
        stu.agama
      );
      const stuTPs = flattenSubjectTPs(subj, stu.agama);
      const stuFormative = state.formative[subj.id]?.[stu.id];
      const hasFormative =
        stuTPs.length > 0 &&
        stuTPs.some((tp) => {
          const kktp = stuFormative?.[tp.id]?.kktp;
          return kktp === 0 || kktp === 1;
        });

      if (score !== null) gradedPairs++;
      if (score !== null && hasFormative) {
        completePairs++;
      } else if (score !== null || hasFormative) {
        partialPairs++;
      }
    }
  }

  const emptyPairs = Math.max(0, totalPairs - completePairs - partialPairs);
  const gradingProgress = totalPairs > 0 ? Math.round((gradedPairs / totalPairs) * 100) : 0;

  const subjectBars = state.subjects.map((subj) => {
    let filled = 0;
    for (const stu of state.students) {
      const score = computeSubjectFinalScore(
        subj,
        state.summative[subj.id]?.[stu.id],
        state.weights,
        stu.agama
      );
      if (score !== null) filled++;
    }
    const pct = state.students.length > 0 ? Math.round((filled / state.students.length) * 100) : 0;
    return {
      id: subj.id,
      kode: subj.kode || `M${subj.urutan}`,
      nama: subj.nama,
      filled,
      total: state.students.length,
      pct,
    };
  });

  const readyStudentsCount = state.students.filter((stu) =>
    state.subjects.length > 0 &&
    state.subjects.every(
      (subj) =>
        computeSubjectFinalScore(
          subj,
          state.summative[subj.id]?.[stu.id],
          state.weights,
          stu.agama
        ) !== null
    )
  ).length;

  const schoolSlug = state.school.namaSekolah.toLowerCase().replace(/\s+/g, '-') || 'sekolah';

  const handleExportJsonBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-rapor-${schoolSlug}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Cadangan data JSON berhasil diunduh.');
    setTimeout(() => setNotice(null), 3500);
  };

  const handleExportCsvBackup = () => {
    const csvContent = exportRaportToCsv(state);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-rapor-${schoolSlug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Cadangan data CSV berhasil diunduh.');
    setTimeout(() => setNotice(null), 3500);
  };

  const handleImportJsonBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as RaportState;
        if (!parsed.school || !Array.isArray(parsed.students) || !Array.isArray(parsed.subjects)) {
          setNotice('Format file JSON tidak valid untuk aplikasi idRapor.');
          return;
        }
        importFullState(parsed);
        setNotice(
          user
            ? 'Data cadangan JSON berhasil dipulihkan dan disinkronkan ke Firebase.'
            : 'Data cadangan JSON berhasil dipulihkan.'
        );
      } catch {
        setNotice('Gagal membaca file JSON.');
      }
      setTimeout(() => setNotice(null), 3500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportCsvBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const restored = importRaportFromCsv(String(reader.result), state);
        importFullState(restored);
        setNotice(
          user
            ? 'Data cadangan CSV berhasil diimpor dan disinkronkan ke Firebase.'
            : 'Data cadangan CSV berhasil diimpor.'
        );
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Gagal membaca file CSV.');
      }
      setTimeout(() => setNotice(null), 4500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const workflowSteps: Array<{
    step: string;
    title: string;
    desc: string;
    section: NavSection;
    icon: React.ComponentType<{ className?: string }>;
    done: boolean;
    statusLabel: string;
    statusTone: 'done' | 'progress' | 'pending';
  }> = [
    {
      step: '01',
      title: 'Identitas Sekolah & Wali Kelas',
      desc: `${state.school.namaSekolah} · Kelas ${state.school.kelas} · Fase ${state.school.fase}`,
      section: 'school',
      icon: Building2,
      done: Boolean(state.school.namaSekolah && state.school.kepalaSekolah && state.school.waliKelas),
      statusLabel:
        state.school.namaSekolah && state.school.kepalaSekolah && state.school.waliKelas
          ? 'Lengkap'
          : 'Belum Lengkap',
      statusTone:
        state.school.namaSekolah && state.school.kepalaSekolah && state.school.waliKelas
          ? 'done'
          : 'pending',
    },
    {
      step: '02',
      title: 'Data Peserta Didik & Orang Tua',
      desc: `${state.students.length} peserta didik terdaftar lengkap dengan biodata`,
      section: 'students',
      icon: Users,
      done: state.students.length > 0,
      statusLabel: state.students.length > 0 ? 'Tersedia' : 'Kosong',
      statusTone: state.students.length > 0 ? 'done' : 'pending',
    },
    {
      step: '03',
      title: 'Mata Pelajaran, Ruang Lingkup & TP',
      desc: `${state.subjects.length} mapel wajib · ${totalTPs} tujuan pembelajaran aktif`,
      section: 'subjects',
      icon: BookOpen,
      done: state.subjects.length > 0 && totalTPs > 0,
      statusLabel: state.subjects.length > 0 && totalTPs > 0 ? 'Aktif' : 'Belum Ada TP',
      statusTone: state.subjects.length > 0 && totalTPs > 0 ? 'done' : 'pending',
    },
    {
      step: '04',
      title: 'Asesmen Sumatif & Formatif',
      desc: `Progres nilai rapor ${gradingProgress}% (${gradedPairs}/${totalPairs} entri mapel)`,
      section: 'summative',
      icon: ClipboardList,
      done: gradingProgress === 100 && totalPairs > 0,
      statusLabel:
        gradingProgress === 100 && totalPairs > 0
          ? 'Selesai'
          : gradingProgress > 0
            ? 'Berjalan'
            : 'Belum Diisi',
      statusTone:
        gradingProgress === 100 && totalPairs > 0
          ? 'done'
          : gradingProgress > 0
            ? 'progress'
            : 'pending',
    },
    {
      step: '05',
      title: 'Kokurikuler Deep Learning & Ekstrakurikuler',
      desc: `Tema "${state.kokurikulerConfig.tema}" · ${state.extracurriculars.length} kegiatan ekstrakurikuler`,
      section: 'kokurikuler',
      icon: Sparkles,
      done: state.kokurikulerConfig.dimensions.length > 0,
      statusLabel: state.kokurikulerConfig.dimensions.length > 0 ? 'Tersedia' : 'Belum Diatur',
      statusTone: state.kokurikulerConfig.dimensions.length > 0 ? 'done' : 'pending',
    },
    {
      step: '06',
      title: 'Pratinjau & Cetak Sampul / Nilai Rapor',
      desc: 'Leger rekap nilai, sampul identitas 3 halaman, dan laporan hasil belajar A4',
      section: 'report-print',
      icon: Printer,
      done: true,
      statusLabel: 'Siap Cetak',
      statusTone: 'done',
    },
  ];

  // Semi-circular gauge math (radius = 78, half circumference = PI * 78)
  const gaugeRadius = 78;
  const semiCircumference = Math.PI * gaugeRadius;
  const completeFrac = totalPairs > 0 ? completePairs / totalPairs : 0;
  const partialFrac = totalPairs > 0 ? partialPairs / totalPairs : 0;
  const filledUpToPartialFrac = Math.min(1, completeFrac + partialFrac);

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-lg border border-[#3B5FB1]/40 bg-[#CFDEFF] px-4 py-3 text-sm font-medium text-[#264790]">
          {notice}
        </div>
      )}

      {authError && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#e42d35]/30 bg-[#fce8e8] px-4 py-3 text-sm text-[#D1000A]">
          <span>{authError}</span>
          <button
            type="button"
            onClick={clearAuthError}
            className="text-xs font-semibold text-[#D1000A] hover:underline shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Hero Summary Row */}
      <div className="rounded-xl border border-[#E9EAEA] bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md bg-[#CFDEFF] px-2.5 py-0.5 text-xs font-semibold text-[#264790]">
              Kurikulum Merdeka · Pendekatan Deep Learning (Pembelajaran Mendalam)
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#141616]">
              {state.school.namaSekolah}
            </h1>
            <p className="mt-1 text-sm text-[#3D4343]">
              Jenjang {state.school.jenjang} · Kelas {state.school.kelas} · Fase {state.school.fase} · Semester{' '}
              {state.school.semester} · Tahun Pelajaran {state.school.tahunPelajaran}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('cover-print')}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E9EAEA] bg-white px-4 text-sm font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45 hover:text-[#141616] whitespace-nowrap shrink-0 transition-colors"
            >
              <FileText className="h-4 w-4 text-[#e42d35]" />
              <span>Sampul Rapor</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('report-print')}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#264790] px-4 text-sm font-medium text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0 transition-colors"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak Nilai Rapor</span>
            </button>
          </div>
        </div>

        {/* 4 Key Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E9EAEA] pt-5 sm:grid-cols-4">
          <div>
            <div className="text-xs text-[#3D4343]">Peserta Didik</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-[#141616]">
              {state.students.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#3D4343]">Mapel Wajib & TP</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-[#141616]">
              {state.subjects.length}{' '}
              <span className="text-sm font-normal text-[#3D4343]">/ {totalTPs} TP</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-[#3D4343]">Ekstrakurikuler</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-[#141616]">
              {state.extracurriculars.length}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#3D4343]">
              <span>Kelengkapan Sumatif</span>
              <span className="font-mono-num font-semibold text-[#264790]">{gradingProgress}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E9EAEA]">
              <div
                className="h-full rounded-full bg-[#3B5FB1] transition-all duration-300"
                style={{ width: `${gradingProgress}%` }}
              />
            </div>
            <div className="mt-1 font-mono-num text-[11px] text-[#3D4343]/80">
              {gradedPairs} / {totalPairs} entri mapel
            </div>
          </div>
        </div>
      </div>

      {/* Ringkasan & Alur Penyusunan Rapor Terintegrasi (Bento Summary Grid) */}
      <section className="space-y-4" aria-label="Ringkasan Penyusunan Rapor Terintegrasi">
        {/* Top Row: 3 Bento KPI Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Card 1: Featured Gradient Card */}
          <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#264790] to-[#3B5FB1] p-5 text-white shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-white/90">Total Peserta Didik</span>
              <button
                type="button"
                onClick={() => onNavigate('students')}
                aria-label="Buka Data Siswa"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#264790] transition-transform hover:scale-105"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 font-mono-num text-4xl font-bold tracking-tight">
              {state.students.length}
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-[#CFDEFF]">
              <span className="inline-flex items-center rounded border border-white/25 bg-white/10 px-1.5 py-0.5 font-mono-num font-semibold text-white">
                {maleCount} L · {femaleCount} P
              </span>
              <span className="truncate">
                Terdaftar di Kelas {state.school.kelas}
              </span>
            </div>
          </div>

          {/* Card 2: Mapel & TP */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E9EAEA] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[#141616]">Mapel Wajib &amp; TP</span>
              <button
                type="button"
                onClick={() => onNavigate('subjects')}
                aria-label="Buka Mata Pelajaran & TP"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E9EAEA] bg-white text-[#141616] transition-colors hover:border-[#264790] hover:bg-[#CFDEFF] hover:text-[#264790]"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono-num text-4xl font-bold tracking-tight text-[#141616]">
                {state.subjects.length}
              </span>
              <span className="text-sm font-medium text-[#3D4343]">Mapel</span>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-[#3D4343]">
              <span className="inline-flex items-center rounded border border-[#3B5FB1]/30 bg-[#CFDEFF] px-1.5 py-0.5 font-mono-num font-semibold text-[#264790]">
                {totalTPs} TP
              </span>
              <span className="truncate">{totalUnits} unit ruang lingkup aktif</span>
            </div>
          </div>

          {/* Card 3: Entri Nilai Rapor */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E9EAEA] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[#141616]">Entri Nilai Sumatif</span>
              <button
                type="button"
                onClick={() => onNavigate('summative')}
                aria-label="Buka Asesmen Sumatif"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E9EAEA] bg-white text-[#141616] transition-colors hover:border-[#264790] hover:bg-[#CFDEFF] hover:text-[#264790]"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono-num text-4xl font-bold tracking-tight text-[#141616]">
                {gradedPairs}
              </span>
              <span className="font-mono-num text-sm font-medium text-[#3D4343]">
                / {totalPairs} entri
              </span>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-[#3D4343]">
              <span
                className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono-num font-semibold ${
                  gradingProgress === 100 && totalPairs > 0
                    ? 'border-[#3B5FB1]/30 bg-[#CFDEFF] text-[#264790]'
                    : 'border-[#e42d35]/25 bg-[#fce8e8] text-[#D1000A]'
                }`}
              >
                {gradingProgress}%
              </span>
              <span className="truncate">
                {readyStudentsCount} dari {state.students.length} siswa nilai lengkap
              </span>
            </div>
          </div>
        </div>

        {/* Middle Row: Bar Chart Analytics + Cetak Summary Card */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Bar Chart: Progres Nilai per Mapel */}
          <div className="lg:col-span-8 flex flex-col justify-between rounded-2xl border border-[#E9EAEA] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#141616]">
                  Progres Nilai Sumatif per Mata Pelajaran
                </h2>
                <p className="mt-0.5 text-xs text-[#3D4343]">
                  Persentase siswa yang telah memiliki nilai akhir rapor pada setiap mapel wajib.
                </p>
              </div>
              <span className="rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 px-2.5 py-1 font-mono-num text-xs font-semibold text-[#264790]">
                Rata-rata {gradingProgress}%
              </span>
            </div>

            {subjectBars.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#3D4343]">
                Belum ada mata pelajaran wajib terdaftar.
              </div>
            ) : (
              <div className="mt-5 overflow-x-auto pb-1">
                <div
                  className="grid items-end gap-3 min-w-[360px]"
                  style={{
                    gridTemplateColumns: `repeat(${subjectBars.length}, minmax(44px, 1fr))`,
                  }}
                >
                  {subjectBars.map((bar) => {
                    const isFull = bar.pct === 100;
                    const isEmpty = bar.pct === 0;
                    const barHeightPx = isEmpty ? 28 : Math.max(32, Math.round((bar.pct / 100) * 116));
                    return (
                      <button
                        key={bar.id}
                        type="button"
                        onClick={() => onNavigate('summative')}
                        title={`${bar.nama}: ${bar.filled}/${bar.total} siswa (${bar.pct}%)`}
                        className="group flex flex-col items-center gap-2 focus:outline-none"
                      >
                        <span className="rounded-md border border-[#E9EAEA] bg-white px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#3D4343] group-hover:border-[#264790]/40 group-hover:text-[#264790]">
                          {bar.pct}%
                        </span>
                        <div className="flex h-[120px] w-full items-end justify-center">
                          <div
                            className={`w-10 sm:w-11 rounded-full transition-all duration-300 group-hover:opacity-90 ${
                              isEmpty
                                ? 'border border-[#3D4343]/20 bg-[repeating-linear-gradient(135deg,#E9EAEA,#E9EAEA_4px,#ffffff_4px,#ffffff_8px)]'
                                : isFull
                                  ? 'bg-[#264790]'
                                  : 'bg-[#3B5FB1]'
                            }`}
                            style={{ height: `${barHeightPx}px` }}
                          />
                        </div>
                        <span className="w-full truncate text-center font-mono-num text-[11px] font-semibold text-[#3D4343] group-hover:text-[#264790]">
                          {bar.kode}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Card: Identitas & Cetak Cepat */}
          <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-[#E9EAEA] bg-white p-5">
            <div>
              <div className="text-xs font-semibold text-[#264790]">Ringkasan Kelas &amp; Cetak</div>
              <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[#141616]">
                Kelas {state.school.kelas} · Semester {state.school.semester}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#3D4343]">
                Wali Kelas: <strong className="text-[#141616]">{state.school.waliKelas || '-'}</strong>
                <br />
                Tahun Pelajaran {state.school.tahunPelajaran}
              </p>
              <div className="mt-3 rounded-xl border border-[#E9EAEA] bg-[#E9EAEA]/35 px-3.5 py-2.5 text-xs text-[#3D4343]">
                Tema Kokurikuler: <strong className="text-[#141616]">{state.kokurikulerConfig.tema || '-'}</strong>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <button
                type="button"
                onClick={() => onNavigate('report-print')}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#264790] to-[#3B5FB1] px-4 text-sm font-semibold text-white shadow-xs hover:opacity-95 transition-opacity"
              >
                <Printer className="h-4 w-4" />
                <span>Buka Nilai Rapor</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mutation-print')}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-[#E9EAEA] bg-white px-4 text-xs font-semibold text-[#3D4343] hover:bg-[#E9EAEA]/45 hover:text-[#141616] transition-colors"
              >
                <span>Cetak Mutasi Sekolah</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Row: Alur Penyusunan List (6 Modul) + Semi-Circular Gauge */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: Alur Penyusunan Rapor Terintegrasi */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E9EAEA] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9EAEA] pb-3.5">
              <div>
                <h2 className="font-display text-base font-bold text-[#141616]">
                  Alur Penyusunan Rapor Terintegrasi
                </h2>
                <p className="mt-0.5 text-xs text-[#3D4343]">
                  Seluruh data sekolah, siswa, ruang lingkup, TP, nilai sumatif, formatif, dan kokurikuler saling terhubung otomatis.
                </p>
              </div>
            </div>

            <div className="mt-2 divide-y divide-[#E9EAEA]">
              {workflowSteps.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => onNavigate(item.section)}
                    className="group flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[#E9EAEA]/25 rounded-lg px-2 -mx-2"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          item.done ? 'bg-[#CFDEFF] text-[#264790]' : 'bg-[#fce8e8] text-[#e42d35]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-[#141616] group-hover:text-[#264790]">
                          <span className="font-mono-num text-xs text-[#3D4343]/70">{item.step}</span>
                          <span className="truncate">{item.title}</span>
                          {item.done && (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#3B5FB1]" />
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#3D4343]">{item.desc}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                          item.statusTone === 'done'
                            ? 'border-[#3B5FB1]/30 bg-[#CFDEFF] text-[#264790]'
                            : item.statusTone === 'progress'
                              ? 'border-[#E9EAEA] bg-[#E9EAEA]/70 text-[#141616]'
                              : 'border-[#e42d35]/25 bg-[#fce8e8] text-[#D1000A]'
                        }`}
                      >
                        {item.statusLabel}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#3D4343]/60 group-hover:text-[#264790]" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Semi-Circular Progress Gauge */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-[#E9EAEA] bg-white p-5">
            <div>
              <h2 className="font-display text-base font-bold text-[#141616]">
                Kelengkapan Penilaian
              </h2>
              <p className="mt-0.5 text-xs text-[#3D4343]">
                Ringkasan keterisian asesmen sumatif dan formatif untuk {state.students.length} siswa × {state.subjects.length} mapel.
              </p>
            </div>

            <div className="my-4 flex flex-col items-center">
              <div className="relative w-full max-w-[250px]">
                <svg viewBox="0 0 200 118" className="w-full overflow-visible" aria-hidden="true">
                  <defs>
                    <pattern
                      id="pendingGaugeStripe"
                      width="6"
                      height="6"
                      patternTransform="rotate(45 0 0)"
                      patternUnits="userSpaceOnUse"
                    >
                      <rect width="6" height="6" fill="#ffffff" />
                      <line x1="0" y1="0" x2="0" y2="6" stroke="#D2D5D5" strokeWidth="2.5" />
                    </pattern>
                  </defs>

                  {/* Striped Background Track */}
                  <path
                    d="M 22 102 A 78 78 0 0 1 178 102"
                    fill="none"
                    stroke="url(#pendingGaugeStripe)"
                    strokeWidth="22"
                    strokeLinecap="round"
                  />

                  {/* Partial (Sumatif or Formative only) */}
                  {filledUpToPartialFrac > 0 && (
                    <path
                      d="M 22 102 A 78 78 0 0 1 178 102"
                      fill="none"
                      stroke="#3B5FB1"
                      strokeWidth="22"
                      strokeLinecap="round"
                      strokeDasharray={`${semiCircumference * filledUpToPartialFrac} ${semiCircumference}`}
                    />
                  )}

                  {/* Complete (Sumatif & Formative) */}
                  {completeFrac > 0 && (
                    <path
                      d="M 22 102 A 78 78 0 0 1 178 102"
                      fill="none"
                      stroke="#264790"
                      strokeWidth="22"
                      strokeLinecap="round"
                      strokeDasharray={`${semiCircumference * completeFrac} ${semiCircumference}`}
                    />
                  )}
                </svg>

                <div className="absolute inset-x-0 bottom-1 text-center">
                  <div className="font-mono-num text-3xl font-extrabold tracking-tight text-[#141616]">
                    {gradingProgress}%
                  </div>
                  <div className="text-xs font-medium text-[#3D4343]">
                    Sumatif Terisi ({gradedPairs}/{totalPairs})
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-[#E9EAEA] pt-3.5 text-xs text-[#3D4343]">
              <div className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#264790]" />
                <span>Lengkap ({completePairs})</span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#3B5FB1]" />
                <span>Sebagian ({partialPairs})</span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-[#3D4343]/30 bg-[repeating-linear-gradient(135deg,#D2D5D5,#D2D5D5_2px,#ffffff_2px,#ffffff_4px)]" />
                <span>Belum ({emptyPairs})</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions, Cloud Sync & Backup */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-[#E9EAEA] bg-white p-5">
          <h3 className="font-display text-base font-semibold text-[#141616]">
            Akses Cepat Penilaian & Rekap
          </h3>
          <p className="mt-1 text-sm text-[#3D4343]">
            Lanjutkan pengisian asesmen formatif, ekstrakurikuler, atau leger kelas.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('formative')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 px-3 text-xs font-medium text-[#141616] hover:border-[#264790]/35 hover:bg-[#CFDEFF] hover:text-[#264790] transition-colors"
            >
              <span>Asesmen Formatif (KKTP)</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('extracurricular')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 px-3 text-xs font-medium text-[#141616] hover:border-[#264790]/35 hover:bg-[#CFDEFF] hover:text-[#264790] transition-colors"
            >
              <Award className="h-3.5 w-3.5 text-[#e42d35]" />
              <span>Nilai Ekstrakurikuler</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rekap')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 px-3 text-xs font-medium text-[#141616] hover:border-[#264790]/35 hover:bg-[#CFDEFF] hover:text-[#264790] transition-colors"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#264790]" />
              <span>Leger Rekap Nilai</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#E9EAEA] bg-white p-5">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-[#264790] shrink-0" />
            <h3 className="font-display text-base font-semibold text-[#141616]">
              Sinkronisasi Cloud Firebase
            </h3>
          </div>
          {authReady && user ? (
            <div className="mt-1.5 space-y-3">
              <p className="text-sm text-[#3D4343]">
                Masuk sebagai <span className="font-medium text-[#141616]">{user.email}</span>.
                {lastSyncedAt
                  ? ` Tersinkron pukul ${lastSyncedAt.toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}.`
                  : cloudStatus === 'connecting'
                    ? ' Sedang menyambungkan ke Firestore...'
                    : ' Perubahan tersimpan otomatis ke cloud.'}
              </p>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white px-3 text-xs font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45 hover:text-[#141616]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar dari Akun Google</span>
              </button>
            </div>
          ) : (
            <div className="mt-1.5 space-y-3">
              <p className="text-sm text-[#3D4343]">
                Saat ini data tersimpan di browser lokal. Masuk dengan Google untuk menyimpan dan menyinkronkan data ke cloud.
              </p>
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogle()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-3.5 text-xs font-medium text-white hover:bg-[#3B5FB1] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{signingIn ? 'Membuka Google...' : 'Masuk dengan Google'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E9EAEA] bg-white p-5">
          <h3 className="font-display text-base font-semibold text-[#141616]">
            Cadangan & Pemulihan Data (JSON / CSV)
          </h3>
          <p className="mt-1 text-sm text-[#3D4343]">
            Ekspor atau impor seluruh data rapor ke berkas JSON atau CSV untuk backup mandiri.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportJsonBackup}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white px-3 text-xs font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45 hover:text-[#141616] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Ekspor JSON</span>
            </button>
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white px-3 text-xs font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45 hover:text-[#141616] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Impor JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsvBackup}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#3B5FB1]/40 bg-[#CFDEFF] px-3 text-xs font-medium text-[#264790] hover:bg-[#3B5FB1]/20 whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Ekspor CSV</span>
            </button>
            <button
              type="button"
              onClick={() => csvInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#3B5FB1]/40 bg-[#CFDEFF] px-3 text-xs font-medium text-[#264790] hover:bg-[#3B5FB1]/20 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Impor CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                resetToSample();
                setNotice('Data contoh awal berhasil dimuat ulang.');
                setTimeout(() => setNotice(null), 3500);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e42d35]/25 bg-[#fce8e8] px-3 text-xs font-medium text-[#D1000A] hover:bg-[#fce8e8]/80 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Data Contoh</span>
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJsonBackup}
              className="hidden"
            />
            <input
              ref={csvInputRef}
              type="file"
              accept="text/csv,.csv"
              onChange={handleImportCsvBackup}
              className="hidden"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

import {
  ArrowUpDown,
  Download,
  FileSpreadsheet,
  Filter,
  Loader2,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useRaport } from '../context/RaportContext';
import { PaperSize } from '../types/rapor';
import {
  computeStudentSummaryStats,
  computeSubjectFinalScore,
  getSubjectAverageKB,
} from '../utils/calculations';
import {
  PAPER_DIMENSIONS_MM,
  exportSheetsToPdf,
  injectDynamicPageStyle,
  resolveEffectiveFont,
} from '../utils/pdfExport';

type RankFilterMode = 'all' | 'top3' | 'top5' | 'top10' | 'specific';
type SortMode = 'no' | 'rank-asc' | 'rank-desc' | 'name-asc';

export function RekapNilaiPage() {
  const { state } = useRaport();
  const sheetRef = useRef<HTMLDivElement>(null);

  const [nameQuery, setNameQuery] = useState('');
  const [rankFilter, setRankFilter] = useState<RankFilterMode>('all');
  const [specificRank, setSpecificRank] = useState<string>('1');
  const [sortMode, setSortMode] = useState<SortMode>('no');
  const [legerPaper, setLegerPaper] = useState<PaperSize>(state.printPreferences.paperSize);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  const allRows = useMemo(() => {
    const raw = state.students.map((stu) => {
      const scores: Record<string, number | null> = {};
      for (const subj of state.subjects) {
        scores[subj.id] = computeSubjectFinalScore(
          subj,
          state.summative[subj.id]?.[stu.id],
          state.weights,
          stu.agama
        );
      }
      const stats = computeStudentSummaryStats(stu, state.subjects, state.summative, state.weights);
      return {
        student: stu,
        scores,
        total: stats.total,
        average: stats.average,
      };
    });

    // Compute dense/sequential rank across ALL students based on average & total
    const rankedPool = [...raw]
      .filter((r) => r.average !== null)
      .sort((a, b) => {
        const avgDiff = (b.average ?? -1) - (a.average ?? -1);
        if (avgDiff !== 0) return avgDiff;
        return b.total - a.total;
      });
    const rankMap = new Map<string, number>();
    rankedPool.forEach((r, idx) => rankMap.set(r.student.id, idx + 1));

    return raw.map((r) => ({
      ...r,
      rank: r.average !== null ? rankMap.get(r.student.id) ?? null : null,
    }));
  }, [state.students, state.subjects, state.summative, state.weights]);

  const filteredRows = useMemo(() => {
    const q = nameQuery.trim().toLowerCase();
    const targetRankNum = Number(specificRank);

    const matched = allRows.filter((r) => {
      if (q) {
        const nameMatch = r.student.namaSiswa.toLowerCase().includes(q);
        const nisnMatch = r.student.nisn.toLowerCase().includes(q);
        const nisMatch = r.student.noInduk.toLowerCase().includes(q);
        if (!nameMatch && !nisnMatch && !nisMatch) return false;
      }

      if (rankFilter === 'top3') {
        if (r.rank === null || r.rank > 3) return false;
      } else if (rankFilter === 'top5') {
        if (r.rank === null || r.rank > 5) return false;
      } else if (rankFilter === 'top10') {
        if (r.rank === null || r.rank > 10) return false;
      } else if (rankFilter === 'specific') {
        if (!Number.isFinite(targetRankNum) || targetRankNum < 1) return false;
        if (r.rank !== targetRankNum) return false;
      }

      return true;
    });

    const sorted = [...matched];
    if (sortMode === 'rank-asc') {
      sorted.sort((a, b) => (a.rank ?? 9999) - (b.rank ?? 9999));
    } else if (sortMode === 'rank-desc') {
      sorted.sort((a, b) => {
        if (a.rank === null && b.rank === null) return a.student.no - b.student.no;
        if (a.rank === null) return 1;
        if (b.rank === null) return -1;
        return b.rank - a.rank;
      });
    } else if (sortMode === 'name-asc') {
      sorted.sort((a, b) => a.student.namaSiswa.localeCompare(b.student.namaSiswa, 'id'));
    } else {
      sorted.sort((a, b) => a.student.no - b.student.no);
    }

    return sorted;
  }, [allRows, nameQuery, rankFilter, specificRank, sortMode]);

  const subjectStats = useMemo(() => {
    const avg: Record<string, number | null> = {};
    const max: Record<string, number | null> = {};
    const min: Record<string, number | null> = {};

    for (const subj of state.subjects) {
      const vals = filteredRows
        .map((r) => r.scores[subj.id])
        .filter((v): v is number => v !== null);
      if (vals.length > 0) {
        avg[subj.id] = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
        max[subj.id] = Math.max(...vals);
        min[subj.id] = Math.min(...vals);
      } else {
        avg[subj.id] = null;
        max[subj.id] = null;
        min[subj.id] = null;
      }
    }
    return { avg, max, min };
  }, [filteredRows, state.subjects]);

  const hasActiveFilter =
    nameQuery.trim() !== '' || rankFilter !== 'all' || sortMode !== 'no';

  const handleResetFilters = () => {
    setNameQuery('');
    setRankFilter('all');
    setSpecificRank('1');
    setSortMode('no');
  };

  const handleExportCSV = () => {
    const headers = [
      'No',
      'Nama Siswa',
      ...state.subjects.map((s) => s.kode || s.nama),
      'Jumlah',
      'Rata-rata',
      'Peringkat',
    ];
    const csvRows = [headers.join(',')];
    for (const r of filteredRows) {
      const cols = [
        r.student.no,
        `"${r.student.namaSiswa}"`,
        ...state.subjects.map((s) => r.scores[s.id] ?? ''),
        r.total,
        r.average ?? '',
        r.rank ?? '',
      ];
      csvRows.push(cols.join(','));
    }
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leger-nilai-kelas-${state.school.kelas.replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    const cleanup = injectDynamicPageStyle(legerPaper, 'landscape', '10mm');
    setPrintNotice(null);
    try {
      window.print();
    } catch {
      setPrintNotice(
        'Dialog cetak browser diblokir di pratinjau. Gunakan tombol Unduh PDF Leger di samping untuk menyimpan berkas siap cetak.'
      );
    } finally {
      setTimeout(cleanup, 1200);
    }
  };

  const handleDownloadPdf = async () => {
    if (!sheetRef.current) return;
    setIsExportingPdf(true);
    setPrintNotice(null);
    try {
      const slug = state.school.kelas.toLowerCase().replace(/\s+/g, '-') || 'kelas';
      await exportSheetsToPdf(
        [sheetRef.current],
        legerPaper,
        `leger-nilai-${slug}.pdf`,
        undefined,
        'landscape'
      );
    } catch {
      setPrintNotice('Gagal membuat berkas PDF Leger. Silakan coba lagi.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const documentFont = resolveEffectiveFont(state.printPreferences);

  // Landscape paper width & proportional responsive column layout
  const landscapePaperWidthMm = PAPER_DIMENSIONS_MM[legerPaper].height;
  const subjectCount = Math.max(1, state.subjects.length);
  const isDense = subjectCount >= 12;
  const isMediumDense = subjectCount >= 8 && subjectCount < 12;

  const noColPct = isDense ? 3.5 : 4;
  const nameColPct = isDense ? 17.5 : isMediumDense ? 20 : 24;
  const summaryColPct = isDense ? 5.5 : isMediumDense ? 6.5 : 7;
  const remainingPct = Math.max(
    20,
    100 - noColPct - nameColPct - summaryColPct * 3
  );
  const subjectColPct = remainingPct / subjectCount;

  const tableFontClass = isDense
    ? 'text-[9.5px] leading-tight'
    : isMediumDense
      ? 'text-[10.5px] leading-tight'
      : 'text-xs leading-snug';
  const cellPadClass = isDense ? 'px-0.5 py-1' : isMediumDense ? 'px-1 py-1.5' : 'px-2 py-1.5';
  const headPadClass = isDense ? 'px-0.5 py-1.5' : isMediumDense ? 'px-1 py-1.5' : 'px-2 py-2';

  return (
    <div className="space-y-5">
      {/* Toolbar Header */}
      <div className="no-print flex flex-col gap-4 rounded-xl border border-[#E9EAEA] bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[#141616]">
            Rekap Nilai Akhir (Leger Kelas)
          </h1>
          <p className="mt-0.5 text-sm text-[#3D4343]">
            Daftar kumpulan nilai akhir seluruh mapel wajib Kelas {state.school.kelas} · Semester{' '}
            {state.school.semester} · Format cetak lanskap resmi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={legerPaper}
            onChange={(e) => setLegerPaper(e.target.value as PaperSize)}
            aria-label="Ukuran kertas cetak leger"
            className="h-9 rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-xs font-medium text-[#141616] focus:border-[#264790] focus:outline-none"
          >
            <option value="A4">A4 Lanskap</option>
            <option value="F4">F4 Lanskap</option>
            <option value="Letter">Letter Lanskap</option>
          </select>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white px-3 text-xs font-medium text-[#141616] hover:bg-[#E9EAEA]/45 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#3D4343]" />
            <span>Ekspor CSV</span>
          </button>

          <button
            type="button"
            disabled={isExportingPdf}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#3B5FB1]/45 bg-[#CFDEFF] px-3 text-xs font-semibold text-[#264790] hover:bg-[#3B5FB1]/20 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isExportingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>{isExportingPdf ? 'Membuat PDF...' : 'Unduh PDF'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-3.5 text-xs font-semibold text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak Leger</span>
          </button>
        </div>
      </div>

      {printNotice && (
        <div className="no-print rounded-lg border border-[#e42d35]/35 bg-[#fce8e8] px-4 py-3 text-sm text-[#D1000A]">
          {printNotice}
        </div>
      )}

      {/* Filter Bar: Nama & Peringkat */}
      <div className="no-print rounded-xl border border-[#E9EAEA] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center lg:flex-1">
            {/* Filter Nama / NISN */}
            <div className="relative min-w-[240px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3D4343]/60" />
              <input
                type="text"
                value={nameQuery}
                onChange={(e) => setNameQuery(e.target.value)}
                placeholder="Cari nama siswa, NIS, atau NISN..."
                aria-label="Filter nama siswa"
                className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white pl-9 pr-3 text-sm text-[#141616] placeholder:text-[#3D4343]/50 focus:border-[#264790] focus:outline-none"
              />
            </div>

            {/* Filter Peringkat */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-[#3D4343]/70 shrink-0" />
              <select
                value={rankFilter}
                onChange={(e) => setRankFilter(e.target.value as RankFilterMode)}
                aria-label="Filter peringkat"
                className="h-9 rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
              >
                <option value="all">Semua Peringkat</option>
                <option value="top3">Peringkat 3 Besar (1–3)</option>
                <option value="top5">Peringkat 5 Besar (1–5)</option>
                <option value="top10">Peringkat 10 Besar (1–10)</option>
                <option value="specific">Peringkat Tertentu...</option>
              </select>

              {rankFilter === 'specific' && (
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, state.students.length)}
                  value={specificRank}
                  onChange={(e) => setSpecificRank(e.target.value)}
                  aria-label="Nomor peringkat tertentu"
                  className="h-9 w-20 rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-center font-mono-num text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              )}
            </div>

            {/* Urutkan */}
            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-4 w-4 text-[#3D4343]/70 shrink-0" />
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Urutkan baris"
                className="h-9 rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
              >
                <option value="no">Urut No. Absen</option>
                <option value="rank-asc">Urut Peringkat (1 → Terakhir)</option>
                <option value="rank-desc">Urut Peringkat (Terakhir → 1)</option>
                <option value="name-asc">Urut Nama Siswa (A → Z)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 lg:justify-end">
            <span className="text-xs font-medium text-[#3D4343] whitespace-nowrap">
              Menampilkan{' '}
              <strong className="font-mono-num text-[#141616]">{filteredRows.length}</strong> dari{' '}
              <strong className="font-mono-num text-[#141616]">{allRows.length}</strong> siswa
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 px-2.5 text-xs font-medium text-[#141616] hover:bg-[#E9EAEA]/70 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Printable Official Leger Sheet */}
      <div
        ref={sheetRef}
        style={{
          fontFamily: documentFont,
          maxWidth: `${landscapePaperWidthMm}mm`,
        }}
        className="leger-sheet mx-auto w-full rounded-xl border border-slate-200 bg-white p-4 sm:p-6 text-slate-950"
      >
        {/* Official Leger Header */}
        <div className="mb-3 border-b-2 border-slate-900 pb-2.5 text-center">
          <div className="text-sm sm:text-base font-bold uppercase tracking-wide">
            DAFTAR KUMPULAN NILAI (LEGER) HASIL BELAJAR PESERTA DIDIK
          </div>
          <div className="mt-0.5 text-xs sm:text-sm font-semibold uppercase">
            {state.school.namaSekolah}
          </div>
        </div>

        {/* 2-Column Metadata */}
        <div className="mb-3 grid grid-cols-1 gap-x-8 gap-y-1 text-xs sm:grid-cols-2">
          <div className="space-y-0.5">
            <div className="flex">
              <span className="w-32 shrink-0 font-medium">Nama Sekolah</span>
              <span>: {state.school.namaSekolah}</span>
            </div>
            <div className="flex">
              <span className="w-32 shrink-0 font-medium">NPSN / NIS</span>
              <span>
                : {state.school.npsn || '-'} / {state.school.nis || '-'}
              </span>
            </div>
            <div className="flex">
              <span className="w-32 shrink-0 font-medium">Alamat</span>
              <span>: {state.school.alamatSekolah || '-'}</span>
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="flex">
              <span className="w-32 shrink-0 font-medium">Kelas / Fase</span>
              <span>
                : {state.school.kelas} / Fase {state.school.fase}
              </span>
            </div>
            <div className="flex">
              <span className="w-32 shrink-0 font-medium">Semester / TA</span>
              <span>
                : {state.school.semester === '1' ? '1 (Ganjil)' : '2 (Genap)'} ·{' '}
                {state.school.tahunPelajaran}
              </span>
            </div>
            <div className="flex">
              <span className="w-32 shrink-0 font-medium">Wali Kelas</span>
              <span>: {state.school.waliKelas || '-'}</span>
            </div>
          </div>
        </div>

        {/* Leger Table - Table Fixed & Responsive to Selected Paper Size */}
        <div className="leger-table-wrap w-full">
          <table className={`leger-table w-full table-fixed border-collapse border border-slate-900 ${tableFontClass}`}>
            <colgroup>
              <col style={{ width: `${noColPct}%` }} />
              <col style={{ width: `${nameColPct}%` }} />
              {state.subjects.map((subj) => (
                <col key={subj.id} style={{ width: `${subjectColPct}%` }} />
              ))}
              <col style={{ width: `${summaryColPct}%` }} />
              <col style={{ width: `${summaryColPct}%` }} />
              <col style={{ width: `${summaryColPct}%` }} />
            </colgroup>
            <thead>
              <tr
                style={{ backgroundColor: state.printPreferences.tableHeaderBg || '#ddebf7' }}
                className="font-semibold text-slate-950"
              >
                <th className={`border border-slate-900 ${headPadClass} text-center`}>No</th>
                <th className={`border border-slate-900 ${headPadClass} text-left`}>
                  Nama Peserta Didik
                </th>
                {state.subjects.map((subj) => (
                  <th
                    key={subj.id}
                    className={`border border-slate-900 ${headPadClass} text-center break-words`}
                    title={subj.nama}
                  >
                    <div className="leading-tight break-words">
                      {subj.kode || subj.nama.slice(0, 6)}
                    </div>
                    <div className="mt-0.5 text-[9px] font-normal text-slate-700 tabular-nums">
                      KB {getSubjectAverageKB(subj)}
                    </div>
                  </th>
                ))}
                <th className={`border border-slate-900 ${headPadClass} text-center break-words`}>
                  Jumlah
                </th>
                <th className={`border border-slate-900 ${headPadClass} text-center break-words`}>
                  Rata-rata
                </th>
                <th className={`border border-slate-900 ${headPadClass} text-center break-words`}>
                  Peringkat
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={state.subjects.length + 5}
                    className="border border-slate-900 px-4 py-8 text-center text-slate-500"
                  >
                    Tidak ada peserta didik yang sesuai dengan filter nama atau peringkat.
                  </td>
                </tr>
              ) : (
                filteredRows.map((r) => (
                  <tr key={r.student.id} className="hover:bg-slate-50/70">
                    <td className={`border border-slate-900 ${cellPadClass} text-center tabular-nums`}>
                      {r.student.no}
                    </td>
                    <td className={`border border-slate-900 ${cellPadClass} font-medium text-slate-950 break-words`}>
                      {r.student.namaSiswa}
                    </td>
                    {state.subjects.map((subj) => {
                      const score = r.scores[subj.id];
                      const kb = getSubjectAverageKB(subj, r.student.agama);
                      const below = score !== null && score < kb;
                      return (
                        <td
                          key={subj.id}
                          className={`border border-slate-900 ${cellPadClass} text-center tabular-nums ${
                            below ? 'font-bold text-[#D1000A] bg-[#fce8e8] print:bg-transparent' : ''
                          }`}
                        >
                          {score ?? '-'}
                        </td>
                      );
                    })}
                    <td className={`border border-slate-900 ${cellPadClass} text-center tabular-nums font-semibold`}>
                      {r.total || '-'}
                    </td>
                    <td className={`border border-slate-900 ${cellPadClass} text-center tabular-nums font-bold`}>
                      {r.average ?? '-'}
                    </td>
                    <td className={`border border-slate-900 ${cellPadClass} text-center tabular-nums font-bold`}>
                      {r.rank ?? '-'}
                    </td>
                  </tr>
                ))
              )}

              {/* Summary Footer Rows */}
              {filteredRows.length > 0 && (
                <>
                  <tr className="bg-slate-50 font-semibold">
                    <td colSpan={2} className={`border border-slate-900 ${cellPadClass} text-right`}>
                      Rata-rata Nilai
                    </td>
                    {state.subjects.map((subj) => (
                      <td
                        key={subj.id}
                        className={`border border-slate-900 ${cellPadClass} text-center tabular-nums`}
                      >
                        {subjectStats.avg[subj.id] ?? '-'}
                      </td>
                    ))}
                    <td colSpan={3} className={`border border-slate-900 ${cellPadClass} text-center`}>
                      {filteredRows.length} Siswa
                    </td>
                  </tr>
                  <tr className="bg-slate-50/60">
                    <td colSpan={2} className={`border border-slate-900 ${cellPadClass} text-right font-medium`}>
                      Nilai Tertinggi
                    </td>
                    {state.subjects.map((subj) => (
                      <td
                        key={subj.id}
                        className={`border border-slate-900 ${cellPadClass} text-center tabular-nums`}
                      >
                        {subjectStats.max[subj.id] ?? '-'}
                      </td>
                    ))}
                    <td colSpan={3} rowSpan={2} className={`border border-slate-900 ${cellPadClass} text-center text-[9.5px] leading-tight text-slate-600`}>
                      Peringkat dihitung dari rata-rata seluruh siswa di kelas.
                    </td>
                  </tr>
                  <tr className="bg-slate-50/60">
                    <td colSpan={2} className={`border border-slate-900 ${cellPadClass} text-right font-medium`}>
                      Nilai Terendah
                    </td>
                    {state.subjects.map((subj) => (
                      <td
                        key={subj.id}
                        className={`border border-slate-900 ${cellPadClass} text-center tabular-nums`}
                      >
                        {subjectStats.min[subj.id] ?? '-'}
                      </td>
                    ))}
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* Official Signature Footer */}
        <div className="avoid-break mt-6 grid grid-cols-2 gap-8 px-6 text-xs">
          <div className="text-center">
            <div>Mengetahui,</div>
            <div>Kepala Sekolah</div>
            <div className="h-14" />
            <div className="font-semibold underline">{state.school.kepalaSekolah || '........................'}</div>
            <div>NIP. {state.school.nipKepalaSekolah || '-'}</div>
          </div>

          <div className="text-center">
            <div>
              {state.school.kabupatenKota || '................'}, {state.school.tanggalRaport}
            </div>
            <div>Wali Kelas {state.school.kelas}</div>
            <div className="h-14" />
            <div className="font-semibold underline">{state.school.waliKelas || '........................'}</div>
            <div>NIP. {state.school.nipWaliKelas || '-'}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

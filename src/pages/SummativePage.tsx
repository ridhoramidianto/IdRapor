import { Download, Loader2, Printer, SlidersHorizontal, Users } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SubjectSelect } from '../components/SubjectSelect';
import { useRaport } from '../context/RaportContext';
import { PaperSize } from '../types/rapor';
import {
  computeSubjectFinalScore,
  formatAgamaDisplay,
  getEffectiveSubjectUnits,
  getSubjectAverageKB,
  getUnitScoreSource,
  isSubjectReligionBased,
  normalizeAgama,
} from '../utils/calculations';
import {
  PAPER_DIMENSIONS_MM,
  exportSheetsToPdf,
  injectDynamicPageStyle,
  resolveEffectiveFont,
} from '../utils/pdfExport';

function parseScoreInput(raw: string): number | null {
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits === '') return null;
  const n = Number(digits);
  if (Number.isNaN(n)) return null;
  return Math.min(100, Math.max(0, Math.round(n)));
}

export function SummativePage() {
  const {
    state,
    updateSubject,
    updateWeights,
    updateSummativeUnitScore,
    updateSummativeExamScore,
  } = useRaport();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    state.subjects[0]?.id ?? ''
  );
  const [selectedAgama, setSelectedAgama] = useState<string>('Islam');
  const [showWeights, setShowWeights] = useState(false);
  const [showPrintInfo, setShowPrintInfo] = useState(false);
  const [printPaper, setPrintPaper] = useState<PaperSize>(state.printPreferences.paperSize);
  const [printOrientation, setPrintOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const [pendingManualOverwrite, setPendingManualOverwrite] = useState<{
    subjectId: string;
    studentId: string;
    studentName: string;
    unitId: string;
    unitLabel: string;
    field: 'uh' | 'tugas';
    nextValue: number;
    manualValue: number;
  } | null>(null);
  const printSheetRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  useEffect(() => {
    if (!state.subjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(state.subjects[0]?.id ?? '');
    }
  }, [state.subjects, selectedSubjectId]);

  const subject = state.subjects.find((s) => s.id === selectedSubjectId);
  const isReligionMode = subject ? isSubjectReligionBased(subject) : false;

  const { religionTabs, studentCountsByNorm } = useMemo(() => {
    const counts = new Map<string, number>();
    const ordered: string[] = [];
    const seenNorms = new Set<string>();

    const pushAgama = (raw: string | undefined) => {
      const disp = formatAgamaDisplay(raw);
      const norm = normalizeAgama(disp);
      if (!norm || seenNorms.has(norm)) return;
      seenNorms.add(norm);
      ordered.push(disp);
    };

    for (const stu of state.students) {
      const disp = formatAgamaDisplay(stu.agama);
      const norm = normalizeAgama(disp);
      if (norm) {
        counts.set(norm, (counts.get(norm) ?? 0) + 1);
        pushAgama(disp);
      }
    }

    if (subject) {
      for (const u of subject.units) {
        if (u.agama?.trim()) {
          pushAgama(u.agama);
        }
      }
    }

    if (ordered.length === 0) {
      ordered.push('Islam');
    }

    return { religionTabs: ordered, studentCountsByNorm: counts };
  }, [state.students, subject]);

  useEffect(() => {
    if (!isReligionMode || religionTabs.length === 0) return;
    const currentNorm = normalizeAgama(selectedAgama);
    const hasMatch = religionTabs.some((r) => normalizeAgama(r) === currentNorm);
    if (!hasMatch) {
      setSelectedAgama(religionTabs[0]);
    }
  }, [isReligionMode, religionTabs, selectedAgama]);

  const displayedStudents = useMemo(() => {
    if (!isReligionMode) return state.students;
    const targetNorm = normalizeAgama(selectedAgama);
    return state.students.filter((stu) => normalizeAgama(stu.agama) === targetNorm);
  }, [state.students, isReligionMode, selectedAgama]);

  const displayedUnits = useMemo(() => {
    if (!subject) return [];
    return isReligionMode
      ? getEffectiveSubjectUnits(subject, selectedAgama)
      : subject.units;
  }, [subject, isReligionMode, selectedAgama]);

  const avgKB = subject
    ? getSubjectAverageKB(subject, isReligionMode ? selectedAgama : undefined)
    : 75;
  const totalWeights =
    state.weights.lingkupWeight + state.weights.utsWeight + state.weights.uasWeight;

  const totalScoreCols = subject ? displayedUnits.length * 2 + 2 : 0;
  const totalRows = displayedStudents.length;

  const handleToggleReligionMode = () => {
    if (!subject) return;
    const nextVal = !isSubjectReligionBased(subject);
    const fallbackAgama = religionTabs[0] || 'Islam';
    const updatedUnits = nextVal
      ? subject.units.map((u) => (u.agama?.trim() ? u : { ...u, agama: fallbackAgama }))
      : subject.units;
    updateSubject({
      ...subject,
      isReligionSubject: nextVal,
      units: updatedUnits,
    });
  };

  const setCellRef = (row: number, col: number) => (el: HTMLInputElement | null) => {
    const key = `${row}:${col}`;
    if (el) {
      cellRefs.current.set(key, el);
    } else {
      cellRefs.current.delete(key);
    }
  };

  const focusCell = (row: number, col: number) => {
    if (row < 0 || row >= totalRows || col < 0 || col >= totalScoreCols) return;
    const target = cellRefs.current.get(`${row}:${col}`);
    if (target) {
      target.focus();
      target.select();
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number
  ) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(rowIdx - 1, colIdx);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusCell(rowIdx + 1, colIdx);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      focusCell(e.shiftKey ? rowIdx - 1 : rowIdx + 1, colIdx);
      return;
    }
    if (e.key === 'ArrowLeft') {
      const el = e.currentTarget;
      const len = el.value.length;
      const selStart = el.selectionStart ?? 0;
      const selEnd = el.selectionEnd ?? len;
      const allSelected = selStart === 0 && selEnd === len;
      if (allSelected || (selStart === 0 && selEnd === 0)) {
        e.preventDefault();
        focusCell(rowIdx, colIdx - 1);
      }
      return;
    }
    if (e.key === 'ArrowRight') {
      const el = e.currentTarget;
      const len = el.value.length;
      const selStart = el.selectionStart ?? len;
      const selEnd = el.selectionEnd ?? len;
      const allSelected = selStart === 0 && selEnd === len;
      if (allSelected || (selStart === len && selEnd === len)) {
        e.preventDefault();
        focusCell(rowIdx, colIdx + 1);
      }
    }
  };

  const handlePrint = () => {
    const cleanup = injectDynamicPageStyle(printPaper, printOrientation, '10mm');
    setPrintNotice(null);
    try {
      window.print();
    } catch {
      setPrintNotice(
        'Dialog cetak browser diblokir di pratinjau. Gunakan tombol Unduh PDF di samping untuk menyimpan berkas siap cetak.'
      );
    } finally {
      setTimeout(cleanup, 1200);
    }
  };

  const handleDownloadPdf = async () => {
    if (!printSheetRef.current || !subject) return;
    setIsExportingPdf(true);
    setPrintNotice(null);
    try {
      const subjSlug =
        (subject.kode || subject.nama)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || 'mapel';
      const agamaSlug = isReligionMode
        ? `-${selectedAgama.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        : '';
      await exportSheetsToPdf(
        [printSheetRef.current],
        printPaper,
        `daftar-nilai-${subjSlug}${agamaSlug}.pdf`,
        undefined,
        printOrientation
      );
    } catch {
      setPrintNotice('Gagal membuat berkas PDF Daftar Nilai. Silakan coba lagi.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const documentFont = resolveEffectiveFont(state.printPreferences);
  const printPaperWidthMm =
    printOrientation === 'landscape'
      ? PAPER_DIMENSIONS_MM[printPaper].height
      : PAPER_DIMENSIONS_MM[printPaper].width;

  const unitCount = displayedUnits.length;
  const isDense = unitCount >= 5;
  const isMediumDense = unitCount >= 3 && unitCount < 5;

  const noColPct = unitCount === 0 ? 5 : isDense ? 3.5 : 4;
  const nameColPct = unitCount === 0 ? 45 : isDense ? 18.5 : isMediumDense ? 21 : 24;
  const raporColPct = unitCount === 0 ? 20 : isDense ? 6.5 : 7.5;
  const scoreSubColCount = unitCount * 2 + 2; // UH + Tugas per unit + UTS + UAS
  const scoreSubColPct =
    Math.max(15, 100 - noColPct - nameColPct - raporColPct) / scoreSubColCount;

  const printTableFontClass = isDense
    ? 'text-[9.5px] leading-tight'
    : isMediumDense
      ? 'text-[10.5px] leading-tight'
      : 'text-xs leading-snug';
  const printCellPadClass = isDense ? 'px-0.5 py-1' : isMediumDense ? 'px-1 py-1.5' : 'px-2 py-1.5';

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 rounded-xl border border-[#E9EAEA] bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[#141616]">
            Daftar Nilai Asesmen Sumatif
          </h1>
          <p className="mt-0.5 text-sm text-[#3D4343]">
            Input nilai UH dan Tugas per Ruang Lingkup serta nilai UTS dan UAS. Nilai Rapor dihitung otomatis.
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:w-auto min-w-0">
          <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:flex-row sm:items-center sm:gap-2 min-w-0">
            <label htmlFor="sum-subject" className="text-xs font-medium text-[#3D4343] shrink-0">
              Mata Pelajaran:
            </label>
            <SubjectSelect
              id="sum-subject"
              subjects={state.subjects}
              value={selectedSubjectId}
              onChange={setSelectedSubjectId}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowWeights((v) => !v)}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-auto transition-colors ${
              showWeights
                ? 'border-[#264790] bg-[#CFDEFF] text-[#264790]'
                : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/45'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Bobot Nilai</span>
          </button>
        </div>
      </div>

      {subject && (
        <div
          className={`no-print rounded-xl border px-5 transition-colors ${
            isReligionMode
              ? 'border-[#3B5FB1]/30 bg-white py-4 space-y-3'
              : 'border-[#E9EAEA] bg-white py-3'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Users
                className={`h-4 w-4 shrink-0 ${
                  isReligionMode ? 'text-[#264790]' : 'text-[#3D4343]/70'
                }`}
              />
              {isReligionMode ? (
                <>
                  <span className="font-semibold text-[#141616]">
                    Filter Agama Siswa (otomatis dari Data Siswa)
                  </span>
                  <span className="text-[#3D4343]">
                    · Menampilkan{' '}
                    <strong className="font-mono-num text-[#264790]">
                      {displayedStudents.length}
                    </strong>{' '}
                    siswa beragama <strong>{selectedAgama}</strong>
                  </span>
                </>
              ) : (
                <>
                  <span className="font-semibold text-[#141616]">Pengelompokan Agama</span>
                  <span className="text-[#3D4343]">
                    · Ruang Lingkup &amp; TP berlaku sama untuk semua siswa
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={isReligionMode}
                onClick={handleToggleReligionMode}
                className={`inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isReligionMode
                    ? 'border-[#264790]/40 bg-[#CFDEFF] text-[#264790] hover:bg-[#CFDEFF]/80'
                    : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/45'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                    isReligionMode ? 'bg-[#264790]' : 'bg-[#3D4343]/30'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform ${
                      isReligionMode ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                <span>{isReligionMode ? 'TP Per Agama: Aktif' : 'Bedakan Per Agama'}</span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={showPrintInfo}
                onClick={() => setShowPrintInfo((v) => !v)}
                className={`inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  showPrintInfo
                    ? 'border-[#264790]/40 bg-[#CFDEFF] text-[#264790] hover:bg-[#CFDEFF]/80'
                    : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/45'
                }`}
              >
                <Printer className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {showPrintInfo ? 'Sembunyikan Info Cetak' : 'Tampilkan Info Cetak'}
                </span>
              </button>
            </div>
          </div>

          {isReligionMode && (
            <div className="flex flex-wrap gap-2 border-t border-[#E9EAEA] pt-3">
              {religionTabs.map((rel) => {
                const count = studentCountsByNorm.get(normalizeAgama(rel)) ?? 0;
                const active = normalizeAgama(rel) === normalizeAgama(selectedAgama);
                return (
                  <button
                    key={rel}
                    type="button"
                    onClick={() => setSelectedAgama(rel)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#264790] bg-[#264790] text-white'
                        : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/50'
                    }`}
                  >
                    <span>{rel}</span>
                    <span
                      className={`font-mono-num text-[11px] ${
                        active ? 'text-[#CFDEFF]' : 'text-[#3D4343]/70'
                      }`}
                    >
                      ({count} siswa)
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {showWeights && (
        <div className="no-print rounded-xl border border-[#E9EAEA] bg-white p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-[#141616]">
                Pengaturan Bobot Nilai Akhir Rapor
              </h2>
              <p className="mt-0.5 text-xs text-[#3D4343]">
                Total bobot saat ini: <span className="font-mono-num font-semibold text-[#264790]">{totalWeights}%</span> (disarankan 100%).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="block text-xs font-medium text-[#3D4343] mb-1">
                  Rata-rata UH & Tugas (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={state.weights.lingkupWeight}
                  onChange={(e) =>
                    updateWeights({
                      ...state.weights,
                      lingkupWeight: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="h-9 w-24 rounded-lg border border-[#E9EAEA] px-3 text-sm font-mono-num text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3D4343] mb-1">UTS (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={state.weights.utsWeight}
                  onChange={(e) =>
                    updateWeights({
                      ...state.weights,
                      utsWeight: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="h-9 w-24 rounded-lg border border-[#E9EAEA] px-3 text-sm font-mono-num text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3D4343] mb-1">UAS (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={state.weights.uasWeight}
                  onChange={(e) =>
                    updateWeights({
                      ...state.weights,
                      uasWeight: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="h-9 w-24 rounded-lg border border-[#E9EAEA] px-3 text-sm font-mono-num text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {showPrintInfo && subject && displayedStudents.length > 0 && (
        <div className="space-y-4">
          <div className="no-print flex flex-col gap-3 rounded-xl border border-[#3B5FB1]/30 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#141616] truncate">
                Pratinjau Cetak · Daftar Nilai {subject.nama}
                {isReligionMode ? ` (${selectedAgama})` : ''}
              </div>
              <p className="mt-0.5 text-xs text-[#3D4343]">
                Siap cetak atau unduh PDF per mata pelajaran sesuai data nilai sumatif di bawah.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                value={printPaper}
                onChange={(e) => setPrintPaper(e.target.value as PaperSize)}
                aria-label="Ukuran kertas cetak daftar nilai"
                className="h-9 rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-xs font-medium text-[#141616] focus:border-[#264790] focus:outline-none"
              >
                <option value="A4">Kertas A4</option>
                <option value="F4">Kertas F4</option>
                <option value="Letter">Kertas Letter</option>
              </select>

              <select
                value={printOrientation}
                onChange={(e) =>
                  setPrintOrientation(e.target.value as 'landscape' | 'portrait')
                }
                aria-label="Orientasi halaman cetak daftar nilai"
                className="h-9 rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-xs font-medium text-[#141616] focus:border-[#264790] focus:outline-none"
              >
                <option value="landscape">Lanskap</option>
                <option value="portrait">Potret</option>
              </select>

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
                <span>Cetak</span>
              </button>
            </div>
          </div>

          {printNotice && (
            <div className="no-print rounded-lg border border-[#e42d35]/35 bg-[#fce8e8] px-4 py-3 text-sm text-[#D1000A]">
              {printNotice}
            </div>
          )}

          {/* Printable Sheet */}
          <div
            ref={printSheetRef}
            style={{
              fontFamily: documentFont,
              maxWidth: `${printPaperWidthMm}mm`,
            }}
            className="leger-sheet mx-auto w-full rounded-xl border border-slate-200 bg-white p-4 sm:p-6 text-slate-950"
          >
            {/* Title Only */}
            <div className="mb-3 border-b-2 border-slate-900 pb-2.5 text-center">
              <div className="text-sm sm:text-base font-bold uppercase tracking-wide">
                Daftar Nilai {subject.nama}
                {isReligionMode ? ` (${selectedAgama})` : ''}
              </div>
            </div>

            {/* Kelas & Wali Kelas Only */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-1 text-xs">
              <div className="flex">
                <span className="w-24 shrink-0 font-medium">Kelas</span>
                <span>: {state.school.kelas}</span>
              </div>
              <div className="flex">
                <span className="w-24 shrink-0 font-medium">Wali Kelas</span>
                <span>: {state.school.waliKelas || '-'}</span>
              </div>
            </div>

            {/* Subject Summative Score Table */}
            <div className="leger-table-wrap w-full">
              <table
                className={`leger-table w-full table-fixed border-collapse border border-slate-900 ${printTableFontClass}`}
              >
                <colgroup>
                  <col style={{ width: `${noColPct}%` }} />
                  <col style={{ width: `${nameColPct}%` }} />
                  {Array.from({ length: scoreSubColCount }).map((_, idx) => (
                    <col key={idx} style={{ width: `${scoreSubColPct}%` }} />
                  ))}
                  <col style={{ width: `${raporColPct}%` }} />
                </colgroup>
                <thead>
                  <tr
                    style={{ backgroundColor: state.printPreferences.tableHeaderBg || '#ddebf7' }}
                    className="font-semibold text-slate-950"
                  >
                    <th
                      rowSpan={displayedUnits.length > 0 ? 3 : 2}
                      className={`border border-slate-900 ${printCellPadClass} text-center`}
                    >
                      No
                    </th>
                    <th
                      rowSpan={displayedUnits.length > 0 ? 3 : 2}
                      className={`border border-slate-900 ${printCellPadClass} text-left`}
                    >
                      Nama Siswa
                    </th>
                    {displayedUnits.length > 0 && (
                      <th
                        colSpan={displayedUnits.length * 2}
                        className={`border border-slate-900 ${printCellPadClass} text-center`}
                      >
                        Asesmen Sumatif Akhir Ruang Lingkup
                        {isReligionMode ? ` — Agama ${selectedAgama}` : ''}
                      </th>
                    )}
                    <th
                      colSpan={2}
                      rowSpan={displayedUnits.length > 0 ? 2 : 1}
                      className={`border border-slate-900 ${printCellPadClass} text-center`}
                    >
                      Asesmen Sumatif Semester
                    </th>
                    <th
                      rowSpan={displayedUnits.length > 0 ? 3 : 2}
                      className={`border border-slate-900 ${printCellPadClass} text-center`}
                    >
                      Nilai Rapor
                    </th>
                  </tr>

                  {displayedUnits.length > 0 && (
                    <tr
                      style={{ backgroundColor: state.printPreferences.tableHeaderBg || '#ddebf7' }}
                      className="font-medium text-slate-950"
                    >
                      {displayedUnits.map((u) => (
                        <th
                          key={u.id}
                          colSpan={2}
                          className={`border border-slate-900 ${printCellPadClass} text-center break-words`}
                        >
                          <div className="font-semibold leading-tight">{u.unitLabel}</div>
                          {u.ruangLingkup && (
                            <div className="text-[9px] font-normal text-slate-700 leading-tight break-words">
                              {u.ruangLingkup}
                            </div>
                          )}
                        </th>
                      ))}
                    </tr>
                  )}

                  <tr
                    style={{ backgroundColor: state.printPreferences.tableHeaderBg || '#ddebf7' }}
                    className="font-semibold text-slate-950"
                  >
                    {displayedUnits.map((u) => (
                      <React.Fragment key={u.id}>
                        <th className={`border border-slate-900 ${printCellPadClass} text-center`}>
                          UH
                        </th>
                        <th className={`border border-slate-900 ${printCellPadClass} text-center`}>
                          Tugas
                        </th>
                      </React.Fragment>
                    ))}
                    <th className={`border border-slate-900 ${printCellPadClass} text-center`}>
                      UTS
                    </th>
                    <th className={`border border-slate-900 ${printCellPadClass} text-center`}>
                      UAS
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {displayedStudents.map((stu) => {
                    const rec = state.summative[subject.id]?.[stu.id];
                    const finalScore = computeSubjectFinalScore(
                      subject,
                      rec,
                      state.weights,
                      stu.agama
                    );
                    const isBelowKB = finalScore !== null && finalScore < avgKB;
                    return (
                      <tr key={stu.id}>
                        <td className={`border border-slate-900 ${printCellPadClass} text-center tabular-nums`}>
                          {stu.no}
                        </td>
                        <td className={`border border-slate-900 ${printCellPadClass} font-medium text-slate-950 break-words`}>
                          {stu.namaSiswa}
                        </td>
                        {displayedUnits.map((u) => {
                          const unitScore = rec?.unitScores?.[u.id];
                          return (
                            <React.Fragment key={u.id}>
                              <td className={`border border-slate-900 ${printCellPadClass} text-center tabular-nums`}>
                                {unitScore?.uh ?? '-'}
                              </td>
                              <td className={`border border-slate-900 ${printCellPadClass} text-center tabular-nums`}>
                                {unitScore?.tugas ?? '-'}
                              </td>
                            </React.Fragment>
                          );
                        })}
                        <td className={`border border-slate-900 ${printCellPadClass} text-center tabular-nums`}>
                          {rec?.uts ?? '-'}
                        </td>
                        <td className={`border border-slate-900 ${printCellPadClass} text-center tabular-nums`}>
                          {rec?.uas ?? '-'}
                        </td>
                        <td
                          className={`border border-slate-900 ${printCellPadClass} text-center tabular-nums font-bold ${
                            isBelowKB ? 'text-[#D1000A] bg-[#fce8e8] print:bg-transparent' : ''
                          }`}
                        >
                          {finalScore ?? '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Signature Footer */}
            <div className="avoid-break mt-6 grid grid-cols-2 gap-8 px-6 text-xs">
              <div className="text-center">
                <div>Mengetahui,</div>
                <div>Kepala Sekolah</div>
                <div className="h-14" />
                <div className="font-semibold underline">
                  {state.school.kepalaSekolah || '........................'}
                </div>
                <div>NIP. {state.school.nipKepalaSekolah || '-'}</div>
              </div>

              <div className="text-center">
                <div>
                  {state.school.kabupatenKota || '................'}, {state.school.tanggalRaport}
                </div>
                <div>Wali Kelas {state.school.kelas}</div>
                <div className="h-14" />
                <div className="font-semibold underline">
                  {state.school.waliKelas || '........................'}
                </div>
                <div>NIP. {state.school.nipWaliKelas || '-'}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {!subject ? (
        <div className="no-print rounded-xl border border-[#E9EAEA] bg-white p-10 text-center text-sm text-[#3D4343]">
          Belum ada mata pelajaran wajib. Tambahkan mata pelajaran di menu Mata Pelajaran & TP.
        </div>
      ) : displayedStudents.length === 0 ? (
        <div className="no-print rounded-xl border border-[#E9EAEA] bg-white p-10 text-center text-sm text-[#3D4343]">
          Belum ada siswa beragama <strong>{selectedAgama}</strong> pada Data Siswa.
        </div>
      ) : (
        <div className="no-print rounded-xl border border-[#E9EAEA] bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9EAEA] bg-[#E9EAEA]/45 px-5 py-3 text-xs text-[#3D4343]">
            <div>
              <span className="font-semibold text-[#141616]">
                {subject.nama}
                {isReligionMode ? ` (${selectedAgama})` : ''}
              </span>
              <span className="mx-2 text-[#E9EAEA]">·</span>
              <span>
                Rata-rata KB: <strong className="font-mono-num text-[#264790]">{avgKB}</strong>
              </span>
              <span className="mx-2 text-[#E9EAEA]">·</span>
              <span>
                Bobot: Lingkup {state.weights.lingkupWeight}% / UTS {state.weights.utsWeight}% / UAS{' '}
                {state.weights.uasWeight}%
              </span>
            </div>
            <div className="text-[#3D4343]/80">
              Rentang 0–100 · Gunakan tombol panah ← → ↑ ↓ atau Enter untuk pindah sel
            </div>
          </div>

          {isReligionMode && displayedUnits.length === 0 && (
            <div className="border-b border-[#e42d35]/25 bg-[#fce8e8]/70 px-5 py-2.5 text-xs text-[#D1000A]">
              Ruang Lingkup untuk agama <strong>{selectedAgama}</strong> belum ditambahkan. Tambahkan unit ruang lingkup khusus agama {selectedAgama} di menu <strong>Mata Pelajaran &amp; TP</strong>.
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E9EAEA] bg-[#E9EAEA]/45 text-xs font-semibold text-[#3D4343]">
                  <th rowSpan={3} className="border-r border-[#E9EAEA] px-3 py-2 text-center w-12">
                    No
                  </th>
                  <th
                    rowSpan={3}
                    className="border-r border-[#E9EAEA] px-4 py-2 text-left min-w-[200px] sticky left-0 bg-[#E9EAEA]/45 z-10 text-[#141616]"
                  >
                    Nama Siswa
                  </th>
                  {displayedUnits.length > 0 && (
                    <th
                      colSpan={displayedUnits.length * 2}
                      className="border-b border-r border-[#E9EAEA] bg-[#CFDEFF] px-3 py-2 text-center text-[#264790]"
                    >
                      Asesmen Sumatif Akhir Ruang Lingkup
                      {isReligionMode ? ` — Agama ${selectedAgama}` : ''}
                    </th>
                  )}
                  <th
                    colSpan={2}
                    rowSpan={2}
                    className="border-b border-r border-[#E9EAEA] bg-[#fce8e8] px-3 py-2 text-center text-[#D1000A]"
                  >
                    Asesmen Sumatif Semester
                  </th>
                  <th
                    rowSpan={3}
                    className="bg-[#E9EAEA]/45 px-4 py-2 text-center w-28 font-bold text-[#141616]"
                  >
                    Nilai Rapor
                  </th>
                </tr>

                {/* Unit Names */}
                {displayedUnits.length > 0 && (
                  <tr className="border-b border-[#E9EAEA] bg-[#CFDEFF]/45 text-xs font-medium text-[#3D4343]">
                    {displayedUnits.map((u) => (
                      <th
                        key={u.id}
                        colSpan={2}
                        className="border-r border-[#E9EAEA] px-2 py-1.5 text-center max-w-[140px]"
                        title={`${u.unitLabel}: ${u.ruangLingkup}`}
                      >
                        <div className="truncate font-semibold text-[#141616]">{u.unitLabel}</div>
                        <div className="truncate text-[11px] text-[#3D4343]">
                          {u.ruangLingkup || '-'}
                        </div>
                      </th>
                    ))}
                  </tr>
                )}

                {/* Sub-columns: UH | Tugas | UTS | UAS */}
                <tr className="border-b border-[#E9EAEA] bg-[#E9EAEA]/45 text-[11px] font-semibold text-[#3D4343]">
                  {displayedUnits.map((u) => (
                    <UnitSubHeaders key={u.id} />
                  ))}
                  <th className="border-r border-[#E9EAEA] bg-[#fce8e8]/65 px-2 py-1.5 text-center w-20 text-[#D1000A]">
                    UTS
                  </th>
                  <th className="border-r border-[#E9EAEA] bg-[#fce8e8]/65 px-2 py-1.5 text-center w-20 text-[#D1000A]">
                    UAS
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E9EAEA]">
                {displayedStudents.map((stu, rowIdx) => {
                  const rec = state.summative[subject.id]?.[stu.id];
                  const finalScore = computeSubjectFinalScore(
                    subject,
                    rec,
                    state.weights,
                    stu.agama
                  );
                  const isBelowKB = finalScore !== null && finalScore < avgKB;
                  const utsColIdx = displayedUnits.length * 2;
                  const uasColIdx = utsColIdx + 1;

                  return (
                    <tr key={stu.id} className="hover:bg-[#E9EAEA]/45">
                      <td className="border-r border-[#E9EAEA] px-3 py-2 text-center font-mono-num text-[#3D4343]">
                        {stu.no}
                      </td>
                      <td className="border-r border-[#E9EAEA] px-4 py-2 font-medium text-[#141616] sticky left-0 bg-white z-10">
                        <div>{stu.namaSiswa}</div>
                        {isReligionMode && (
                          <div className="text-[11px] font-normal text-[#3D4343]/80">
                            {formatAgamaDisplay(stu.agama) || stu.agama || '-'}
                          </div>
                        )}
                      </td>

                      {displayedUnits.map((u, uIdx) => {
                        const unitScore = rec?.unitScores?.[u.id];
                        const source = getUnitScoreSource(unitScore);
                        const manualValue =
                          source === 'ringkas' && typeof unitScore?.nilaiUnitManual === 'number'
                            ? unitScore.nilaiUnitManual
                            : null;
                        const uhColIdx = uIdx * 2;
                        const tugasColIdx = uhColIdx + 1;

                        return (
                          <UnitInputs
                            key={u.id}
                            studentName={stu.namaSiswa}
                            unitLabel={u.unitLabel}
                            uh={unitScore?.uh ?? null}
                            tugas={unitScore?.tugas ?? null}
                            manualFallbackValue={manualValue}
                            uhRef={setCellRef(rowIdx, uhColIdx)}
                            tugasRef={setCellRef(rowIdx, tugasColIdx)}
                            onUhKeyDown={(e) => handleCellKeyDown(e, rowIdx, uhColIdx)}
                            onTugasKeyDown={(e) => handleCellKeyDown(e, rowIdx, tugasColIdx)}
                            onChange={(field, val) => {
                              if (manualValue !== null && val !== null) {
                                setPendingManualOverwrite({
                                  subjectId: subject.id,
                                  studentId: stu.id,
                                  studentName: stu.namaSiswa,
                                  unitId: u.id,
                                  unitLabel: u.unitLabel,
                                  field,
                                  nextValue: val,
                                  manualValue,
                                });
                                return;
                              }
                              updateSummativeUnitScore(subject.id, stu.id, u.id, field, val);
                            }}
                          />
                        );
                      })}

                      <td className="border-r border-[#E9EAEA] bg-[#fce8e8]/30 p-1 text-center">
                        <input
                          ref={setCellRef(rowIdx, utsColIdx)}
                          type="text"
                          inputMode="numeric"
                          value={rec?.uts ?? ''}
                          onFocus={(e) => e.currentTarget.select()}
                          onKeyDown={(e) => handleCellKeyDown(e, rowIdx, utsColIdx)}
                          onChange={(e) =>
                            updateSummativeExamScore(
                              subject.id,
                              stu.id,
                              'uts',
                              parseScoreInput(e.target.value)
                            )
                          }
                          aria-label={`UTS ${stu.namaSiswa}`}
                          className="h-8 w-16 rounded border border-[#E9EAEA] bg-white px-1.5 text-center font-mono-num text-sm text-[#141616] focus:border-[#e42d35] focus:bg-[#fce8e8]/45 focus:outline-none focus:ring-2 focus:ring-[#e42d35]/20"
                        />
                      </td>
                      <td className="border-r border-[#E9EAEA] bg-[#fce8e8]/30 p-1 text-center">
                        <input
                          ref={setCellRef(rowIdx, uasColIdx)}
                          type="text"
                          inputMode="numeric"
                          value={rec?.uas ?? ''}
                          onFocus={(e) => e.currentTarget.select()}
                          onKeyDown={(e) => handleCellKeyDown(e, rowIdx, uasColIdx)}
                          onChange={(e) =>
                            updateSummativeExamScore(
                              subject.id,
                              stu.id,
                              'uas',
                              parseScoreInput(e.target.value)
                            )
                          }
                          aria-label={`UAS ${stu.namaSiswa}`}
                          className="h-8 w-16 rounded border border-[#E9EAEA] bg-white px-1.5 text-center font-mono-num text-sm text-[#141616] focus:border-[#e42d35] focus:bg-[#fce8e8]/45 focus:outline-none focus:ring-2 focus:ring-[#e42d35]/20"
                        />
                      </td>

                      <td className="px-4 py-2 text-center font-mono-num">
                        {finalScore !== null ? (
                          <div className="inline-flex flex-col items-center">
                            <span
                              className={`text-base font-bold ${
                                isBelowKB ? 'text-[#D1000A]' : 'text-[#141616]'
                              }`}
                            >
                              {finalScore}
                            </span>
                            {isBelowKB && (
                              <span className="text-[10px] font-medium text-[#e42d35]">
                                Di bawah KB
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#3D4343]/40">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {pendingManualOverwrite && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#141616]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sum-overwrite-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E9EAEA] bg-white p-5 shadow-xl">
            <h2 id="sum-overwrite-title" className="font-display text-base font-bold text-[#141616]">
              Konfirmasi Ubah Sumber Nilai Unit
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#3D4343]">
              Unit <strong className="text-[#141616]">{pendingManualOverwrite.unitLabel}</strong> untuk{' '}
              <strong className="text-[#141616]">{pendingManualOverwrite.studentName}</strong> sudah punya nilai ringkas{' '}
              (<strong className="font-mono-num text-[#264790]">{pendingManualOverwrite.manualValue}</strong>).
              Pakai {pendingManualOverwrite.field === 'uh' ? 'UH' : 'Tugas'} yang baru (
              <strong className="font-mono-num text-[#264790]">{pendingManualOverwrite.nextValue}</strong>)?
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setPendingManualOverwrite(null)}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E9EAEA] bg-white px-4 text-xs font-semibold text-[#3D4343] hover:bg-[#E9EAEA]/50"
              >
                Tidak, batalkan
              </button>
              <button
                type="button"
                onClick={() => {
                  updateSummativeUnitScore(
                    pendingManualOverwrite.subjectId,
                    pendingManualOverwrite.studentId,
                    pendingManualOverwrite.unitId,
                    pendingManualOverwrite.field,
                    pendingManualOverwrite.nextValue,
                    { clearManual: true }
                  );
                  setPendingManualOverwrite(null);
                }}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#264790] px-4 text-xs font-semibold text-white hover:bg-[#3B5FB1]"
              >
                Ya, pakai UH/Tugas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function UnitSubHeaders() {
  return (
    <>
      <th className="border-r border-[#E9EAEA] px-2 py-1.5 text-center w-16">UH</th>
      <th className="border-r border-[#E9EAEA] px-2 py-1.5 text-center w-16">Tugas</th>
    </>
  );
}

function UnitInputs({
  studentName,
  unitLabel,
  uh,
  tugas,
  manualFallbackValue,
  uhRef,
  tugasRef,
  onUhKeyDown,
  onTugasKeyDown,
  onChange,
}: {
  studentName: string;
  unitLabel: string;
  uh: number | null;
  tugas: number | null;
  manualFallbackValue: number | null;
  uhRef: (el: HTMLInputElement | null) => void;
  tugasRef: (el: HTMLInputElement | null) => void;
  onUhKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onTugasKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onChange: (field: 'uh' | 'tugas', val: number | null) => void;
}) {
  return (
    <>
      <td className="border-r border-[#E9EAEA] p-1 text-center align-top">
        <input
          ref={uhRef}
          type="text"
          inputMode="numeric"
          value={uh ?? ''}
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={onUhKeyDown}
          onChange={(e) => onChange('uh', parseScoreInput(e.target.value))}
          aria-label={`UH ${unitLabel} ${studentName}`}
          title={
            manualFallbackValue !== null
              ? `Nilai unit ${manualFallbackValue} berasal dari nilai ringkas`
              : undefined
          }
          className="h-8 w-14 rounded border border-[#E9EAEA] bg-white px-1 text-center font-mono-num text-sm text-[#141616] focus:border-[#264790] focus:bg-[#CFDEFF]/45 focus:outline-none focus:ring-2 focus:ring-[#3B5FB1]/25"
        />
        {manualFallbackValue !== null && (
          <div className="mt-0.5 text-[9px] leading-tight font-medium text-[#264790] whitespace-nowrap">
            dari nilai ringkas ({manualFallbackValue})
          </div>
        )}
      </td>
      <td className="border-r border-[#E9EAEA] p-1 text-center align-top">
        <input
          ref={tugasRef}
          type="text"
          inputMode="numeric"
          value={tugas ?? ''}
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={onTugasKeyDown}
          onChange={(e) => onChange('tugas', parseScoreInput(e.target.value))}
          aria-label={`Tugas ${unitLabel} ${studentName}`}
          title={
            manualFallbackValue !== null
              ? `Nilai unit ${manualFallbackValue} berasal dari nilai ringkas`
              : undefined
          }
          className="h-8 w-14 rounded border border-[#E9EAEA] bg-white px-1 text-center font-mono-num text-sm text-[#141616] focus:border-[#264790] focus:bg-[#CFDEFF]/45 focus:outline-none focus:ring-2 focus:ring-[#3B5FB1]/25"
        />
        {manualFallbackValue !== null && (
          <div className="mt-0.5 text-[9px] leading-tight font-medium text-[#264790] whitespace-nowrap">
            dari nilai ringkas
          </div>
        )}
      </td>
    </>
  );
}

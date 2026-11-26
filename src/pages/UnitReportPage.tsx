import {
  CalendarPlus,
  Check,
  Download,
  FileText,
  Loader2,
  PencilLine,
  Plus,
  Printer,
  RotateCcw,
  Settings2,
  Sliders,
  Trash2,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PrintFormatPanel } from '../components/PrintFormatPanel';
import { StudentNavigator } from '../components/StudentNavigator';
import { SubjectSelect } from '../components/SubjectSelect';
import { UnitReportSheet } from '../components/UnitReportSheet';
import { useRaport } from '../context/RaportContext';
import { UnitReportPeriod } from '../types/rapor';
import {
  computeUnitAverage,
  createUnitReportPeriod,
  formatAgamaDisplay,
  getEffectiveSubjectUnits,
  getUnitScoreSource,
  isSubjectReligionBased,
  normalizeAgama,
  normalizeUnitReportConfig,
} from '../utils/calculations';
import { exportSheetsToPdf, injectDynamicPageStyle } from '../utils/pdfExport';
import {
  computeStudentUnitReport,
  formatScoreNumber,
  getPreviousUnitPeriod,
  getSortedUnitPeriods,
} from '../utils/unitReport';

type PageTab = 'input' | 'print';
type SubjectInputMode = 'uh-tugas' | 'ringkas';

function parseScoreInput(raw: string): number | null {
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits === '') return null;
  const n = Number(digits);
  if (Number.isNaN(n)) return null;
  return Math.min(100, Math.max(0, Math.round(n)));
}

export function UnitReportPage() {
  const {
    state,
    updateSummativeUnitScore,
    updateSummativeUnitBothScores,
    updateUnitReportConfig,
  } = useRaport();

  const unitConfig = useMemo(
    () => normalizeUnitReportConfig(state.unitReportConfig, state.subjects),
    [state.unitReportConfig, state.subjects]
  );
  const sortedPeriods = useMemo(
    () => getSortedUnitPeriods(unitConfig.periods),
    [unitConfig.periods]
  );

  const activePeriod: UnitReportPeriod =
    sortedPeriods.find((p) => p.id === unitConfig.activePeriodId) ?? sortedPeriods[0];
  const previousPeriod = useMemo(
    () => (activePeriod ? getPreviousUnitPeriod(sortedPeriods, activePeriod.id) : null),
    [sortedPeriods, activePeriod]
  );

  const [activeTab, setActiveTab] = useState<PageTab>('input');
  const [showPeriodEditor, setShowPeriodEditor] = useState(false);
  const [showNewPeriodForm, setShowNewPeriodForm] = useState(false);
  const [newPeriodName, setNewPeriodName] = useState('');

  // Input Tab states
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    state.subjects[0]?.id ?? ''
  );
  const [selectedAgama, setSelectedAgama] = useState<string>('Islam');
  const [modeBySubject, setModeBySubject] = useState<Record<string, SubjectInputMode>>({});
  const cellRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  // Confirmation dialog 1: UH/Tugas edit when nilaiUnitManual already exists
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

  // Confirmation dialog 2: Ringkas edit when UH/Tugas already exists
  const [pendingSumatifConfirm, setPendingSumatifConfirm] = useState<{
    subjectId: string;
    studentId: string;
    studentName: string;
    unitId: string;
    unitLabel: string;
    uh: number | null;
    tugas: number | null;
    draftUh: string;
    draftTugas: string;
  } | null>(null);

  // Print Tab states
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    state.students[0]?.id ?? ''
  );
  const [scopeMode, setScopeMode] = useState<'single' | 'all'>('single');
  const [showFormatPanel, setShowFormatPanel] = useState(false);
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!state.subjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(state.subjects[0]?.id ?? '');
    }
  }, [state.subjects, selectedSubjectId]);

  useEffect(() => {
    if (!state.students.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(state.students[0]?.id ?? '');
    }
  }, [state.students, selectedStudentId]);

  const subject = state.subjects.find((s) => s.id === selectedSubjectId);
  const inputMode: SubjectInputMode = subject
    ? modeBySubject[subject.id] ?? 'uh-tugas'
    : 'uh-tugas';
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

  const selectedUnitIdsForSubject = useMemo(() => {
    if (!subject || !activePeriod) return new Set<string>();
    return new Set(activePeriod.unitIdsBySubject?.[subject.id] ?? []);
  }, [subject, activePeriod]);

  const periodUnitsForSubject = useMemo(() => {
    if (!subject) return [];
    const baseUnits = isReligionMode
      ? getEffectiveSubjectUnits(subject, selectedAgama)
      : subject.units;
    return baseUnits.filter((u) => selectedUnitIdsForSubject.has(u.id));
  }, [subject, isReligionMode, selectedAgama, selectedUnitIdsForSubject]);

  const totalScoreCols =
    inputMode === 'uh-tugas'
      ? periodUnitsForSubject.length * 2
      : periodUnitsForSubject.length;
  const totalRows = displayedStudents.length;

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

  // Period management handlers
  const handleSelectPeriod = (periodId: string) => {
    updateUnitReportConfig((prev) => ({
      ...prev,
      activePeriodId: periodId,
    }));
  };

  const handleOpenNewPeriodForm = () => {
    const maxOrder = sortedPeriods.reduce((m, p) => Math.max(m, p.order), 0);
    setNewPeriodName(`Laporan Unit ${maxOrder + 1}`);
    setShowNewPeriodForm(true);
  };

  const handleCreatePeriod = (e: React.FormEvent) => {
    e.preventDefault();
    const maxOrder = sortedPeriods.reduce((m, p) => Math.max(m, p.order), 0);
    const nextOrder = maxOrder + 1;
    const created = createUnitReportPeriod(
      state.subjects,
      nextOrder,
      newPeriodName.trim() || `Laporan Unit ${nextOrder}`
    );
    updateUnitReportConfig((prev) => ({
      ...prev,
      periods: [...prev.periods, created],
      activePeriodId: created.id,
    }));
    setShowNewPeriodForm(false);
    setShowPeriodEditor(true);
  };

  const handleRenameActivePeriod = (nextName: string) => {
    if (!activePeriod) return;
    updateUnitReportConfig((prev) => ({
      ...prev,
      periods: prev.periods.map((p) =>
        p.id === activePeriod.id ? { ...p, nama: nextName } : p
      ),
    }));
  };

  const handleTogglePeriodUnit = (subjectId: string, unitId: string) => {
    if (!activePeriod) return;
    updateUnitReportConfig((prev) => ({
      ...prev,
      periods: prev.periods.map((p) => {
        if (p.id !== activePeriod.id) return p;
        const currentList = p.unitIdsBySubject?.[subjectId] ?? [];
        const exists = currentList.includes(unitId);
        const nextList = exists
          ? currentList.filter((id) => id !== unitId)
          : [...currentList, unitId];
        return {
          ...p,
          unitIdsBySubject: {
            ...p.unitIdsBySubject,
            [subjectId]: nextList,
          },
        };
      }),
    }));
  };

  const handleDeleteActivePeriod = () => {
    if (!activePeriod || sortedPeriods.length <= 1) return;
    updateUnitReportConfig((prev) => {
      const remaining = prev.periods.filter((p) => p.id !== activePeriod.id);
      const nextActive = remaining[0]?.id;
      return {
        ...prev,
        periods: remaining,
        activePeriodId: nextActive,
      };
    });
  };

  const handleUpdateStudentPeriodNote = (studentId: string, note: string) => {
    if (!activePeriod) return;
    updateUnitReportConfig((prev) => ({
      ...prev,
      periods: prev.periods.map((p) =>
        p.id === activePeriod.id
          ? {
              ...p,
              notesByStudent: {
                ...(p.notesByStudent ?? {}),
                [studentId]: note,
              },
            }
          : p
      ),
    }));
  };

  // Print calculations
  const activeStudent = state.students.find((s) => s.id === selectedStudentId);

  const scoredStudentsForAllMode = useMemo(() => {
    if (!activePeriod) return [];
    return state.students.filter((stu) => {
      const summary = computeStudentUnitReport(stu, activePeriod, previousPeriod, state);
      return summary.hasAnyScore;
    });
  }, [state, activePeriod, previousPeriod]);

  const skippedCountInAllMode = state.students.length - scoredStudentsForAllMode.length;

  const studentsToRender =
    scopeMode === 'all'
      ? scoredStudentsForAllMode
      : activeStudent
        ? [activeStudent]
        : [];

  useEffect(() => {
    if (activeTab !== 'print') return;
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      setStageSize({
        width: el.scrollWidth,
        height: el.scrollHeight,
      });
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [
    activeTab,
    studentsToRender.length,
    activePeriod?.id,
    unitConfig.showKepalaSekolah,
    state.printPreferences.paperSize,
    state.printPreferences.fontSizePt,
    state.printPreferences.lineHeight,
    state.summative,
  ]);

  const handlePrint = () => {
    const cleanup = injectDynamicPageStyle(state.printPreferences.paperSize);
    setPrintNotice(null);
    try {
      window.print();
    } catch {
      setPrintNotice(
        'Dialog cetak browser diblokir oleh lingkungan pratinjau. Gunakan tombol Download PDF di samping untuk mengunduh berkas siap cetak.'
      );
    } finally {
      setTimeout(cleanup, 1000);
    }
  };

  const handleDownloadPdf = async () => {
    if (!containerRef.current || studentsToRender.length === 0 || !activePeriod) return;
    const sheets = Array.from(
      containerRef.current.querySelectorAll<HTMLElement>('.printable-sheet')
    );
    if (sheets.length === 0) return;

    const periodSlug = activePeriod.nama
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug =
      scopeMode === 'all'
        ? `laporan-unit-${periodSlug || 'periode'}-semua-siswa`
        : `laporan-unit-${periodSlug || 'periode'}-${(activeStudent?.namaSiswa ?? 'siswa')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')}`;

    setPrintNotice(null);
    const stageEl = containerRef.current;
    const prevTransform = stageEl.style.transform;
    try {
      stageEl.style.transform = 'none';
      setPdfProgress({ current: 0, total: sheets.length });
      await exportSheetsToPdf(
        sheets,
        state.printPreferences.paperSize,
        `${slug}.pdf`,
        (current, total) => setPdfProgress({ current, total })
      );
    } catch {
      setPrintNotice('Terjadi kendala saat membuat PDF. Silakan coba lagi.');
    } finally {
      stageEl.style.transform = prevTransform;
      setPdfProgress(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Main Header & Tabs */}
      <div className="no-print rounded-xl border border-[#E9EAEA] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#141616]">
              Laporan Perkembangan Unit
            </h1>
            <p className="mt-0.5 text-sm text-[#3D4343]">
              Laporan berkala per unit/bulan untuk orang tua. Nilai terhubung dua arah dengan Asesmen Sumatif.
            </p>
          </div>

          <div className="flex items-center gap-1 self-start rounded-lg bg-[#E9EAEA]/75 p-1 lg:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('input')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'input'
                  ? 'bg-white text-[#264790] shadow-sm'
                  : 'text-[#3D4343] hover:text-[#141616]'
              }`}
            >
              <PencilLine className="h-3.5 w-3.5" />
              <span>Input Nilai</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('print')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'print'
                  ? 'bg-white text-[#264790] shadow-sm'
                  : 'text-[#3D4343] hover:text-[#141616]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Cetak Laporan</span>
            </button>
          </div>
        </div>

        {/* Period Selector & Settings Bar */}
        <div className="flex flex-col gap-3 border-t border-[#E9EAEA] pt-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="unit-period-select" className="text-xs font-semibold text-[#3D4343]">
              Periode Laporan:
            </label>
            <select
              id="unit-period-select"
              value={activePeriod?.id ?? ''}
              onChange={(e) => handleSelectPeriod(e.target.value)}
              className="h-9 min-w-[200px] rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm font-medium text-[#141616] focus:border-[#264790] focus:outline-none"
            >
              {sortedPeriods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>
            {previousPeriod && (
              <span className="text-xs text-[#3D4343]">
                Pembanding sebelumnya: <strong className="text-[#141616]">{previousPeriod.nama}</strong>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenNewPeriodForm}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#3B5FB1]/40 bg-[#CFDEFF] px-3 text-xs font-semibold text-[#264790] hover:bg-[#CFDEFF]/80 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Buat Periode Baru</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPeriodEditor((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                showPeriodEditor
                  ? 'border-[#264790] bg-[#264790] text-white'
                  : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/45'
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span>Atur Unit Periode</span>
            </button>
          </div>
        </div>

        {/* Create New Period Form */}
        {showNewPeriodForm && (
          <form
            onSubmit={handleCreatePeriod}
            className="flex flex-col gap-3 rounded-lg border border-[#3B5FB1]/30 bg-[#CFDEFF]/25 p-3.5 sm:flex-row sm:items-end"
          >
            <div className="flex-1 min-w-0">
              <label htmlFor="new-period-name" className="block text-xs font-semibold text-[#141616] mb-1">
                Nama Periode Baru (contoh: Laporan Unit 2 atau September 2026)
              </label>
              <input
                id="new-period-name"
                type="text"
                value={newPeriodName}
                onChange={(e) => setNewPeriodName(e.target.value)}
                placeholder="Laporan Unit 2 / September 2026"
                className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                autoFocus
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-4 text-xs font-semibold text-white hover:bg-[#3B5FB1]"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Simpan Periode</span>
              </button>
              <button
                type="button"
                onClick={() => setShowNewPeriodForm(false)}
                className="inline-flex h-9 items-center rounded-lg border border-[#E9EAEA] bg-white px-3 text-xs font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45"
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {/* Period Unit Selection Drawer */}
        {showPeriodEditor && activePeriod && (
          <div className="rounded-xl border border-[#E9EAEA] bg-[#E9EAEA]/30 p-4 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#E9EAEA] pb-3">
              <div className="flex-1 max-w-md">
                <label htmlFor="edit-period-name" className="block text-xs font-semibold text-[#3D4343] mb-1">
                  Nama Periode Aktif
                </label>
                <input
                  id="edit-period-name"
                  type="text"
                  value={activePeriod.nama}
                  onChange={(e) => handleRenameActivePeriod(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm font-medium text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {sortedPeriods.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDeleteActivePeriod}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e42d35]/35 bg-[#fce8e8] px-3 text-xs font-semibold text-[#D1000A] hover:opacity-90"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus Periode Ini</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowPeriodEditor(false)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-3.5 text-xs font-semibold text-white hover:bg-[#3B5FB1]"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Selesai</span>
                </button>
              </div>
            </div>

            <div className="text-xs text-[#3D4343]">
              Centang unit/ruang lingkup yang masuk ke periode <strong>{activePeriod.nama}</strong>.
              Mapel yang belum memiliki nilai pada unit terpilih otomatis disembunyikan saat dicetak.
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {state.subjects.map((subj) => {
                const selectedIds = activePeriod.unitIdsBySubject?.[subj.id] ?? [];
                return (
                  <div
                    key={subj.id}
                    className="rounded-lg border border-[#E9EAEA] bg-white p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-xs text-[#141616] truncate">
                        {subj.nama}
                      </div>
                      <span className="font-mono-num text-[11px] text-[#264790] shrink-0">
                        {selectedIds.length} unit
                      </span>
                    </div>

                    {subj.units.length === 0 ? (
                      <div className="text-[11px] text-[#3D4343]/75">
                        Belum ada unit di Mata Pelajaran &amp; TP.
                      </div>
                    ) : (
                      <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                        {subj.units.map((u) => {
                          const checked = selectedIds.includes(u.id);
                          return (
                            <label
                              key={u.id}
                              className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1 text-xs hover:bg-[#E9EAEA]/40"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleTogglePeriodUnit(subj.id, u.id)}
                                className="mt-0.5 h-3.5 w-3.5 rounded border-[#E9EAEA] accent-[#264790] shrink-0"
                              />
                              <span className="leading-snug text-[#141616]">
                                <span className="font-semibold">{u.unitLabel}</span>
                                {u.agama ? (
                                  <span className="ml-1 text-[11px] text-[#264790]">
                                    ({u.agama})
                                  </span>
                                ) : null}
                                {u.ruangLingkup ? (
                                  <span className="block text-[11px] text-[#3D4343]">
                                    {u.ruangLingkup}
                                  </span>
                                ) : null}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* TAB 1: INPUT NILAI */}
      {activeTab === 'input' && (
        <div className="space-y-4">
          {/* Subject & Mode Selector */}
          <div className="no-print rounded-xl border border-[#E9EAEA] bg-white p-4 sm:p-5 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:flex-row sm:items-center sm:gap-2 min-w-0">
                <label htmlFor="unit-report-subject" className="text-xs font-medium text-[#3D4343] shrink-0">
                  Mata Pelajaran:
                </label>
                <SubjectSelect
                  id="unit-report-subject"
                  subjects={state.subjects}
                  value={selectedSubjectId}
                  onChange={setSelectedSubjectId}
                />
              </div>

              {subject && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-[#3D4343]">Mode Input:</span>
                  <div className="flex items-center gap-1 rounded-lg bg-[#E9EAEA]/75 p-1">
                    <button
                      type="button"
                      onClick={() =>
                        setModeBySubject((prev) => ({ ...prev, [subject.id]: 'uh-tugas' }))
                      }
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        inputMode === 'uh-tugas'
                          ? 'bg-white text-[#264790] shadow-sm'
                          : 'text-[#3D4343] hover:text-[#141616]'
                      }`}
                    >
                      UH + Tugas
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setModeBySubject((prev) => ({ ...prev, [subject.id]: 'ringkas' }))
                      }
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        inputMode === 'ringkas'
                          ? 'bg-white text-[#264790] shadow-sm'
                          : 'text-[#3D4343] hover:text-[#141616]'
                      }`}
                    >
                      Nilai Unit ringkas
                    </button>
                  </div>
                </div>
              )}
            </div>

            {isReligionMode && (
              <div className="flex flex-wrap items-center gap-2 border-t border-[#E9EAEA] pt-3">
                <Users className="h-4 w-4 text-[#264790] shrink-0" />
                <span className="text-xs font-semibold text-[#141616]">Agama Siswa:</span>
                {religionTabs.map((rel) => {
                  const count = studentCountsByNorm.get(normalizeAgama(rel)) ?? 0;
                  const active = normalizeAgama(rel) === normalizeAgama(selectedAgama);
                  return (
                    <button
                      key={rel}
                      type="button"
                      onClick={() => setSelectedAgama(rel)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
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
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="rounded-lg border border-[#3B5FB1]/25 bg-[#CFDEFF]/35 px-3.5 py-2.5 text-xs text-[#264790]">
              Nilai di halaman ini sama dengan Asesmen Sumatif. Perubahan di salah satu otomatis terlihat di keduanya.
            </div>
          </div>

          {/* Input Table */}
          {!subject ? (
            <div className="rounded-xl border border-[#E9EAEA] bg-white p-10 text-center text-sm text-[#3D4343]">
              Belum ada mata pelajaran. Tambahkan mata pelajaran di menu Mata Pelajaran &amp; TP.
            </div>
          ) : periodUnitsForSubject.length === 0 ? (
            <div className="rounded-xl border border-[#E9EAEA] bg-white p-8 text-center space-y-3">
              <div className="text-sm font-medium text-[#141616]">
                Belum ada unit untuk <strong>{subject.nama}</strong>
                {isReligionMode ? ` (${selectedAgama})` : ''} yang dipilih pada periode{' '}
                <strong>{activePeriod.nama}</strong>.
              </div>
              <button
                type="button"
                onClick={() => setShowPeriodEditor(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-4 text-xs font-semibold text-white hover:bg-[#3B5FB1]"
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>Pilih Unit untuk Periode Ini</span>
              </button>
            </div>
          ) : displayedStudents.length === 0 ? (
            <div className="rounded-xl border border-[#E9EAEA] bg-white p-10 text-center text-sm text-[#3D4343]">
              Belum ada siswa beragama <strong>{selectedAgama}</strong> pada Data Siswa.
            </div>
          ) : (
            <div className="rounded-xl border border-[#E9EAEA] bg-white overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9EAEA] bg-[#E9EAEA]/45 px-5 py-3 text-xs text-[#3D4343]">
                <div>
                  <span className="font-semibold text-[#141616]">
                    {subject.nama}
                    {isReligionMode ? ` (${selectedAgama})` : ''}
                  </span>
                  <span className="mx-2 text-[#E9EAEA]">·</span>
                  <span>
                    Periode: <strong className="text-[#141616]">{activePeriod.nama}</strong>
                  </span>
                  <span className="mx-2 text-[#E9EAEA]">·</span>
                  <span>
                    KB/KKTP:{' '}
                    <strong className="font-mono-num text-[#264790]">
                      {Math.round(
                        periodUnitsForSubject.reduce((a, u) => a + (u.kb || 75), 0) /
                          periodUnitsForSubject.length
                      )}
                    </strong>
                  </span>
                </div>
                <div className="text-[#3D4343]/80">
                  Rentang 0–100 · Gunakan tombol panah ← → ↑ ↓ atau Enter untuk pindah sel
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E9EAEA] bg-[#E9EAEA]/45 text-xs font-semibold text-[#3D4343]">
                      <th
                        rowSpan={inputMode === 'uh-tugas' ? 2 : 1}
                        className="border-r border-[#E9EAEA] px-3 py-2 text-center w-12"
                      >
                        No
                      </th>
                      <th
                        rowSpan={inputMode === 'uh-tugas' ? 2 : 1}
                        className="border-r border-[#E9EAEA] px-4 py-2 text-left min-w-[200px] sticky left-0 bg-[#E9EAEA]/45 z-10 text-[#141616]"
                      >
                        Nama Siswa
                      </th>
                      {periodUnitsForSubject.map((u) => (
                        <th
                          key={u.id}
                          colSpan={inputMode === 'uh-tugas' ? 2 : 1}
                          className="border-r border-[#E9EAEA] bg-[#CFDEFF]/45 px-3 py-2 text-center min-w-[130px]"
                          title={`${u.unitLabel}: ${u.ruangLingkup}`}
                        >
                          <div className="font-semibold text-[#141616]">{u.unitLabel}</div>
                          <div className="truncate text-[11px] font-normal text-[#3D4343]">
                            {u.ruangLingkup || '-'} (KB {u.kb || 75})
                          </div>
                        </th>
                      ))}
                      <th
                        rowSpan={inputMode === 'uh-tugas' ? 2 : 1}
                        className="border-r border-[#E9EAEA] bg-[#E9EAEA]/45 px-4 py-2 text-center w-28 font-bold text-[#141616]"
                      >
                        Nilai Unit
                      </th>
                      <th
                        rowSpan={inputMode === 'uh-tugas' ? 2 : 1}
                        className="bg-[#E9EAEA]/45 px-4 py-2 text-center w-36 font-bold text-[#141616]"
                      >
                        Status
                      </th>
                    </tr>

                    {inputMode === 'uh-tugas' && (
                      <tr className="border-b border-[#E9EAEA] bg-[#E9EAEA]/45 text-[11px] font-semibold text-[#3D4343]">
                        {periodUnitsForSubject.map((u) => (
                          <React.Fragment key={u.id}>
                            <th className="border-r border-[#E9EAEA] px-2 py-1.5 text-center w-20">
                              UH
                            </th>
                            <th className="border-r border-[#E9EAEA] px-2 py-1.5 text-center w-20">
                              Tugas
                            </th>
                          </React.Fragment>
                        ))}
                      </tr>
                    )}
                  </thead>

                  <tbody className="divide-y divide-[#E9EAEA]">
                    {displayedStudents.map((stu, rowIdx) => {
                      const rec = state.summative[subject.id]?.[stu.id];
                      const unitScoresList: number[] = [];
                      const unitKbList: number[] = [];

                      for (const u of periodUnitsForSubject) {
                        const avg = computeUnitAverage(u, rec);
                        if (avg !== null) {
                          unitScoresList.push(avg);
                          unitKbList.push(u.kb || 75);
                        }
                      }

                      const periodUnitAvg =
                        unitScoresList.length > 0
                          ? unitScoresList.reduce((a, b) => a + b, 0) / unitScoresList.length
                          : null;
                      const periodAvgKb =
                        unitKbList.length > 0
                          ? unitKbList.reduce((a, b) => a + b, 0) / unitKbList.length
                          : Math.round(
                              periodUnitsForSubject.reduce((a, u) => a + (u.kb || 75), 0) /
                                periodUnitsForSubject.length
                            );
                      const isBelowKB = periodUnitAvg !== null && periodUnitAvg < periodAvgKb;

                      return (
                        <tr key={stu.id} className="hover:bg-[#E9EAEA]/35">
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

                          {periodUnitsForSubject.map((u, uIdx) => {
                            const unitScore = rec?.unitScores?.[u.id];
                            const source = getUnitScoreSource(unitScore);
                            const avg = computeUnitAverage(u, rec);

                            if (inputMode === 'uh-tugas') {
                              const uhColIdx = uIdx * 2;
                              const tugasColIdx = uhColIdx + 1;
                              const manualVal =
                                source === 'ringkas' &&
                                typeof unitScore?.nilaiUnitManual === 'number'
                                  ? unitScore.nilaiUnitManual
                                  : null;

                              const handleUhOrTugasChange = (
                                field: 'uh' | 'tugas',
                                nextVal: number | null
                              ) => {
                                if (manualVal !== null && nextVal !== null) {
                                  setPendingManualOverwrite({
                                    subjectId: subject.id,
                                    studentId: stu.id,
                                    studentName: stu.namaSiswa,
                                    unitId: u.id,
                                    unitLabel: u.unitLabel,
                                    field,
                                    nextValue: nextVal,
                                    manualValue: manualVal,
                                  });
                                  return;
                                }
                                updateSummativeUnitScore(
                                  subject.id,
                                  stu.id,
                                  u.id,
                                  field,
                                  nextVal
                                );
                              };

                              return (
                                <React.Fragment key={u.id}>
                                  <td className="border-r border-[#E9EAEA] p-1.5 text-center align-top">
                                    <input
                                      ref={setCellRef(rowIdx, uhColIdx)}
                                      type="text"
                                      inputMode="numeric"
                                      value={unitScore?.uh ?? ''}
                                      onFocus={(e) => e.currentTarget.select()}
                                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, uhColIdx)}
                                      onChange={(e) =>
                                        handleUhOrTugasChange('uh', parseScoreInput(e.target.value))
                                      }
                                      aria-label={`UH ${u.unitLabel} ${stu.namaSiswa}`}
                                      className="h-8 w-16 rounded border border-[#E9EAEA] bg-white px-1 text-center font-mono-num text-sm text-[#141616] focus:border-[#264790] focus:bg-[#CFDEFF]/45 focus:outline-none focus:ring-2 focus:ring-[#3B5FB1]/25"
                                    />
                                    <div className="mt-0.5 min-h-[14px]">
                                      {source === 'sumatif' && unitScore?.uh !== null && unitScore?.uh !== undefined && (
                                        <span className="inline-block rounded bg-[#CFDEFF] px-1.5 py-0 text-[9px] font-semibold text-[#264790]">
                                          Sumatif
                                        </span>
                                      )}
                                      {manualVal !== null && (
                                        <span className="inline-block rounded bg-[#DCFCE7] px-1.5 py-0 text-[9px] font-semibold text-[#15803D]">
                                          Ringkas ({manualVal})
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="border-r border-[#E9EAEA] p-1.5 text-center align-top">
                                    <input
                                      ref={setCellRef(rowIdx, tugasColIdx)}
                                      type="text"
                                      inputMode="numeric"
                                      value={unitScore?.tugas ?? ''}
                                      onFocus={(e) => e.currentTarget.select()}
                                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, tugasColIdx)}
                                      onChange={(e) =>
                                        handleUhOrTugasChange(
                                          'tugas',
                                          parseScoreInput(e.target.value)
                                        )
                                      }
                                      aria-label={`Tugas ${u.unitLabel} ${stu.namaSiswa}`}
                                      className="h-8 w-16 rounded border border-[#E9EAEA] bg-white px-1 text-center font-mono-num text-sm text-[#141616] focus:border-[#264790] focus:bg-[#CFDEFF]/45 focus:outline-none focus:ring-2 focus:ring-[#3B5FB1]/25"
                                    />
                                    <div className="mt-0.5 min-h-[14px]">
                                      {source === 'sumatif' && unitScore?.tugas !== null && unitScore?.tugas !== undefined && (
                                        <span className="inline-block rounded bg-[#CFDEFF] px-1.5 py-0 text-[9px] font-semibold text-[#264790]">
                                          Sumatif
                                        </span>
                                      )}
                                      {manualVal !== null && (
                                        <span className="inline-block rounded bg-[#DCFCE7] px-1.5 py-0 text-[9px] font-semibold text-[#15803D]">
                                          Ringkas
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                </React.Fragment>
                              );
                            }

                            // Mode "Nilai Unit ringkas"
                            const colIdx = uIdx;
                            const displayedValue =
                              source === 'sumatif'
                                ? avg !== null
                                  ? formatScoreNumber(avg)
                                  : ''
                                : unitScore?.nilaiUnitManual ?? '';

                            return (
                              <td
                                key={u.id}
                                className="border-r border-[#E9EAEA] p-1.5 text-center align-top"
                              >
                                <input
                                  ref={setCellRef(rowIdx, colIdx)}
                                  type="text"
                                  inputMode="numeric"
                                  value={displayedValue}
                                  onFocus={(e) => e.currentTarget.select()}
                                  onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx)}
                                  onChange={(e) => {
                                    if (source === 'sumatif') {
                                      setPendingSumatifConfirm({
                                        subjectId: subject.id,
                                        studentId: stu.id,
                                        studentName: stu.namaSiswa,
                                        unitId: u.id,
                                        unitLabel: u.unitLabel,
                                        uh: unitScore?.uh ?? null,
                                        tugas: unitScore?.tugas ?? null,
                                        draftUh:
                                          unitScore?.uh !== null && unitScore?.uh !== undefined
                                            ? String(unitScore.uh)
                                            : '',
                                        draftTugas:
                                          unitScore?.tugas !== null &&
                                          unitScore?.tugas !== undefined
                                            ? String(unitScore.tugas)
                                            : '',
                                      });
                                      return;
                                    }
                                    updateSummativeUnitScore(
                                      subject.id,
                                      stu.id,
                                      u.id,
                                      'nilaiUnitManual',
                                      parseScoreInput(e.target.value)
                                    );
                                  }}
                                  aria-label={`Nilai Unit ${u.unitLabel} ${stu.namaSiswa}`}
                                  className="h-8 w-20 rounded border border-[#E9EAEA] bg-white px-1.5 text-center font-mono-num text-sm text-[#141616] focus:border-[#264790] focus:bg-[#CFDEFF]/45 focus:outline-none focus:ring-2 focus:ring-[#3B5FB1]/25"
                                />
                                <div className="mt-0.5 min-h-[14px]">
                                  {source === 'sumatif' && (
                                    <span className="inline-block rounded bg-[#CFDEFF] px-1.5 py-0 text-[9px] font-semibold text-[#264790]">
                                      Sumatif
                                    </span>
                                  )}
                                  {source === 'ringkas' && (
                                    <span className="inline-block rounded bg-[#DCFCE7] px-1.5 py-0 text-[9px] font-semibold text-[#15803D]">
                                      Ringkas
                                    </span>
                                  )}
                                </div>
                              </td>
                            );
                          })}

                          <td className="border-r border-[#E9EAEA] px-4 py-2 text-center font-mono-num">
                            {periodUnitAvg !== null ? (
                              <span
                                className={`text-base font-bold ${
                                  isBelowKB ? 'text-[#D1000A]' : 'text-[#141616]'
                                }`}
                              >
                                {formatScoreNumber(periodUnitAvg)}
                              </span>
                            ) : (
                              <span className="text-[#3D4343]/40">-</span>
                            )}
                          </td>

                          <td className="px-4 py-2 text-center">
                            {periodUnitAvg === null ? (
                              <span className="text-xs text-[#3D4343]/50">-</span>
                            ) : isBelowKB ? (
                              <span className="inline-flex items-center rounded-md bg-[#fce8e8] px-2.5 py-1 text-xs font-semibold text-[#D1000A] whitespace-nowrap">
                                Perlu Bimbingan
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-md bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#15803D] whitespace-nowrap">
                                Tuntas
                              </span>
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
        </div>
      )}

      {/* TAB 2: CETAK LAPORAN */}
      {activeTab === 'print' && activePeriod && (
        <div className="space-y-5">
          {/* Print Controls Toolbar */}
          <div className="no-print flex flex-col gap-4 rounded-xl border border-[#E9EAEA] bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 rounded-lg bg-[#E9EAEA]/75 p-1">
                <button
                  type="button"
                  onClick={() => setScopeMode('single')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    scopeMode === 'single'
                      ? 'bg-white text-[#264790] shadow-sm'
                      : 'text-[#3D4343] hover:text-[#141616]'
                  }`}
                >
                  1 Siswa
                </button>
                <button
                  type="button"
                  onClick={() => setScopeMode('all')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    scopeMode === 'all'
                      ? 'bg-white text-[#264790] shadow-sm'
                      : 'text-[#3D4343] hover:text-[#141616]'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>Semua Siswa ({scoredStudentsForAllMode.length})</span>
                </button>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#141616]">
                <input
                  type="checkbox"
                  checked={Boolean(unitConfig.showKepalaSekolah)}
                  onChange={(e) =>
                    updateUnitReportConfig((prev) => ({
                      ...prev,
                      showKepalaSekolah: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
                />
                <span>Tampilkan Nama &amp; NIP Kepala Sekolah</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowFormatPanel((v) => !v)}
                className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  showFormatPanel
                    ? 'border-[#264790] bg-[#CFDEFF] text-[#264790]'
                    : 'border-[#E9EAEA] bg-white text-[#141616] hover:bg-[#E9EAEA]/45'
                }`}
              >
                <Sliders className="h-4 w-4" />
                <span>Edit Format &amp; Font</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={studentsToRender.length === 0 || pdfProgress !== null}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#3B5FB1]/45 bg-[#CFDEFF] px-4 text-sm font-semibold text-[#264790] hover:bg-[#3B5FB1]/20 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {pdfProgress ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>
                      PDF {pdfProgress.current}/{pdfProgress.total}...
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>{scopeMode === 'all' ? 'Download PDF Semua' : 'Download PDF'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePrint}
                disabled={studentsToRender.length === 0}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#264790] px-4 text-sm font-medium text-white hover:bg-[#3B5FB1] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Printer className="h-4 w-4" />
                <span>{scopeMode === 'all' ? 'Cetak Semua' : 'Cetak Laporan'}</span>
              </button>
            </div>
          </div>

          {printNotice && (
            <div className="no-print rounded-lg border border-[#e42d35]/35 bg-[#fce8e8] px-4 py-3 text-sm text-[#D1000A]">
              {printNotice}
            </div>
          )}

          {showFormatPanel && <PrintFormatPanel mode="report" />}

          {scopeMode === 'single' ? (
            <>
              <div className="no-print">
                <StudentNavigator
                  students={state.students}
                  selectedStudentId={selectedStudentId}
                  onSelectStudent={setSelectedStudentId}
                />
              </div>

              {activeStudent && (
                <div className="no-print rounded-xl border border-[#E9EAEA] bg-white p-4 sm:p-5 space-y-2">
                  <label
                    htmlFor="unit-period-note"
                    className="block text-xs font-semibold text-[#3D4343]"
                  >
                    Catatan Wali Kelas ({activePeriod.nama}) —{' '}
                    <span className="text-[#141616]">{activeStudent.namaSiswa}</span>
                  </label>
                  <textarea
                    id="unit-period-note"
                    rows={2}
                    value={activePeriod.notesByStudent?.[activeStudent.id] ?? ''}
                    onChange={(e) =>
                      handleUpdateStudentPeriodNote(activeStudent.id, e.target.value)
                    }
                    placeholder="Tulis catatan perkembangan siswa untuk periode ini (tersimpan otomatis)..."
                    className="w-full rounded-lg border border-[#E9EAEA] bg-white px-3 py-2 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                  />
                </div>
              )}
            </>
          ) : (
            <div className="no-print rounded-xl border border-[#3B5FB1]/45 bg-[#CFDEFF] px-5 py-3.5 text-sm text-[#264790]">
              Mode Cetak Massal aktif: Menampilkan{' '}
              <strong className="font-mono-num">{scoredStudentsForAllMode.length} siswa</strong> yang
              memiliki nilai pada periode <strong>{activePeriod.nama}</strong>.
              {skippedCountInAllMode > 0 && (
                <>
                  {' '}
                  (<strong className="font-mono-num">{skippedCountInAllMode} siswa</strong> dilewati
                  karena belum memiliki nilai pada periode ini.)
                </>
              )}
            </div>
          )}

          {studentsToRender.length === 0 ? (
            <div className="no-print rounded-xl border border-[#E9EAEA] bg-white p-10 text-center text-sm text-[#3D4343]">
              Belum ada siswa yang memiliki nilai pada periode <strong>{activePeriod.nama}</strong>.
              Silakan isi nilai di tab <strong>Input Nilai</strong> atau <strong>Asesmen Sumatif</strong>.
            </div>
          ) : (
            <>
              {/* Preview Zoom Controls */}
              <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E9EAEA] bg-white px-4 py-2.5">
                <span className="text-xs font-medium text-[#3D4343]">
                  Ukuran Tampilan Kertas ({state.printPreferences.paperSize})
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))
                    }
                    disabled={previewZoom <= 0.5}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-xs font-medium text-[#141616] hover:bg-[#E9EAEA]/45 disabled:opacity-40"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Perkecil</span>
                  </button>

                  <input
                    type="range"
                    min={0.5}
                    max={1.3}
                    step={0.05}
                    value={previewZoom}
                    onChange={(e) => setPreviewZoom(Number(e.target.value))}
                    aria-label="Skala tampilan pratinjau laporan unit"
                    className="w-24 sm:w-36 accent-[#264790]"
                  />

                  <span className="font-mono-num w-11 text-center text-xs font-semibold text-[#141616]">
                    {Math.round(previewZoom * 100)}%
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setPreviewZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))
                    }
                    disabled={previewZoom >= 1.3}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-xs font-medium text-[#141616] hover:bg-[#E9EAEA]/45 disabled:opacity-40"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Perbesar</span>
                  </button>

                  {previewZoom !== 1 && (
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(1)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 px-2.5 text-xs font-medium text-[#141616] hover:bg-[#E9EAEA]/70"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>100%</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="print-container w-full overflow-x-auto pb-12">
                <div
                  className="cover-preview-stage-outer mx-auto"
                  style={{
                    width: stageSize.width ? `${Math.ceil(stageSize.width * previewZoom)}px` : 'auto',
                    height: stageSize.height
                      ? `${Math.ceil(stageSize.height * previewZoom)}px`
                      : 'auto',
                  }}
                >
                  <div
                    ref={containerRef}
                    className="cover-preview-stage flex flex-col items-center gap-8"
                    style={{
                      transform: `scale(${previewZoom})`,
                      transformOrigin: 'top left',
                      width: 'fit-content',
                    }}
                  >
                    {studentsToRender.map((stu, idx) => (
                      <UnitReportSheet
                        key={stu.id}
                        student={stu}
                        period={activePeriod}
                        previousPeriod={previousPeriod}
                        state={state}
                        showKepalaSekolah={Boolean(unitConfig.showKepalaSekolah)}
                        isLastStudent={idx === studentsToRender.length - 1}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Confirmation Dialog 1: Overwrite Ringkas with UH/Tugas */}
      {pendingManualOverwrite && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#141616]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unit-overwrite-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E9EAEA] bg-white p-5 shadow-xl">
            <h2 id="unit-overwrite-title" className="font-display text-base font-bold text-[#141616]">
              Konfirmasi Ubah Sumber Nilai Unit
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#3D4343]">
              Unit <strong className="text-[#141616]">{pendingManualOverwrite.unitLabel}</strong> untuk{' '}
              <strong className="text-[#141616]">{pendingManualOverwrite.studentName}</strong> sudah
              punya nilai ringkas (
              <strong className="font-mono-num text-[#264790]">
                {pendingManualOverwrite.manualValue}
              </strong>
              ). Pakai {pendingManualOverwrite.field === 'uh' ? 'UH' : 'Tugas'} yang baru (
              <strong className="font-mono-num text-[#264790]">
                {pendingManualOverwrite.nextValue}
              </strong>
              )?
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

      {/* Confirmation Dialog 2: Editing Sumatif (UH/Tugas) from Ringkas mode */}
      {pendingSumatifConfirm && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#141616]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sumatif-confirm-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E9EAEA] bg-white p-5 shadow-xl space-y-4">
            <div>
              <h2 id="sumatif-confirm-title" className="font-display text-base font-bold text-[#141616]">
                Nilai Ini Dihitung dari UH dan Tugas
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#3D4343]">
                Nilai <strong className="text-[#141616]">{pendingSumatifConfirm.unitLabel}</strong> milik{' '}
                <strong className="text-[#141616]">{pendingSumatifConfirm.studentName}</strong> berasal
                dari Asesmen Sumatif (UH:{' '}
                <strong className="font-mono-num">{pendingSumatifConfirm.uh ?? '-'}</strong>, Tugas:{' '}
                <strong className="font-mono-num">{pendingSumatifConfirm.tugas ?? '-'}</strong>).
                Ubah UH dan Tugas?
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/30 p-3">
              <div>
                <label className="block text-xs font-medium text-[#3D4343] mb-1">Nilai UH</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={pendingSumatifConfirm.draftUh}
                  onChange={(e) =>
                    setPendingSumatifConfirm((prev) =>
                      prev
                        ? {
                            ...prev,
                            draftUh: e.target.value.replace(/[^0-9]/g, ''),
                          }
                        : null
                    )
                  }
                  placeholder="0-100"
                  className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-center font-mono-num text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3D4343] mb-1">Nilai Tugas</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={pendingSumatifConfirm.draftTugas}
                  onChange={(e) =>
                    setPendingSumatifConfirm((prev) =>
                      prev
                        ? {
                            ...prev,
                            draftTugas: e.target.value.replace(/[^0-9]/g, ''),
                          }
                        : null
                    )
                  }
                  placeholder="0-100"
                  className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-center font-mono-num text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setPendingSumatifConfirm(null)}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E9EAEA] bg-white px-3.5 text-xs font-semibold text-[#3D4343] hover:bg-[#E9EAEA]/50"
              >
                Batalkan
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetSubjectId = pendingSumatifConfirm.subjectId;
                  setPendingSumatifConfirm(null);
                  setModeBySubject((prev) => ({ ...prev, [targetSubjectId]: 'uh-tugas' }));
                }}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[#3B5FB1]/40 bg-[#CFDEFF] px-3.5 text-xs font-semibold text-[#264790] hover:bg-[#CFDEFF]/80"
              >
                Mode UH + Tugas
              </button>
              <button
                type="button"
                onClick={() => {
                  updateSummativeUnitBothScores(
                    pendingSumatifConfirm.subjectId,
                    pendingSumatifConfirm.studentId,
                    pendingSumatifConfirm.unitId,
                    parseScoreInput(pendingSumatifConfirm.draftUh),
                    parseScoreInput(pendingSumatifConfirm.draftTugas),
                    { clearManual: true }
                  );
                  setPendingSumatifConfirm(null);
                }}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#264790] px-4 text-xs font-semibold text-white hover:bg-[#3B5FB1]"
              >
                Simpan UH &amp; Tugas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

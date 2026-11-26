import { Download, Loader2, Printer, RotateCcw, Users, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MutasiSheet } from '../components/MutasiSheet';
import { StudentNavigator } from '../components/StudentNavigator';
import { useRaport } from '../context/RaportContext';
import { MutasiEntry, PaperSize } from '../types/rapor';
import { exportSheetsToPdf, injectDynamicPageStyle } from '../utils/pdfExport';

function buildNormalizedMutasiRows(existing?: MutasiEntry[]): MutasiEntry[] {
  return [0, 1, 2].map((idx) => {
    const row = existing?.[idx];
    return {
      id: row?.id || `mutasi-${idx + 1}`,
      tanggal: row?.tanggal ?? '',
      kelasDitinggalkan: row?.kelasDitinggalkan ?? '',
      alasan: row?.alasan ?? '',
      tempatTanggal: row?.tempatTanggal ?? '',
    };
  });
}

export function MutasiPrintPage() {
  const { state, updateStudent, updatePrintPreferences } = useRaport();
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    state.students[0]?.id ?? ''
  );
  const [scopeMode, setScopeMode] = useState<'single' | 'all' | 'blank'>('single');
  const [showHeadmasterIdentity, setShowHeadmasterIdentity] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [previewZoom, setPreviewZoom] = useState<number>(0.9);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!state.students.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(state.students[0]?.id ?? '');
    }
  }, [state.students, selectedStudentId]);

  const activeStudent = state.students.find((s) => s.id === selectedStudentId);
  const studentsToRender =
    scopeMode === 'all' ? state.students : activeStudent ? [activeStudent] : [];
  const mutasiRows = buildNormalizedMutasiRows(activeStudent?.mutasi);

  useEffect(() => {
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
    studentsToRender.length,
    scopeMode,
    showHeadmasterIdentity,
    state.printPreferences.paperSize,
    state.printPreferences.fontSizePt,
    state.printPreferences.lineHeight,
  ]);

  const handleMutasiFieldChange = (
    rowIndex: number,
    field: keyof Omit<MutasiEntry, 'id'>,
    value: string
  ) => {
    if (!activeStudent) return;
    const nextRows = buildNormalizedMutasiRows(activeStudent.mutasi).map((row, idx) =>
      idx === rowIndex ? { ...row, [field]: value } : row
    );
    updateStudent({
      ...activeStudent,
      mutasi: nextRows,
    });
  };

  const handleClearRow = (rowIndex: number) => {
    if (!activeStudent) return;
    const nextRows = buildNormalizedMutasiRows(activeStudent.mutasi).map((row, idx) =>
      idx === rowIndex
        ? {
            ...row,
            tanggal: '',
            kelasDitinggalkan: '',
            alasan: '',
            tempatTanggal: '',
          }
        : row
    );
    updateStudent({
      ...activeStudent,
      mutasi: nextRows,
    });
  };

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
    if (!containerRef.current) return;
    const sheets = Array.from(
      containerRef.current.querySelectorAll<HTMLElement>('.printable-sheet')
    );
    if (sheets.length === 0) return;

    const slug =
      scopeMode === 'blank'
        ? 'format-kosong-mutasi-siswa'
        : scopeMode === 'all'
          ? `mutasi-semua-siswa-${state.school.kelas.replace(/\s+/g, '-')}`
          : `mutasi-${(activeStudent?.namaSiswa ?? 'siswa')
              .toLowerCase()
              .replace(/\s+/g, '-')}`;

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

  const canOutput = scopeMode === 'blank' || studentsToRender.length > 0;

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 rounded-xl border border-[#E9EAEA] bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[#141616]">
            Cetak Mutasi (Keterangan Pindah Sekolah)
          </h1>
          <p className="mt-0.5 text-sm text-[#3D4343]">
            Cetak lembar Keterangan Pindah Sekolah sesuai format standar rapor untuk satu siswa, seluruh siswa, atau blangko kosong.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Scope Mode */}
          <div className="flex items-center gap-1 rounded-lg bg-[#E9EAEA]/75 p-1">
            <button
              type="button"
              onClick={() => setScopeMode('single')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                scopeMode === 'all'
                  ? 'bg-white text-[#264790] shadow-sm'
                  : 'text-[#3D4343] hover:text-[#141616]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Semua Siswa ({state.students.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setScopeMode('blank')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                scopeMode === 'blank'
                  ? 'bg-white text-[#264790] shadow-sm'
                  : 'text-[#3D4343] hover:text-[#141616]'
              }`}
            >
              Blangko Kosong
            </button>
          </div>

          <select
            value={state.printPreferences.paperSize}
            onChange={(e) =>
              updatePrintPreferences({ paperSize: e.target.value as PaperSize })
            }
            aria-label="Ukuran Kertas"
            className="h-10 rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm font-medium text-[#141616] focus:border-[#264790] focus:outline-none"
          >
            <option value="A4">Kertas A4</option>
            <option value="F4">Kertas F4 / Folio</option>
            <option value="Letter">Kertas Letter</option>
          </select>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={!canOutput || pdfProgress !== null}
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
                <span>Download PDF</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={!canOutput}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#264790] px-4 text-sm font-medium text-white hover:bg-[#3B5FB1] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4" />
            <span>{scopeMode === 'all' ? 'Cetak Semua' : 'Cetak Mutasi'}</span>
          </button>
        </div>
      </div>

      {printNotice && (
        <div className="no-print rounded-lg border border-[#e42d35]/35 bg-[#fce8e8] px-4 py-3 text-sm text-[#D1000A]">
          {printNotice}
        </div>
      )}

      {/* Navigation & Options */}
      {scopeMode === 'single' && (
        <div className="no-print space-y-4">
          <StudentNavigator
            students={state.students}
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
          />

          {activeStudent && (
            <div className="rounded-xl border border-[#E9EAEA] bg-white p-5 space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#141616]">
                    Isi Data Mutasi — {activeStudent.namaSiswa} (Opsional)
                  </h2>
                  <p className="text-xs text-[#3D4343]">
                    Kosongkan kolom jika ingin dicetak sebagai formulir siap tulis tangan &amp; stempel sekolah.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#141616] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showHeadmasterIdentity}
                    onChange={(e) => setShowHeadmasterIdentity(e.target.checked)}
                    className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
                  />
                  <span>Tampilkan Nama &amp; NIP Kepala Sekolah</span>
                </label>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {mutasiRows.map((row, idx) => (
                  <div
                    key={row.id}
                    className="rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/25 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#264790]">
                        Baris Mutasi #{idx + 1}
                      </span>
                      {(row.tanggal ||
                        row.kelasDitinggalkan ||
                        row.alasan ||
                        row.tempatTanggal) && (
                        <button
                          type="button"
                          onClick={() => handleClearRow(idx)}
                          className="text-[11px] font-medium text-[#e42d35] hover:text-[#D1000A]"
                        >
                          Kosongkan
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#3D4343] mb-1">
                        Tanggal Pindah
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: 15 Juli 2025"
                        value={row.tanggal}
                        onChange={(e) =>
                          handleMutasiFieldChange(idx, 'tanggal', e.target.value)
                        }
                        className="h-8 w-full rounded border border-[#E9EAEA] bg-white px-2.5 text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#3D4343] mb-1">
                        Kelas yang Ditinggalkan
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: IV (empat)"
                        value={row.kelasDitinggalkan}
                        onChange={(e) =>
                          handleMutasiFieldChange(idx, 'kelasDitinggalkan', e.target.value)
                        }
                        className="h-8 w-full rounded border border-[#E9EAEA] bg-white px-2.5 text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#3D4343] mb-1">
                        Alasan Pindah
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Mengikuti kepindahan orang tua"
                        value={row.alasan}
                        onChange={(e) =>
                          handleMutasiFieldChange(idx, 'alasan', e.target.value)
                        }
                        className="h-8 w-full rounded border border-[#E9EAEA] bg-white px-2.5 text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#3D4343] mb-1">
                        Tempat &amp; Tanggal Tanda Tangan
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Jakarta, 15 Juli 2025"
                        value={row.tempatTanggal ?? ''}
                        onChange={(e) =>
                          handleMutasiFieldChange(idx, 'tempatTanggal', e.target.value)
                        }
                        className="h-8 w-full rounded border border-[#E9EAEA] bg-white px-2.5 text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {scopeMode === 'all' && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3B5FB1]/45 bg-[#CFDEFF] px-5 py-3.5 text-sm text-[#264790]">
          <span>
            Mode Cetak Massal aktif: Menampilkan lembar Keterangan Pindah Sekolah untuk{' '}
            <strong className="font-mono-num">{state.students.length} peserta didik</strong>.
          </span>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#264790] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showHeadmasterIdentity}
              onChange={(e) => setShowHeadmasterIdentity(e.target.checked)}
              className="h-4 w-4 rounded border-[#3B5FB1] accent-[#264790]"
            />
            <span>Tampilkan Nama &amp; NIP Kepala Sekolah</span>
          </label>
        </div>
      )}

      {scopeMode === 'blank' && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E9EAEA] bg-white px-5 py-3.5 text-xs text-[#3D4343]">
          <span>
            Mode Blangko Kosong: Menampilkan 1 lembar Keterangan Pindah Sekolah tanpa nama siswa untuk dicetak langsung.
          </span>
          <label className="inline-flex items-center gap-2 font-medium text-[#141616] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showHeadmasterIdentity}
              onChange={(e) => setShowHeadmasterIdentity(e.target.checked)}
              className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
            />
            <span>Tampilkan Nama &amp; NIP Kepala Sekolah</span>
          </label>
        </div>
      )}

      {canOutput && (
        <>
          {/* Preview Zoom Controls */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E9EAEA] bg-white px-4 py-2.5">
            <span className="text-xs font-medium text-[#3D4343]">
              Ukuran Tampilan Lembar Mutasi ({state.printPreferences.paperSize})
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
                <span>Perkecil</span>
              </button>

              <input
                type="range"
                min={0.5}
                max={1.3}
                step={0.05}
                value={previewZoom}
                onChange={(e) => setPreviewZoom(Number(e.target.value))}
                aria-label="Skala tampilan lembar mutasi"
                className="w-28 sm:w-36 accent-[#264790]"
              />

              <span className="font-mono-num w-12 text-center text-xs font-semibold text-[#141616]">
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
                <span>Perbesar</span>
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
                height: stageSize.height ? `${Math.ceil(stageSize.height * previewZoom)}px` : 'auto',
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
                {scopeMode === 'blank' ? (
                  <MutasiSheet
                    state={state}
                    showHeadmasterIdentity={showHeadmasterIdentity}
                    isBlankTemplate
                    isLastSheet
                  />
                ) : (
                  studentsToRender.map((stu, idx) => (
                    <MutasiSheet
                      key={stu.id}
                      student={stu}
                      state={state}
                      showHeadmasterIdentity={showHeadmasterIdentity}
                      isLastSheet={idx === studentsToRender.length - 1}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

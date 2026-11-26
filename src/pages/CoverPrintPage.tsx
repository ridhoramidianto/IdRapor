import { Download, ImagePlus, Loader2, Printer, RotateCcw, Sliders, Users, ZoomIn, ZoomOut } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { CoverSheets } from '../components/CoverSheets';
import { PrintFormatPanel, compressLogoToDataUrl } from '../components/PrintFormatPanel';
import { StudentNavigator } from '../components/StudentNavigator';
import { useRaport } from '../context/RaportContext';
import { exportSheetsToPdf, injectDynamicPageStyle } from '../utils/pdfExport';

export function CoverPrintPage() {
  const { state, updatePrintPreferences } = useRaport();
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    state.students[0]?.id ?? ''
  );
  const [scopeMode, setScopeMode] = useState<'single' | 'all'>('single');
  const [showFormatPanel, setShowFormatPanel] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const quickLogoInputRef = useRef<HTMLInputElement>(null);

  const activeStudent = state.students.find((s) => s.id === selectedStudentId);
  const studentsToRender =
    scopeMode === 'all' ? state.students : activeStudent ? [activeStudent] : [];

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
    state.printPreferences.paperSize,
    state.printPreferences.showCoverPage1,
    state.printPreferences.showCoverPage2,
    state.printPreferences.showCoverPage3,
    state.printPreferences.fontSizePt,
    state.printPreferences.lineHeight,
  ]);

  useEffect(() => {
    if (!state.students.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(state.students[0]?.id ?? '');
    }
  }, [state.students, selectedStudentId]);

  const handleQuickLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressLogoToDataUrl(file);
      updatePrintPreferences({
        showCoverLogo: true,
        coverLogoMode: 'custom',
        coverLogoCustomBase64: compressed,
      });
      setPrintNotice('Logo sampul berhasil diperbarui.');
      setTimeout(() => setPrintNotice(null), 3000);
    } catch {
      setPrintNotice('Gagal membaca gambar logo. Pastikan file berformat PNG/JPG.');
    }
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
    if (!containerRef.current || studentsToRender.length === 0) return;
    const sheets = Array.from(
      containerRef.current.querySelectorAll<HTMLElement>('.printable-sheet')
    );
    if (sheets.length === 0) return;

    const slug =
      scopeMode === 'all'
        ? `sampul-rapor-semua-siswa-${state.school.kelas.replace(/\s+/g, '-')}`
        : `sampul-rapor-${(activeStudent?.namaSiswa ?? 'siswa')
            .toLowerCase()
            .replace(/\s+/g, '-')}`;

    setPrintNotice(null);
    const stageEl = containerRef.current;
    const prevTransform = stageEl.style.transform;
    try {
      // Capture sheets at unscaled 1:1 paper resolution regardless of preview zoom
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
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 rounded-xl border border-[#E9EAEA] bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[#141616]">
            Sampul Rapor & Identitas Peserta Didik
          </h1>
          <p className="mt-0.5 text-sm text-[#3D4343]">
            Cetak atau unduh PDF sampul rapor per siswa maupun seluruh siswa sekaligus, lengkap dengan pengaturan font & format kertas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Scope Mode: Single vs All */}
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
          </div>

          <button
            type="button"
            onClick={() => quickLogoInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E9EAEA] bg-white px-3.5 text-sm font-medium text-[#141616] hover:bg-[#E9EAEA]/45 whitespace-nowrap shrink-0"
          >
            <ImagePlus className="h-4 w-4 text-[#3D4343]" />
            <span>Upload Logo</span>
          </button>
          <input
            ref={quickLogoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleQuickLogoUpload}
            className="hidden"
          />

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
            <span>Edit Format & Font</span>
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
                <span>
                  {scopeMode === 'all' ? 'Download PDF Semua' : 'Download PDF'}
                </span>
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
            <span>{scopeMode === 'all' ? 'Cetak Semua' : 'Cetak Sampul'}</span>
          </button>
        </div>
      </div>

      {printNotice && (
        <div className="no-print rounded-lg border border-[#e42d35]/35 bg-[#fce8e8] px-4 py-3 text-sm text-[#D1000A]">
          {printNotice}
        </div>
      )}

      {showFormatPanel && <PrintFormatPanel mode="cover" />}

      {scopeMode === 'single' ? (
        <div className="no-print">
          <StudentNavigator
            students={state.students}
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
          />
        </div>
      ) : (
        <div className="no-print rounded-xl border border-[#3B5FB1]/45 bg-[#CFDEFF] px-5 py-3.5 text-sm text-[#264790]">
          Mode Cetak Massal aktif: Menampilkan sampul rapor untuk{' '}
          <strong className="font-mono-num">{state.students.length} peserta didik</strong> secara berurutan dengan pemisah halaman otomatis.
        </div>
      )}

      {studentsToRender.length > 0 && (
        <>
          {/* Preview Zoom Controls */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E9EAEA] bg-white px-4 py-2.5">
            <span className="text-xs font-medium text-[#3D4343]">
              Ukuran Tampilan Sampul Rapor
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                disabled={previewZoom <= 0.5}
                title="Perkecil tampilan sampul"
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
                aria-label="Skala tampilan sampul rapor"
                className="w-28 sm:w-36 accent-[#264790]"
              />

              <span className="font-mono-num w-12 text-center text-xs font-semibold text-[#141616]">
                {Math.round(previewZoom * 100)}%
              </span>

              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
                disabled={previewZoom >= 1.3}
                title="Perbesar tampilan sampul"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-xs font-medium text-[#141616] hover:bg-[#E9EAEA]/45 disabled:opacity-40"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                <span>Perbesar</span>
              </button>

              {previewZoom !== 1 && (
                <button
                  type="button"
                  onClick={() => setPreviewZoom(1)}
                  title="Kembalikan ke 100%"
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
                {studentsToRender.map((stu, idx) => (
                  <CoverSheets
                    key={stu.id}
                    student={stu}
                    state={state}
                    isLastStudent={idx === studentsToRender.length - 1}
                  />
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

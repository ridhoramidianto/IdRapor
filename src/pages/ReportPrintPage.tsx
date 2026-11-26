import { Download, Loader2, Printer, Sliders, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PrintFormatPanel } from '../components/PrintFormatPanel';
import { RaporSheet } from '../components/RaporSheet';
import { StudentNavigator } from '../components/StudentNavigator';
import { useRaport } from '../context/RaportContext';
import { KeputusanStatus } from '../types/rapor';
import { exportSheetsToPdf, injectDynamicPageStyle } from '../utils/pdfExport';

export function ReportPrintPage() {
  const { state, updateStudent } = useRaport();
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    state.students[0]?.id ?? ''
  );
  const [scopeMode, setScopeMode] = useState<'single' | 'all'>('single');
  const [showFormatPanel, setShowFormatPanel] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number } | null>(
    null
  );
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
        ? `rapor-nilai-semua-siswa-${state.school.kelas.replace(/\s+/g, '-')}`
        : `rapor-nilai-${(activeStudent?.namaSiswa ?? 'siswa')
            .toLowerCase()
            .replace(/\s+/g, '-')}`;

    setPrintNotice(null);
    try {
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
      setPdfProgress(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="no-print flex flex-col gap-4 rounded-xl border border-[#E9EAEA] bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[#141616]">
            Nilai Rapor (Laporan Hasil Belajar)
          </h1>
          <p className="mt-0.5 text-sm text-[#3D4343]">
            Pratinjau, cetak, atau unduh PDF rapor per siswa maupun seluruh siswa sekaligus. Pilih font sistem dan sesuaikan format cetak.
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
            <span>{scopeMode === 'all' ? 'Cetak Semua' : 'Cetak Rapor'}</span>
          </button>
        </div>
      </div>

      {printNotice && (
        <div className="no-print rounded-lg border border-[#e42d35]/35 bg-[#fce8e8] px-4 py-3 text-sm text-[#D1000A]">
          {printNotice}
        </div>
      )}

      {showFormatPanel && <PrintFormatPanel mode="report" />}

      {/* Student Navigator + Quick Edit (in single mode) */}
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
            <div className="no-print rounded-xl border border-[#E9EAEA] bg-white p-5 space-y-4">
              <div className="text-xs font-semibold text-[#3D4343]">
                Edit Cepat Keputusan & Catatan Wali Kelas — <span className="text-[#141616]">{activeStudent.namaSiswa}</span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                {state.printPreferences.showKeputusan && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-[#3D4343] mb-1">
                        Keputusan Siswa Ini
                      </label>
                      <select
                        value={activeStudent.keputusan}
                        onChange={(e) =>
                          updateStudent({
                            ...activeStudent,
                            keputusan: e.target.value as KeputusanStatus,
                          })
                        }
                        className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                      >
                        <option value="NAIK">Naik Kelas</option>
                        <option value="TIDAK_NAIK">Tidak Naik Kelas</option>
                        <option value="LULUS">Lulus</option>
                        <option value="TIDAK_LULUS">Tidak Lulus</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#3D4343] mb-1">
                        Kelas Tujuan (jika Naik)
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: VI (enam)"
                        value={activeStudent.kelasTujuan ?? ''}
                        onChange={(e) =>
                          updateStudent({ ...activeStudent, kelasTujuan: e.target.value })
                        }
                        className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                <div
                  className={
                    state.printPreferences.showKeputusan ? 'md:col-span-2' : 'md:col-span-4'
                  }
                >
                  <label className="block text-xs font-medium text-[#3D4343] mb-1">
                    Catatan Wali Kelas
                  </label>
                  <input
                    type="text"
                    value={activeStudent.catatanWaliKelas}
                    onChange={(e) =>
                      updateStudent({ ...activeStudent, catatanWaliKelas: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="no-print rounded-xl border border-[#3B5FB1]/45 bg-[#CFDEFF] px-5 py-3.5 text-sm text-[#264790]">
          Mode Cetak Massal aktif: Menampilkan laporan hasil belajar untuk{' '}
          <strong className="font-mono-num">{state.students.length} peserta didik</strong> secara berurutan. Klik{' '}
          <strong>Download PDF Semua</strong> untuk mengunduh 1 berkas PDF berisi seluruh siswa, atau klik{' '}
          <strong>Cetak Semua</strong>.
        </div>
      )}

      {/* PRINTABLE SHEETS */}
      {studentsToRender.length > 0 && (
        <div
          ref={containerRef}
          className="print-container flex flex-col items-center gap-8 pb-12 overflow-x-auto"
        >
          {studentsToRender.map((stu, idx) => (
            <RaporSheet
              key={stu.id}
              student={stu}
              state={state}
              isLastStudent={idx === studentsToRender.length - 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

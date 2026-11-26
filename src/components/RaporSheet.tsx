import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { KokurikulerPredikat, RaportState, Student } from '../types/rapor';
import {
  computeSubjectFinalScore,
  generateFormativeDescriptions,
  generateKokurikulerNarrative,
  normalizeExtraPredikat,
} from '../utils/calculations';
import { PAPER_DIMENSIONS_MM, resolveEffectiveFont } from '../utils/pdfExport';

interface RaporSheetProps {
  student: Student;
  state: RaportState;
  isLastStudent?: boolean;
}

type PageBlockItem =
  | { kind: 'header' }
  | { kind: 'subject-row'; subjectIndex: number }
  | { kind: 'koku-dim'; dimIndex: number; includeHeader: boolean }
  | { kind: 'koku-only-header' }
  | { kind: 'extra-row'; extraIndex: number }
  | { kind: 'absensi' }
  | { kind: 'catatan-wali' }
  | { kind: 'catatan-ortu' }
  | { kind: 'keputusan' }
  | { kind: 'signature' };

type PageGroup =
  | { kind: 'header' }
  | { kind: 'subjects'; indices: number[] }
  | { kind: 'kokurikuler'; includeHeader: boolean; dimIndices: number[] }
  | { kind: 'extras'; indices: number[] }
  | { kind: 'absensi' }
  | { kind: 'catatan-wali' }
  | { kind: 'catatan-ortu' }
  | { kind: 'keputusan' }
  | { kind: 'signature' };

function groupPageItems(items: PageBlockItem[]): PageGroup[] {
  const groups: PageGroup[] = [];

  for (const item of items) {
    const last = groups[groups.length - 1];
    if (item.kind === 'subject-row') {
      if (last && last.kind === 'subjects') {
        last.indices.push(item.subjectIndex);
      } else {
        groups.push({ kind: 'subjects', indices: [item.subjectIndex] });
      }
    } else if (item.kind === 'koku-dim') {
      if (last && last.kind === 'kokurikuler') {
        last.dimIndices.push(item.dimIndex);
      } else {
        groups.push({
          kind: 'kokurikuler',
          includeHeader: item.includeHeader,
          dimIndices: [item.dimIndex],
        });
      }
    } else if (item.kind === 'koku-only-header') {
      groups.push({ kind: 'kokurikuler', includeHeader: true, dimIndices: [] });
    } else if (item.kind === 'extra-row') {
      if (last && last.kind === 'extras') {
        last.indices.push(item.extraIndex);
      } else {
        groups.push({ kind: 'extras', indices: [item.extraIndex] });
      }
    } else {
      groups.push(item);
    }
  }

  return groups;
}

export function RaporSheet({ student, state, isLastStudent = true }: RaporSheetProps) {
  const { school, printPreferences: prefs, kokurikulerConfig } = state;
  const studentExtras = state.studentExtras[student.id] ?? [];
  const dim = PAPER_DIMENSIONS_MM[prefs.paperSize];
  const font = resolveEffectiveFont(prefs);

  const contentWidthMm = Math.max(80, dim.width - prefs.margins.left - prefs.margins.right);

  const stageRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);

  const subjectRowsData = useMemo(() => {
    return state.subjects.map((subj, idx) => {
      const finalScore = computeSubjectFinalScore(
        subj,
        state.summative[subj.id]?.[student.id],
        state.weights,
        student.agama
      );
      const desc = generateFormativeDescriptions(
        student.namaSiswa,
        subj,
        state.formative[subj.id]?.[student.id],
        finalScore,
        student.agama
      );
      return {
        subj,
        no: idx + 1,
        finalScore,
        desc: desc.combined,
      };
    });
  }, [
    state.subjects,
    state.summative,
    state.formative,
    state.weights,
    student.id,
    student.namaSiswa,
    student.agama,
  ]);

  const kokuRowsData = useMemo(() => {
    return kokurikulerConfig.dimensions.map((dimItem, idx) => {
      const entry = state.studentKokurikuler[student.id]?.[dimItem.id];
      const predikat: KokurikulerPredikat = entry?.predikat ?? 'Cakap';
      const narrative =
        entry?.catatan || generateKokurikulerNarrative(student.namaSiswa, dimItem, predikat);
      return {
        id: dimItem.id,
        no: idx + 1,
        dimensi: dimItem.dimensi,
        narrative,
      };
    });
  }, [kokurikulerConfig.dimensions, state.studentKokurikuler, student.id, student.namaSiswa]);

  const extraRowsData = useMemo(() => {
    if (studentExtras.length === 0) {
      return [
        {
          key: 'empty',
          no: '-',
          nama: '-',
          predikat: '-',
          keterangan: 'Belum mengikuti kegiatan ekstrakurikuler',
          isEmpty: true,
        },
      ];
    }
    return studentExtras.map((rec, idx) => {
      const master = state.extracurriculars.find((e) => e.id === rec.extraId);
      return {
        key: rec.extraId,
        no: String(idx + 1),
        nama: master?.nama ?? '-',
        predikat: normalizeExtraPredikat(rec.predikat),
        keterangan: rec.keterangan,
        isEmpty: false,
      };
    });
  }, [studentExtras, state.extracurriculars]);

  const fallbackAllItems = useMemo<PageBlockItem[]>(() => {
    const items: PageBlockItem[] = [{ kind: 'header' }];
    subjectRowsData.forEach((_, idx) => items.push({ kind: 'subject-row', subjectIndex: idx }));
    if (prefs.showKokurikuler) {
      if (kokuRowsData.length === 0) {
        items.push({ kind: 'koku-only-header' });
      } else {
        kokuRowsData.forEach((_, idx) =>
          items.push({ kind: 'koku-dim', dimIndex: idx, includeHeader: idx === 0 })
        );
      }
    }
    if (prefs.showEkstrakurikuler) {
      extraRowsData.forEach((_, idx) => items.push({ kind: 'extra-row', extraIndex: idx }));
    }
    items.push({ kind: 'absensi' });
    items.push({ kind: 'catatan-wali' });
    if (prefs.showCatatanOrangTua) items.push({ kind: 'catatan-ortu' });
    if (prefs.showKeputusan) items.push({ kind: 'keputusan' });
    items.push({ kind: 'signature' });
    return items;
  }, [
    subjectRowsData,
    kokuRowsData,
    extraRowsData,
    prefs.showKokurikuler,
    prefs.showEkstrakurikuler,
    prefs.showCatatanOrangTua,
    prefs.showKeputusan,
  ]);

  const [pages, setPages] = useState<PageBlockItem[][]>(() => [fallbackAllItems]);

  useLayoutEffect(() => {
    let disposed = false;

    const computePages = () => {
      if (disposed) return;
      const stage = stageRef.current;
      const ruler = rulerRef.current;
      if (!stage || !ruler) {
        setPages([fallbackAllItems]);
        return;
      }

      const rulerPx = ruler.getBoundingClientRect().height;
      const pxPerMm = rulerPx > 10 ? rulerPx / 100 : 96 / 25.4;

      // Leave 5mm safety buffer so print & PDF rendering never spill an extra page
      const availableMm = Math.max(80, dim.height - prefs.margins.top - prefs.margins.bottom - 5);
      const maxPageHeightPx = availableMm * pxPerMm;
      const sectionGapPx = 16; // matches mt-4 (1rem)

      const measureEl = (selector: string): number => {
        const el = stage.querySelector<HTMLElement>(selector);
        return el ? el.getBoundingClientRect().height : 0;
      };

      const headerH = measureEl('[data-measure="header"]');
      const subjTheadH = measureEl('[data-measure="subj-thead"]');
      const kokuTopH = measureEl('[data-measure="koku-top"]');
      const extraTheadH = measureEl('[data-measure="extra-thead"]');

      const resultPages: PageBlockItem[][] = [];
      let currentPage: PageBlockItem[] = [];
      let usedH = 0;

      const pushNewPage = () => {
        if (currentPage.length > 0) {
          resultPages.push(currentPage);
          currentPage = [];
          usedH = 0;
        }
      };

      const hasKindOnCurrentPage = (kind: PageBlockItem['kind']) =>
        currentPage.some((it) => it.kind === kind);

      // 1. Header
      currentPage.push({ kind: 'header' });
      usedH += headerH;

      // 2. Subjects table
      for (let i = 0; i < subjectRowsData.length; i++) {
        const rowH = measureEl(`[data-measure="subj-row-${i}"]`);
        const isFirstSubjOnPage = !hasKindOnCurrentPage('subject-row');
        const gap = currentPage.length > 0 && isFirstSubjOnPage ? 12 : 0;
        const needed = gap + (isFirstSubjOnPage ? subjTheadH : 0) + rowH;

        if (currentPage.length > 0 && usedH + needed > maxPageHeightPx) {
          pushNewPage();
          currentPage.push({ kind: 'subject-row', subjectIndex: i });
          usedH += subjTheadH + rowH;
        } else {
          currentPage.push({ kind: 'subject-row', subjectIndex: i });
          usedH += needed;
        }
      }

      // 3. Kokurikuler
      if (prefs.showKokurikuler) {
        if (kokuRowsData.length === 0) {
          const gap = currentPage.length > 0 ? sectionGapPx : 0;
          if (currentPage.length > 0 && usedH + gap + kokuTopH > maxPageHeightPx) {
            pushNewPage();
            currentPage.push({ kind: 'koku-only-header' });
            usedH += kokuTopH;
          } else {
            currentPage.push({ kind: 'koku-only-header' });
            usedH += gap + kokuTopH;
          }
        } else {
          for (let i = 0; i < kokuRowsData.length; i++) {
            const dimH = measureEl(`[data-measure="koku-dim-${i}"]`);
            const isFirstKokuOnPage = !hasKindOnCurrentPage('koku-dim');
            const includeTop = i === 0;
            const gap = currentPage.length > 0 && isFirstKokuOnPage ? sectionGapPx : 0;
            const needed = gap + (includeTop ? kokuTopH : 0) + dimH;

            if (currentPage.length > 0 && usedH + needed > maxPageHeightPx) {
              pushNewPage();
              currentPage.push({ kind: 'koku-dim', dimIndex: i, includeHeader: includeTop });
              usedH += (includeTop ? kokuTopH : 0) + dimH;
            } else {
              currentPage.push({ kind: 'koku-dim', dimIndex: i, includeHeader: includeTop });
              usedH += needed;
            }
          }
        }
      }

      // 4. Ekstrakurikuler
      if (prefs.showEkstrakurikuler) {
        for (let i = 0; i < extraRowsData.length; i++) {
          const rowH = measureEl(`[data-measure="extra-row-${i}"]`);
          const isFirstExtraOnPage = !hasKindOnCurrentPage('extra-row');
          const gap = currentPage.length > 0 && isFirstExtraOnPage ? sectionGapPx : 0;
          const needed = gap + (isFirstExtraOnPage ? extraTheadH : 0) + rowH;

          if (currentPage.length > 0 && usedH + needed > maxPageHeightPx) {
            pushNewPage();
            currentPage.push({ kind: 'extra-row', extraIndex: i });
            usedH += extraTheadH + rowH;
          } else {
            currentPage.push({ kind: 'extra-row', extraIndex: i });
            usedH += needed;
          }
        }
      }

      // 5..9 Atomic footer blocks
      const tailBlocks: Array<{ kind: PageBlockItem['kind']; selector: string; gapPx: number }> = [
        { kind: 'absensi', selector: '[data-measure="absensi"]', gapPx: sectionGapPx },
        { kind: 'catatan-wali', selector: '[data-measure="catatan-wali"]', gapPx: sectionGapPx },
      ];
      if (prefs.showCatatanOrangTua) {
        tailBlocks.push({
          kind: 'catatan-ortu',
          selector: '[data-measure="catatan-ortu"]',
          gapPx: sectionGapPx,
        });
      }
      if (prefs.showKeputusan) {
        tailBlocks.push({
          kind: 'keputusan',
          selector: '[data-measure="keputusan"]',
          gapPx: sectionGapPx,
        });
      }
      tailBlocks.push({ kind: 'signature', selector: '[data-measure="signature"]', gapPx: 24 });

      for (const tb of tailBlocks) {
        const blockH = measureEl(tb.selector);
        const gap = currentPage.length > 0 ? tb.gapPx : 0;
        if (currentPage.length > 0 && usedH + gap + blockH > maxPageHeightPx) {
          pushNewPage();
          currentPage.push({ kind: tb.kind } as PageBlockItem);
          usedH += blockH;
        } else {
          currentPage.push({ kind: tb.kind } as PageBlockItem);
          usedH += gap + blockH;
        }
      }

      if (currentPage.length > 0) {
        resultPages.push(currentPage);
      }

      setPages(resultPages.length > 0 ? resultPages : [fallbackAllItems]);
    };

    computePages();

    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!disposed) computePages();
      });
    }

    return () => {
      disposed = true;
    };
  }, [
    fallbackAllItems,
    subjectRowsData,
    kokuRowsData,
    extraRowsData,
    dim.height,
    dim.width,
    prefs.margins.top,
    prefs.margins.bottom,
    prefs.margins.left,
    prefs.margins.right,
    prefs.fontFamily,
    prefs.customFontName,
    prefs.fontSizePt,
    prefs.lineHeight,
    prefs.showKokurikuler,
    prefs.showEkstrakurikuler,
    prefs.showCatatanOrangTua,
    prefs.showKeputusan,
    prefs.reportTitleLine1,
    prefs.reportTitleLine2,
  ]);

  const getKeputusanSentence = () => {
    switch (student.keputusan) {
      case 'NAIK':
        return `NAIK KE KELAS ${student.kelasTujuan?.trim() || 'BERIKUTNYA'}`;
      case 'TIDAK_NAIK':
        return 'TIDAK NAIK KELAS';
      case 'LULUS':
        return 'LULUS';
      case 'TIDAK_LULUS':
        return 'TIDAK LULUS';
    }
  };

  const sheetStyle: React.CSSProperties = {
    width: `${dim.width}mm`,
    minHeight: `${dim.height}mm`,
    paddingTop: `${prefs.margins.top}mm`,
    paddingBottom: `${prefs.margins.bottom}mm`,
    paddingLeft: `${prefs.margins.left}mm`,
    paddingRight: `${prefs.margins.right}mm`,
    fontFamily: font,
    fontSize: `${prefs.fontSizePt}pt`,
    lineHeight: prefs.lineHeight,
  };

  const headerBgStyle: React.CSSProperties = {
    backgroundColor: prefs.tableHeaderBg,
  };

  const renderHeaderBlock = () => (
    <div className="mb-3">
      <header className="mb-4 text-center">
        <h2
          style={{ fontFamily: 'inherit' }}
          className="text-[1.2em] font-bold tracking-wide text-slate-950"
        >
          {prefs.reportTitleLine1 ?? 'LAPORAN HASIL BELAJAR'}
        </h2>
        <div className="text-[1.12em] font-bold text-slate-950">
          {prefs.reportTitleLine2 ?? '(RAPOR)'}
        </div>
      </header>

      <div className="grid grid-cols-12 gap-x-4 text-[0.94em]">
        <div className="col-span-7">
          <table className="w-full">
            <tbody>
              <tr>
                <td className="py-0.5 w-36 align-top">Nama Peserta didik</td>
                <td className="py-0.5 w-3 align-top">:</td>
                <td className="py-0.5 font-semibold align-top">{student.namaSiswa}</td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">NIS/NISN</td>
                <td className="py-0.5 align-top">:</td>
                <td className="py-0.5 align-top tabular-nums">
                  {student.noInduk} / {student.nisn}
                </td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">Sekolah</td>
                <td className="py-0.5 align-top">:</td>
                <td className="py-0.5 align-top">{school.namaSekolah}</td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">Alamat</td>
                <td className="py-0.5 align-top">:</td>
                <td className="py-0.5 align-top">{school.alamatSekolah}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="col-span-5">
          <table className="w-full">
            <tbody>
              <tr>
                <td className="py-0.5 w-24 align-top">Kelas</td>
                <td className="py-0.5 w-3 align-top">:</td>
                <td className="py-0.5 align-top">{school.kelas}</td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">Fase</td>
                <td className="py-0.5 align-top">:</td>
                <td className="py-0.5 align-top">{school.fase}</td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">Semester</td>
                <td className="py-0.5 align-top">:</td>
                <td className="py-0.5 align-top">{school.semester}</td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">Tahun Ajaran</td>
                <td className="py-0.5 align-top">:</td>
                <td className="py-0.5 align-top tabular-nums">{school.tahunPelajaran}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderSubjectColGroup = () => (
    <colgroup>
      <col style={{ width: '34px' }} />
      <col style={{ width: '165px' }} />
      <col style={{ width: '64px' }} />
      <col />
    </colgroup>
  );

  const renderSubjectThead = () => (
    <thead>
      <tr style={headerBgStyle}>
        <th className="border border-slate-900 px-2 py-2 text-center font-semibold">No</th>
        <th className="border border-slate-900 px-3 py-2 text-center font-semibold">
          Muatan Pelajaran
        </th>
        <th className="border border-slate-900 px-2 py-2 text-center font-semibold leading-tight">
          Nilai Akhir
        </th>
        <th className="border border-slate-900 px-3 py-2 text-center font-semibold">
          Capaian Kompetensi
        </th>
      </tr>
    </thead>
  );

  const renderSubjectRow = (rowIndex: number) => {
    const row = subjectRowsData[rowIndex];
    if (!row) return null;
    return (
      <tr key={row.subj.id}>
        <td className="border border-slate-900 px-2 py-2 text-center align-middle tabular-nums">
          {row.no}
        </td>
        <td className="border border-slate-900 px-3 py-2 align-middle">{row.subj.nama}</td>
        <td
          style={{ backgroundColor: '#f4f8fd' }}
          className="border border-slate-900 px-2 py-2 text-center align-middle tabular-nums font-semibold"
        >
          {row.finalScore ?? '-'}
        </td>
        <td className="border border-slate-900 px-3 py-2 align-top">{row.desc}</td>
      </tr>
    );
  };

  const renderExtraColGroup = () => (
    <colgroup>
      <col style={{ width: '34px' }} />
      <col style={{ width: '160px' }} />
      <col style={{ width: '115px' }} />
      <col />
    </colgroup>
  );

  const renderExtraThead = () => (
    <thead>
      <tr style={headerBgStyle}>
        <th className="border border-slate-900 px-2 py-1.5 text-center font-semibold">No</th>
        <th className="border border-slate-900 px-3 py-1.5 text-center font-semibold">
          Ekstrakurikuler
        </th>
        <th className="border border-slate-900 px-3 py-1.5 text-center font-semibold">Predikat</th>
        <th className="border border-slate-900 px-3 py-1.5 text-center font-semibold">
          Keterangan
        </th>
      </tr>
    </thead>
  );

  const renderExtraRow = (rowIndex: number) => {
    const row = extraRowsData[rowIndex];
    if (!row) return null;
    return (
      <tr key={row.key}>
        <td className="border border-slate-900 px-2 py-2 text-center align-middle tabular-nums">
          {row.no}
        </td>
        <td className="border border-slate-900 px-3 py-2 align-middle">{row.nama}</td>
        <td
          style={{ backgroundColor: '#f4f8fd' }}
          className="border border-slate-900 px-3 py-2 text-center align-middle"
        >
          {row.predikat}
        </td>
        <td
          className={`border border-slate-900 px-3 py-2 align-top ${
            row.isEmpty ? 'text-slate-600' : ''
          }`}
        >
          {row.keterangan}
        </td>
      </tr>
    );
  };

  const renderAbsensi = () => (
    <table className="w-80 border-collapse border border-slate-900 text-[0.94em]">
      <thead>
        <tr style={headerBgStyle}>
          <th colSpan={3} className="border border-slate-900 px-3 py-1.5 text-center font-semibold">
            Ketidakhadiran
          </th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className="border border-slate-900 px-3 py-1.5 w-44">Sakit</td>
          <td className="border border-slate-900 px-3 py-1.5 text-center tabular-nums w-14">
            {student.absensi.sakit || '-'}
          </td>
          <td className="border border-slate-900 px-3 py-1.5">hari</td>
        </tr>
        <tr>
          <td className="border border-slate-900 px-3 py-1.5">Izin</td>
          <td className="border border-slate-900 px-3 py-1.5 text-center tabular-nums">
            {student.absensi.izin || '-'}
          </td>
          <td className="border border-slate-900 px-3 py-1.5">hari</td>
        </tr>
        <tr>
          <td className="border border-slate-900 px-3 py-1.5">Tanpa Keterangan</td>
          <td className="border border-slate-900 px-3 py-1.5 text-center tabular-nums">
            {student.absensi.tanpaKeterangan || '-'}
          </td>
          <td className="border border-slate-900 px-3 py-1.5">hari</td>
        </tr>
      </tbody>
    </table>
  );

  const renderCatatanWali = () => (
    <table className="w-full border-collapse border border-slate-900 text-[0.94em]">
      <thead>
        <tr style={headerBgStyle}>
          <th className="border border-slate-900 px-3 py-1.5 text-center font-semibold">
            Catatan Wali Kelas
          </th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className="border border-slate-900 px-3 py-2.5 min-h-[44px]">
            {student.catatanWaliKelas || '-'}
          </td>
        </tr>
      </tbody>
    </table>
  );

  const renderCatatanOrtu = () => (
    <table className="w-full border-collapse border border-slate-900 text-[0.94em]">
      <thead>
        <tr style={headerBgStyle}>
          <th className="border border-slate-900 px-3 py-1.5 text-center font-semibold">
            Catatan Orang Tua/Wali Murid
          </th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className="border border-slate-900 px-3 py-7" />
        </tr>
      </tbody>
    </table>
  );

  const renderKeputusan = () => (
    <table className="w-full border-collapse border border-slate-900 text-[0.94em]">
      <tbody>
        <tr>
          <td
            style={headerBgStyle}
            className="border border-slate-900 px-3 py-1.5 font-semibold w-32"
          >
            Keputusan :
          </td>
          <td className="border border-slate-900 px-3 py-2">
            Berdasarkan pencapaian kompetensi pada semester kesatu dan kedua, peserta didik
            dinyatakan <strong className="uppercase">{getKeputusanSentence()}</strong>.
          </td>
        </tr>
      </tbody>
    </table>
  );

  const renderSignature = () => (
    <div className="text-[0.94em]">
      <div className="flex items-start justify-between px-4">
        <div className="text-center min-w-[200px]">
          <div>Orang Tua,</div>
          <div className="h-16" />
          <div className="font-medium">
            {student.orangTua.namaAyah ||
              student.orangTua.namaIbu ||
              student.wali.nama ||
              '........................................'}
          </div>
        </div>

        <div className="text-center min-w-[220px]">
          <div>
            {school.kabupatenKota}, {school.tanggalRaport}
          </div>
          <div>Wali Kelas {school.kelas}</div>
          <div className="h-14" />
          <div className="font-semibold underline">{school.waliKelas}</div>
          <div>NIP. {school.nipWaliKelas}</div>
        </div>
      </div>

      <div className="mt-6 flex justify-center">
        <div className="text-center min-w-[220px]">
          <div>Mengetahui,</div>
          <div>Kepala Sekolah</div>
          <div className="h-16" />
          <div className="font-semibold underline">{school.kepalaSekolah}</div>
          <div>NIP. {school.nipKepalaSekolah}</div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Hidden measurement staging container for exact row-level pagination */}
      <div
        ref={stageRef}
        aria-hidden="true"
        className="no-print pointer-events-none fixed left-[-99999px] top-0 invisible text-slate-950"
        style={{
          width: `${contentWidthMm}mm`,
          fontFamily: font,
          fontSize: `${prefs.fontSizePt}pt`,
          lineHeight: prefs.lineHeight,
        }}
      >
        <div ref={rulerRef} style={{ height: '100mm', width: '1px' }} />

        <div data-measure="header">{renderHeaderBlock()}</div>

        <table className="w-full border-collapse border border-slate-900 text-[0.94em]">
          {renderSubjectColGroup()}
          <thead data-measure="subj-thead">
            <tr style={headerBgStyle}>
              <th className="border border-slate-900 px-2 py-2 text-center font-semibold">No</th>
              <th className="border border-slate-900 px-3 py-2 text-center font-semibold">
                Muatan Pelajaran
              </th>
              <th className="border border-slate-900 px-2 py-2 text-center font-semibold leading-tight">
                Nilai Akhir
              </th>
              <th className="border border-slate-900 px-3 py-2 text-center font-semibold">
                Capaian Kompetensi
              </th>
            </tr>
          </thead>
          <tbody>
            {subjectRowsData.map((row, idx) => (
              <tr key={row.subj.id} data-measure={`subj-row-${idx}`}>
                <td className="border border-slate-900 px-2 py-2 text-center align-middle tabular-nums">
                  {row.no}
                </td>
                <td className="border border-slate-900 px-3 py-2 align-middle">{row.subj.nama}</td>
                <td className="border border-slate-900 px-2 py-2 text-center align-middle tabular-nums font-semibold">
                  {row.finalScore ?? '-'}
                </td>
                <td className="border border-slate-900 px-3 py-2 align-top">{row.desc}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {prefs.showKokurikuler && (
          <div>
            <div data-measure="koku-top">
              <div className="mb-1 text-[1em] font-semibold text-slate-950">Kokurikuler</div>
              <table className="w-full border-collapse border border-slate-900 text-[0.94em]">
                <tbody>
                  <tr style={headerBgStyle}>
                    <td className="border border-slate-900 px-3 py-1.5 w-60 font-medium">
                      Jenis Kokurikuler
                    </td>
                    <td className="border border-slate-900 px-3 py-1.5">
                      : {kokurikulerConfig.jenisKokurikuler}
                    </td>
                  </tr>
                  <tr style={headerBgStyle}>
                    <td className="border border-slate-900 px-3 py-1.5 font-medium">Tema</td>
                    <td className="border border-slate-900 px-3 py-1.5">
                      : {kokurikulerConfig.tema}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <table className="w-full border-collapse border border-slate-900 text-[0.94em]">
              <tbody>
                {kokuRowsData.map((d, idx) => (
                  <tr key={d.id} data-measure={`koku-dim-${idx}`}>
                    <td colSpan={2} className="border border-slate-900 p-0">
                      <div
                        style={headerBgStyle}
                        className="border-b border-slate-900 px-3 py-1.5 font-medium"
                      >
                        Capaian Dimensi Profil Kelulusan {d.no} : {d.dimensi}
                      </div>
                      <div className="px-3 py-2.5 min-h-[48px]">{d.narrative}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {prefs.showEkstrakurikuler && (
          <table className="w-full border-collapse border border-slate-900 text-[0.94em]">
            {renderExtraColGroup()}
            <thead data-measure="extra-thead">
              <tr style={headerBgStyle}>
                <th className="border border-slate-900 px-2 py-1.5 text-center font-semibold">
                  No
                </th>
                <th className="border border-slate-900 px-3 py-1.5 text-center font-semibold">
                  Ekstrakurikuler
                </th>
                <th className="border border-slate-900 px-3 py-1.5 text-center font-semibold">
                  Predikat
                </th>
                <th className="border border-slate-900 px-3 py-1.5 text-center font-semibold">
                  Keterangan
                </th>
              </tr>
            </thead>
            <tbody>
              {extraRowsData.map((row, idx) => (
                <tr key={row.key} data-measure={`extra-row-${idx}`}>
                  <td className="border border-slate-900 px-2 py-2 text-center align-middle tabular-nums">
                    {row.no}
                  </td>
                  <td className="border border-slate-900 px-3 py-2 align-middle">{row.nama}</td>
                  <td className="border border-slate-900 px-3 py-2 text-center align-middle">
                    {row.predikat}
                  </td>
                  <td className="border border-slate-900 px-3 py-2 align-top">
                    {row.keterangan}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div data-measure="absensi">{renderAbsensi()}</div>
        <div data-measure="catatan-wali">{renderCatatanWali()}</div>
        {prefs.showCatatanOrangTua && <div data-measure="catatan-ortu">{renderCatatanOrtu()}</div>}
        {prefs.showKeputusan && <div data-measure="keputusan">{renderKeputusan()}</div>}
        <div data-measure="signature">{renderSignature()}</div>
      </div>

      {/* Rendered Exact Page Sheets */}
      {pages.map((pageItems, pageIdx) => {
        const groups = groupPageItems(pageItems);
        const isVeryLastPage = isLastStudent && pageIdx === pages.length - 1;

        return (
          <article
            key={`${student.id}-p${pageIdx}`}
            style={sheetStyle}
            className={`printable-sheet rapor-page-sheet text-slate-950 ${
              !isVeryLastPage ? 'page-break-after' : ''
            }`}
          >
            {groups.map((group, gIdx) => {
              const isFirstOnPage = gIdx === 0;

              if (group.kind === 'header') {
                return <React.Fragment key={`g-${gIdx}`}>{renderHeaderBlock()}</React.Fragment>;
              }

              if (group.kind === 'subjects') {
                return (
                  <div key={`g-${gIdx}`} className={isFirstOnPage ? '' : 'mt-3'}>
                    <table className="w-full border-collapse border border-slate-900 text-[0.94em]">
                      {renderSubjectColGroup()}
                      {renderSubjectThead()}
                      <tbody>{group.indices.map((i) => renderSubjectRow(i))}</tbody>
                    </table>
                  </div>
                );
              }

              if (group.kind === 'kokurikuler') {
                return (
                  <div key={`g-${gIdx}`} className={isFirstOnPage ? '' : 'mt-4'}>
                    {group.includeHeader && (
                      <div className="mb-1 text-[1em] font-semibold text-slate-950">
                        Kokurikuler
                      </div>
                    )}
                    <table className="w-full border-collapse border border-slate-900 text-[0.94em]">
                      <tbody>
                        {group.includeHeader && (
                          <>
                            <tr style={headerBgStyle}>
                              <td className="border border-slate-900 px-3 py-1.5 w-60 font-medium">
                                Jenis Kokurikuler
                              </td>
                              <td className="border border-slate-900 px-3 py-1.5">
                                : {kokurikulerConfig.jenisKokurikuler}
                              </td>
                            </tr>
                            <tr style={headerBgStyle}>
                              <td className="border border-slate-900 px-3 py-1.5 font-medium">
                                Tema
                              </td>
                              <td className="border border-slate-900 px-3 py-1.5">
                                : {kokurikulerConfig.tema}
                              </td>
                            </tr>
                          </>
                        )}
                        {group.dimIndices.map((idx) => {
                          const d = kokuRowsData[idx];
                          if (!d) return null;
                          return (
                            <tr key={d.id}>
                              <td colSpan={2} className="border border-slate-900 p-0">
                                <div
                                  style={headerBgStyle}
                                  className="border-b border-slate-900 px-3 py-1.5 font-medium"
                                >
                                  Capaian Dimensi Profil Kelulusan {d.no} : {d.dimensi}
                                </div>
                                <div className="px-3 py-2.5 min-h-[48px]">{d.narrative}</div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              }

              if (group.kind === 'extras') {
                return (
                  <div key={`g-${gIdx}`} className={isFirstOnPage ? '' : 'mt-4'}>
                    <table className="w-full border-collapse border border-slate-900 text-[0.94em]">
                      {renderExtraColGroup()}
                      {renderExtraThead()}
                      <tbody>{group.indices.map((i) => renderExtraRow(i))}</tbody>
                    </table>
                  </div>
                );
              }

              if (group.kind === 'absensi') {
                return (
                  <div key={`g-${gIdx}`} className={isFirstOnPage ? '' : 'mt-4'}>
                    {renderAbsensi()}
                  </div>
                );
              }

              if (group.kind === 'catatan-wali') {
                return (
                  <div key={`g-${gIdx}`} className={isFirstOnPage ? '' : 'mt-4'}>
                    {renderCatatanWali()}
                  </div>
                );
              }

              if (group.kind === 'catatan-ortu') {
                return (
                  <div key={`g-${gIdx}`} className={isFirstOnPage ? '' : 'mt-4'}>
                    {renderCatatanOrtu()}
                  </div>
                );
              }

              if (group.kind === 'keputusan') {
                return (
                  <div key={`g-${gIdx}`} className={isFirstOnPage ? '' : 'mt-4'}>
                    {renderKeputusan()}
                  </div>
                );
              }

              return (
                <div key={`g-${gIdx}`} className={isFirstOnPage ? 'pt-2' : 'mt-6'}>
                  {renderSignature()}
                </div>
              );
            })}
          </article>
        );
      })}
    </>
  );
}

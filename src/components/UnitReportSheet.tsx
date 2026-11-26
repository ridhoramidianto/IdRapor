import React, { useMemo } from 'react';
import { RaportState, Student, UnitReportPeriod } from '../types/rapor';
import { PAPER_DIMENSIONS_MM, resolveEffectiveFont } from '../utils/pdfExport';
import { computeStudentUnitReport, formatScoreNumber } from '../utils/unitReport';

interface UnitReportSheetProps {
  student: Student;
  period: UnitReportPeriod;
  previousPeriod: UnitReportPeriod | null;
  state: RaportState;
  showKepalaSekolah: boolean;
  isLastStudent?: boolean;
}

export function UnitReportSheet({
  student,
  period,
  previousPeriod,
  state,
  showKepalaSekolah,
  isLastStudent = true,
}: UnitReportSheetProps) {
  const { school, printPreferences: prefs } = state;
  const dim = PAPER_DIMENSIONS_MM[prefs.paperSize];
  const font = resolveEffectiveFont(prefs);

  const report = useMemo(
    () => computeStudentUnitReport(student, period, previousPeriod, state),
    [student, period, previousPeriod, state]
  );

  // Dynamically tighten typography slightly if there are many unit rows so each student always fits on 1 page
  const rowCount = report.rows.length;
  const effectiveFontPt =
    rowCount >= 14
      ? Math.max(8, prefs.fontSizePt - 2)
      : rowCount >= 10
        ? Math.max(8.5, prefs.fontSizePt - 1)
        : Math.min(prefs.fontSizePt, 11.5);
  const effectiveLineHeight = rowCount >= 12 ? Math.min(prefs.lineHeight, 1.25) : Math.min(prefs.lineHeight, 1.38);
  const cellPadClass = rowCount >= 13 ? 'px-1.5 py-0.5' : rowCount >= 9 ? 'px-2 py-1' : 'px-2 py-1.5';

  const schoolAddressParts = [
    school.alamatSekolah,
    school.kelurahan,
    school.kecamatan,
    school.kabupatenKota,
    school.provinsi,
  ]
    .map((p) => (p || '').trim())
    .filter(Boolean);

  const teacherNote = period.notesByStudent?.[student.id] ?? '';
  const headerBgStyle = { backgroundColor: prefs.tableHeaderBg || '#e3effa' };

  const sheetStyle: React.CSSProperties = {
    width: `${dim.width}mm`,
    minHeight: `${dim.height}mm`,
    maxHeight: `${dim.height}mm`,
    paddingTop: `${prefs.margins.top}mm`,
    paddingBottom: `${prefs.margins.bottom}mm`,
    paddingLeft: `${prefs.margins.left}mm`,
    paddingRight: `${prefs.margins.right}mm`,
    fontFamily: font,
    fontSize: `${effectiveFontPt}pt`,
    lineHeight: effectiveLineHeight,
    overflow: 'hidden',
  };

  let subjectDisplayNumber = 0;

  return (
    <article
      style={sheetStyle}
      className={`printable-sheet unit-report-sheet flex flex-col justify-between text-slate-950 ${
        !isLastStudent ? 'page-break-after' : ''
      }`}
    >
      <div>
        {/* 1. Kop Laporan */}
        <header className="border-b-2 border-slate-900 pb-2 text-center">
          <div className="text-[1.1em] font-bold uppercase tracking-wide text-slate-950">
            {school.namaSekolah || 'NAMA SEKOLAH'}
          </div>
          {schoolAddressParts.length > 0 && (
            <div className="mt-0.5 text-[0.78em] text-slate-700 leading-tight">
              {schoolAddressParts.join(', ')}
              {school.telepon ? ` · Telp. ${school.telepon}` : ''}
            </div>
          )}
          <div className="mt-1.5 text-[1.02em] font-bold uppercase tracking-wide text-slate-950">
            LAPORAN PERKEMBANGAN UNIT
          </div>
          <div className="text-[0.88em] font-semibold text-slate-800">
            Periode: {period.nama}
          </div>
        </header>

        {/* 2. Identitas Peserta Didik */}
        <section className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-0.5 text-[0.86em]">
          <div className="space-y-0.5">
            <div className="flex">
              <span className="w-36 shrink-0">Nama Peserta Didik</span>
              <span className="mr-1.5">:</span>
              <span className="font-semibold">{student.namaSiswa}</span>
            </div>
            <div className="flex">
              <span className="w-36 shrink-0">NIS / NISN</span>
              <span className="mr-1.5">:</span>
              <span className="tabular-nums">
                {student.noInduk || '-'} / {student.nisn || '-'}
              </span>
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="flex">
              <span className="w-28 shrink-0">Kelas</span>
              <span className="mr-1.5">:</span>
              <span>{school.kelas}</span>
            </div>
            <div className="flex">
              <span className="w-28 shrink-0">Semester</span>
              <span className="mr-1.5">:</span>
              <span>{school.semester === '1' ? '1 (Ganjil)' : '2 (Genap)'}</span>
            </div>
            <div className="flex">
              <span className="w-28 shrink-0">Tahun Ajaran</span>
              <span className="mr-1.5">:</span>
              <span>{school.tahunPelajaran}</span>
            </div>
          </div>
        </section>

        {/* 3. Tabel Nilai Per Mapel & Unit */}
        <section className="mt-2.5">
          {report.rows.length === 0 ? (
            <div className="border border-slate-900 p-4 text-center text-[0.88em] text-slate-600">
              Belum ada nilai pada periode ini untuk peserta didik ini.
            </div>
          ) : (
            <table className="w-full table-fixed border-collapse border border-slate-900 text-[0.84em]">
              <colgroup>
                <col style={{ width: '5%' }} />
                <col style={{ width: '21%' }} />
                <col style={{ width: '27%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: previousPeriod ? '13%' : '9%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: previousPeriod ? '10%' : '14%' }} />
              </colgroup>
              <thead>
                <tr style={headerBgStyle} className="font-semibold text-slate-950">
                  <th className={`border border-slate-900 ${cellPadClass} text-center`}>No</th>
                  <th className={`border border-slate-900 ${cellPadClass} text-left`}>
                    Mata Pelajaran
                  </th>
                  <th className={`border border-slate-900 ${cellPadClass} text-left`}>
                    Unit / Ruang Lingkup
                  </th>
                  <th className={`border border-slate-900 ${cellPadClass} text-center`}>
                    Nilai UH
                  </th>
                  <th className={`border border-slate-900 ${cellPadClass} text-center`}>
                    Nilai Tugas
                  </th>
                  <th className={`border border-slate-900 ${cellPadClass} text-center`}>
                    Nilai Unit
                  </th>
                  <th className={`border border-slate-900 ${cellPadClass} text-center`}>
                    KB/KKTP
                  </th>
                  <th className={`border border-slate-900 ${cellPadClass} text-center`}>Status</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row) => {
                  if (row.isFirstRowOfSubject) {
                    subjectDisplayNumber += 1;
                  }
                  const trendSymbol =
                    row.subjectTrend === 'up'
                      ? '▲'
                      : row.subjectTrend === 'down'
                        ? '▼'
                        : row.subjectTrend === 'same'
                          ? '='
                          : null;
                  const trendColorClass =
                    row.subjectTrend === 'up'
                      ? 'text-emerald-700 print:text-slate-950'
                      : row.subjectTrend === 'down'
                        ? 'text-[#D1000A] print:text-slate-950'
                        : 'text-slate-600 print:text-slate-950';

                  return (
                    <tr key={`${row.subject.id}-${row.unit.id}`}>
                      {row.isFirstRowOfSubject && (
                        <>
                          <td
                            rowSpan={row.subjectRowSpan}
                            className={`border border-slate-900 ${cellPadClass} text-center align-top tabular-nums`}
                          >
                            {subjectDisplayNumber}
                          </td>
                          <td
                            rowSpan={row.subjectRowSpan}
                            className={`border border-slate-900 ${cellPadClass} align-top font-medium break-words`}
                          >
                            {row.subject.nama}
                          </td>
                        </>
                      )}
                      <td className={`border border-slate-900 ${cellPadClass} align-top break-words`}>
                        <span className="font-semibold">{row.unit.unitLabel}</span>
                        {row.unit.ruangLingkup ? ` — ${row.unit.ruangLingkup}` : ''}
                      </td>
                      <td className={`border border-slate-900 ${cellPadClass} text-center tabular-nums`}>
                        {row.source === 'ringkas' ? '-' : formatScoreNumber(row.uh)}
                      </td>
                      <td className={`border border-slate-900 ${cellPadClass} text-center tabular-nums`}>
                        {row.source === 'ringkas' ? '-' : formatScoreNumber(row.tugas)}
                      </td>
                      <td className={`border border-slate-900 ${cellPadClass} text-center tabular-nums`}>
                        <span
                          className={
                            row.isBelowKB
                              ? 'font-bold text-[#D1000A] print:text-slate-950'
                              : 'font-semibold text-slate-950'
                          }
                        >
                          {formatScoreNumber(row.unitScore)}
                          {row.isBelowKB && <span className="hidden print:inline font-bold"> (*)</span>}
                        </span>
                        {row.isFirstRowOfSubject && trendSymbol && (
                          <span
                            className={`ml-1 inline-block text-[0.86em] font-bold ${trendColorClass}`}
                            title={
                              previousPeriod
                                ? `Perbandingan terhadap ${previousPeriod.nama}`
                                : undefined
                            }
                          >
                            {trendSymbol}
                          </span>
                        )}
                      </td>
                      <td className={`border border-slate-900 ${cellPadClass} text-center tabular-nums`}>
                        {row.kb}
                      </td>
                      <td
                        className={`border border-slate-900 ${cellPadClass} text-center font-medium ${
                          row.isBelowKB
                            ? 'text-[#D1000A] font-bold print:text-slate-950'
                            : 'text-slate-950'
                        }`}
                      >
                        {row.isBelowKB ? 'Perlu Bimbingan' : 'Tuntas'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* Legend & 5. Ringkasan Satu Baris */}
          {report.rows.length > 0 && (
            <div className="mt-1.5 space-y-1 text-[0.82em]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[0.9em] text-slate-600 print:text-slate-800">
                <span>
                  Keterangan: Nilai merah <span className="hidden print:inline">/ bertanda (*) </span>
                  menunjukkan capaian di bawah KB/KKTP.
                </span>
                {previousPeriod && (
                  <span>
                    Perbandingan vs {previousPeriod.nama}: <strong>▲</strong> naik ·{' '}
                    <strong>▼</strong> turun · <strong>=</strong> tetap
                  </span>
                )}
              </div>

              <div
                style={headerBgStyle}
                className="border border-slate-900 px-2.5 py-1.5 font-semibold text-slate-950"
              >
                Tuntas {report.tuntasSubjectCount} dari {report.subjectCount} mapel · Rata-rata
                nilai unit: {formatScoreNumber(report.averageUnitScore)}
              </div>
            </div>
          )}
        </section>

        {/* 6. Catatan Wali Kelas */}
        <section className="mt-2.5 avoid-break">
          <div className="mb-1 text-[0.86em] font-semibold text-slate-950">
            Catatan Wali Kelas
          </div>
          <div className="min-h-[44px] border border-slate-900 px-2.5 py-1.5 text-[0.84em] leading-snug whitespace-pre-wrap">
            {teacherNote.trim() ? teacherNote : '-'}
          </div>
        </section>
      </div>

      {/* 7. Tanda Tangan */}
      <footer className="avoid-break mt-4 pt-1 text-[0.84em]">
        <div className="grid grid-cols-2 gap-8 px-2">
          <div className="text-center">
            <div>Mengetahui,</div>
            <div>Orang Tua / Wali</div>
            <div className="h-14" />
            <div className="font-semibold">................................................</div>
          </div>

          <div className="text-center">
            <div>
              {school.kabupatenKota || '................'}, {school.tanggalRaport}
            </div>
            <div>Wali Kelas {school.kelas}</div>
            <div className="h-14" />
            <div className="font-semibold underline">
              {school.waliKelas || '................................'}
            </div>
            <div>NIP. {school.nipWaliKelas || '-'}</div>
          </div>
        </div>

        {showKepalaSekolah && (
          <div className="mt-3 text-center">
            <div>Mengetahui, Kepala Sekolah</div>
            <div className="h-12" />
            <div className="font-semibold underline">
              {school.kepalaSekolah || '................................'}
            </div>
            <div>NIP. {school.nipKepalaSekolah || '-'}</div>
          </div>
        )}
      </footer>
    </article>
  );
}

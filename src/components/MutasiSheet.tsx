import { MutasiEntry, RaportState, Student } from '../types/rapor';
import { PAPER_DIMENSIONS_MM, resolveEffectiveFont } from '../utils/pdfExport';

interface MutasiSheetProps {
  student?: Student;
  state: RaportState;
  showHeadmasterIdentity?: boolean;
  isBlankTemplate?: boolean;
  isLastSheet?: boolean;
}

export function MutasiSheet({
  student,
  state,
  showHeadmasterIdentity = false,
  isBlankTemplate = false,
  isLastSheet = true,
}: MutasiSheetProps) {
  const { school, printPreferences: prefs } = state;
  const dim = PAPER_DIMENSIONS_MM[prefs.paperSize];
  const font = resolveEffectiveFont(prefs);

  const rowHeightMm = prefs.paperSize === 'F4' ? 66 : prefs.paperSize === 'A4' ? 58 : 54;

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

  const rows: Array<MutasiEntry | undefined> = [0, 1, 2].map((idx) =>
    isBlankTemplate ? undefined : student?.mutasi?.[idx]
  );

  return (
    <article
      style={sheetStyle}
      className={`printable-sheet mutasi-sheet flex flex-col text-slate-950 ${
        isLastSheet ? '' : 'page-break-after'
      }`}
    >
      <h2
        style={{ fontFamily: 'inherit' }}
        className="text-center text-[1.25em] font-bold tracking-wide uppercase text-slate-950 mb-5"
      >
        KETERANGAN PINDAH SEKOLAH
      </h2>

      <div className="mb-3 flex items-baseline gap-1.5 text-[1em] text-slate-950">
        <span className="shrink-0">Nama Peserta Didik :</span>
        {!isBlankTemplate && student?.namaSiswa ? (
          <span className="font-semibold border-b border-dotted border-slate-700 min-w-[260px] pb-0.5">
            {student.namaSiswa}
          </span>
        ) : (
          <span className="text-slate-900 tracking-wide">
            ...............................................................................
          </span>
        )}
      </div>

      <table className="w-full border-collapse border border-slate-900 text-[0.95em]">
        <colgroup>
          <col style={{ width: '16%' }} />
          <col style={{ width: '17%' }} />
          <col style={{ width: '23%' }} />
          <col style={{ width: '44%' }} />
        </colgroup>
        <thead>
          <tr className="bg-white">
            <th className="border border-slate-900 px-2 py-2.5 text-center font-bold align-middle">
              Tanggal
            </th>
            <th className="border border-slate-900 px-2 py-2.5 text-center font-bold align-middle">
              Kelas yang Ditinggalkan
            </th>
            <th className="border border-slate-900 px-2 py-2.5 text-center font-bold align-middle">
              Alasan
            </th>
            <th className="border border-slate-900 px-3 py-2.5 text-center font-bold align-middle leading-snug">
              Tanda Tangan Kepala sekolah, Stempel Sekolah dan Tanda Tangan Orang Tua/Wali
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((entry, idx) => (
            <tr key={idx} className="avoid-break">
              <td
                style={{ height: `${rowHeightMm}mm` }}
                className="border border-slate-900 px-2.5 py-2.5 align-top text-center"
              >
                {entry?.tanggal?.trim() || ''}
              </td>
              <td className="border border-slate-900 px-2.5 py-2.5 align-top text-center">
                {entry?.kelasDitinggalkan?.trim() || ''}
              </td>
              <td className="border border-slate-900 px-2.5 py-2.5 align-top text-left whitespace-pre-wrap">
                {entry?.alasan?.trim() || ''}
              </td>
              <td className="border border-slate-900 px-3.5 py-2.5 align-top text-left text-[0.92em]">
                <div className="flex flex-col justify-between h-full">
                  <div>
                    <div className="mb-0.5 text-slate-900">
                      {entry?.tempatTanggal?.trim()
                        ? entry.tempatTanggal
                        : '..............., ........................................'}
                    </div>
                    <div className="text-slate-950">Kepala Sekolah</div>
                    <div className="h-9 flex items-end">
                      {showHeadmasterIdentity && school.kepalaSekolah ? (
                        <span className="font-semibold underline underline-offset-2">
                          {school.kepalaSekolah}
                        </span>
                      ) : (
                        <span className="inline-block w-48 border-b border-slate-900" />
                      )}
                    </div>
                    <div className="mt-0.5 text-slate-950">
                      NIP.{' '}
                      {showHeadmasterIdentity && school.nipKepalaSekolah
                        ? school.nipKepalaSekolah
                        : ''}
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="text-slate-950">Orang Tua/Wali</div>
                    <div className="h-9 flex items-end">
                      <span className="inline-block w-48 border-b border-slate-900" />
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

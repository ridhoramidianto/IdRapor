import { RaportState, Student } from '../types/rapor';
import { getJenjangFullName } from '../utils/calculations';
import { PAPER_DIMENSIONS_MM, resolveEffectiveFont } from '../utils/pdfExport';
import { TutWuriLogo } from './TutWuriLogo';

interface CoverSheetsProps {
  student: Student;
  state: RaportState;
  isLastStudent?: boolean;
}

export function CoverSheets({ student, state, isLastStudent = true }: CoverSheetsProps) {
  const { school, printPreferences: prefs } = state;
  const jenjangFull = getJenjangFullName(school.jenjang);
  const coverLine1 = prefs.coverTitleLine1 ?? 'RAPOR';
  const coverLine2 = prefs.coverTitleLine2 ?? 'PESERTA DIDIK';
  const coverLine3 = prefs.coverTitleLine3 ?? jenjangFull;
  const coverLine4 = prefs.coverTitleLine4 ?? `(${school.jenjang})`;
  const logoSizePx = prefs.coverLogoSizePx ?? 128;
  const dim = PAPER_DIMENSIONS_MM[prefs.paperSize];
  const font = resolveEffectiveFont(prefs);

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

  const pages: Array<'p1' | 'p2' | 'p3'> = [];
  if (prefs.showCoverPage1) pages.push('p1');
  if (prefs.showCoverPage2) pages.push('p2');
  if (prefs.showCoverPage3) pages.push('p3');

  const needsBreakAfter = (pageIdx: number) => {
    const isLastPageOfStudent = pageIdx === pages.length - 1;
    if (!isLastPageOfStudent) return true;
    return !isLastStudent;
  };

  return (
    <>
      {prefs.showCoverPage1 && (
        <article
          style={sheetStyle}
          className={`printable-sheet cover-sheet flex flex-col items-center justify-between text-center ${
            needsBreakAfter(pages.indexOf('p1')) ? 'page-break-after' : ''
          }`}
        >
          <div className="flex flex-col items-center pt-6">
            {prefs.showCoverLogo && (
              <div style={{ width: `${logoSizePx}px`, height: `${logoSizePx}px` }}>
                <TutWuriLogo
                  className="h-full w-full"
                  mode={prefs.coverLogoMode ?? 'official'}
                  customSrc={prefs.coverLogoCustomBase64}
                />
              </div>
            )}
            <div className="mt-10 space-y-2">
              {coverLine1 && (
                <h2
                  style={{ fontFamily: 'inherit' }}
                  className="text-[1.65em] font-bold tracking-[0.25em] text-slate-950"
                >
                  {coverLine1}
                </h2>
              )}
              {coverLine2 && (
                <div className="text-[1.35em] font-bold tracking-wide text-slate-950">
                  {coverLine2}
                </div>
              )}
              {coverLine3 && (
                <div className="text-[1.35em] font-bold tracking-wide text-slate-950">
                  {coverLine3}
                </div>
              )}
              {coverLine4 && (
                <div className="text-[1.35em] font-bold tracking-wide text-slate-950">
                  {coverLine4}
                </div>
              )}
            </div>
          </div>

          <div className="w-full max-w-md space-y-6">
            <div>
              <div className="mb-2 text-[1.05em] text-slate-900">Nama Peserta Didik :</div>
              <div className="border-2 border-slate-900 px-4 py-2.5 text-[1.2em] font-bold text-slate-950">
                {student.namaSiswa}
              </div>
            </div>

            <div>
              <div className="mb-2 text-[1.05em] text-slate-900">NIS / NISN</div>
              <div className="border-2 border-slate-900 px-4 py-2.5 text-[1.2em] font-bold tracking-wide text-slate-950">
                {student.noInduk} / {student.nisn}
              </div>
            </div>
          </div>

          <div className="pb-4 space-y-1 text-[1.05em] font-bold tracking-wide text-slate-950">
            <div>{prefs.coverMinistryLine1}</div>
            <div>{prefs.coverMinistryLine2}</div>
          </div>
        </article>
      )}

      {prefs.showCoverPage2 && (
        <article
          style={sheetStyle}
          className={`printable-sheet cover-sheet flex flex-col ${
            needsBreakAfter(pages.indexOf('p2')) ? 'page-break-after' : ''
          }`}
        >
          <div className="text-center space-y-1.5 pt-6 mb-14">
            {coverLine1 && (
              <h2
                style={{ fontFamily: 'inherit' }}
                className="text-[1.6em] font-bold tracking-[0.25em] text-slate-950"
              >
                {coverLine1}
              </h2>
            )}
            {coverLine2 && (
              <div className="text-[1.3em] font-bold text-slate-950">
                {coverLine2}
              </div>
            )}
            {(coverLine3 || coverLine4) && (
              <div className="text-[1.3em] font-bold text-slate-950">
                {[coverLine3, coverLine4].filter(Boolean).join(' ')}
              </div>
            )}
          </div>

          <div className="px-6">
            <table className="w-full text-[1.02em] text-slate-950">
              <tbody>
                <InfoRow label="Instansi" value={school.instansi} />
                <InfoRow label="Nama Sekolah" value={school.namaSekolah} />
                <InfoRow label="NIS" value={school.nis} />
                <InfoRow label="NPSN" value={school.npsn} />
                <InfoRow label="Alamat Sekolah" value={school.alamatSekolah} />
                <InfoRow label="Telepon" value={school.telepon} />
                <InfoRow label="Kode Pos" value={school.kodePos} />
                <InfoRow label="Desa / Kelurahan" value={school.kelurahan} />
                <InfoRow label="Kecamatan" value={school.kecamatan} />
                <InfoRow label="Kabupaten / Kota" value={school.kabupatenKota} />
                <InfoRow label="Provinsi" value={school.provinsi} />
                <InfoRow label="Website" value={school.website} />
                <InfoRow label="E-mail" value={school.email} />
              </tbody>
            </table>
          </div>
        </article>
      )}

      {prefs.showCoverPage3 && (
        <article
          style={sheetStyle}
          className={`printable-sheet cover-sheet flex flex-col justify-between ${
            needsBreakAfter(pages.indexOf('p3')) ? 'page-break-after' : ''
          }`}
        >
          <div className="px-4 pt-2">
            <h2
              style={{ fontFamily: 'inherit' }}
              className="mb-6 text-center text-[1.3em] font-bold tracking-wide text-slate-950"
            >
              {prefs.coverPage3Title ?? 'IDENTITAS PESERTA DIDIK'}
            </h2>

            <table className="w-full text-[0.95em] text-slate-950">
              <tbody>
                <InfoRow label="Nama Peserta Didik" value={student.namaSiswa} />
                <InfoRow label="NIS / NISN" value={`${student.noInduk} / ${student.nisn}`} />
                <InfoRow
                  label="Tempat, Tanggal Lahir"
                  value={`${student.tempatLahir}, ${student.tanggalLahir}`}
                />
                <InfoRow
                  label="Jenis Kelamin"
                  value={student.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                />
                <InfoRow label="Agama" value={student.agama} />
                <InfoRow label="Pendidikan sebelumnya" value={student.pendidikanSebelumnya} />
                <InfoRow label="Alamat Peserta Didik" value={student.alamatSiswa} />

                <tr>
                  <td colSpan={3} className="pt-3.5 pb-1 font-semibold">
                    Nama Orang Tua
                  </td>
                </tr>
                <InfoRow label="Ayah" value={student.orangTua.namaAyah} indent />
                <InfoRow label="Ibu" value={student.orangTua.namaIbu} indent />

                <tr>
                  <td colSpan={3} className="pt-3.5 pb-1 font-semibold">
                    Pekerjaan Orang Tua
                  </td>
                </tr>
                <InfoRow label="Ayah" value={student.orangTua.pekerjaanAyah} indent />
                <InfoRow label="Ibu" value={student.orangTua.pekerjaanIbu} indent />

                <tr>
                  <td colSpan={3} className="pt-3.5 pb-1 font-semibold">
                    Alamat Orang Tua
                  </td>
                </tr>
                <InfoRow label="Jalan" value={student.orangTua.alamatJalan} indent />
                <InfoRow label="Kelurahan/Desa" value={student.orangTua.alamatDesa} indent />
                <InfoRow label="Kecamatan" value={student.orangTua.alamatKecamatan} indent />
                <InfoRow
                  label="Kabupaten / Kota"
                  value={student.orangTua.alamatKabupaten}
                  indent
                />
                <InfoRow label="Provinsi" value={student.orangTua.alamatProvinsi} indent />
                <InfoRow label="Negara" value={student.orangTua.alamatNegara} indent />

                <tr>
                  <td colSpan={3} className="pt-3.5 pb-1 font-semibold">
                    Wali Peserta Didik
                  </td>
                </tr>
                <InfoRow label="Nama" value={student.wali.nama} indent />
                <InfoRow label="Pekerjaan" value={student.wali.pekerjaan} indent />
                <InfoRow label="Alamat" value={student.wali.alamat} indent />
              </tbody>
            </table>
          </div>

          <div className="mt-8 flex items-end justify-end gap-10 pr-6 pb-2">
            {prefs.showFotoSiswa && (
              <div className="flex h-32 w-24 items-center justify-center border border-slate-900 text-center text-xs text-slate-600 overflow-hidden">
                {student.fotoBase64 ? (
                  <img
                    src={student.fotoBase64}
                    alt={`Pas Foto ${student.namaSiswa}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>Pas Foto 3×4</span>
                )}
              </div>
            )}

            <div className="min-w-[230px] text-[0.95em] text-slate-950">
              <div>
                {school.kabupatenKota}, {school.tanggalRaport}
              </div>
              <div>Kepala Sekolah,</div>
              <div className="h-16" />
              <div className="font-bold underline">{school.kepalaSekolah}</div>
              <div>NIP. {school.nipKepalaSekolah}</div>
            </div>
          </div>
        </article>
      )}
    </>
  );
}

function InfoRow({
  label,
  value,
  indent = false,
}: {
  label: string;
  value?: string;
  indent?: boolean;
}) {
  return (
    <tr>
      <td className={`py-0.5 align-top w-52 ${indent ? 'pl-3' : ''}`}>{label}</td>
      <td className="py-0.5 align-top w-5 text-center">:</td>
      <td className="py-0.5 align-top">{value || ''}</td>
    </tr>
  );
}

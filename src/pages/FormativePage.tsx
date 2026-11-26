import { Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SubjectSelect } from '../components/SubjectSelect';
import { useRaport } from '../context/RaportContext';
import {
  computeSubjectFinalScore,
  flattenSubjectTPs,
  formatAgamaDisplay,
  generateFormativeDescriptions,
  isSubjectReligionBased,
  normalizeAgama,
} from '../utils/calculations';

export function FormativePage() {
  const { state, updateSubject, updateFormativeCell, bulkSetFormativeColumn } = useRaport();
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    state.subjects[0]?.id ?? ''
  );
  const [selectedAgama, setSelectedAgama] = useState<string>('Islam');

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

  const displayedStudentIds = useMemo(
    () => displayedStudents.map((s) => s.id),
    [displayedStudents]
  );

  const allTPs = subject
    ? flattenSubjectTPs(subject, isReligionMode ? selectedAgama : undefined)
    : [];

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-[#E9EAEA] bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[#141616]">
            Input Asesmen Formatif (KKTP 1 / 0)
          </h1>
          <p className="mt-0.5 text-sm text-[#3D4343]">
            Tandai ketercapaian Tujuan Pembelajaran untuk membentuk deskripsi Capaian Tertinggi dan Terendah pada Rapor secara otomatis.
          </p>
        </div>

        <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:flex-row sm:items-center sm:gap-2 min-w-0">
          <label htmlFor="form-subject" className="text-xs font-medium text-[#3D4343] shrink-0">
            Mata Pelajaran:
          </label>
          <SubjectSelect
            id="form-subject"
            subjects={state.subjects}
            value={selectedSubjectId}
            onChange={setSelectedSubjectId}
          />
        </div>
      </div>

      {subject && (
        <div
          className={`rounded-xl border px-5 transition-colors ${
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
                    · Tujuan Pembelajaran (TP) berlaku sama untuk semua siswa
                  </span>
                </>
              )}
            </div>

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

      {/* Petunjuk Pengisian */}
      <div className="rounded-xl border border-[#E9EAEA] bg-white px-5 py-4 text-xs text-[#3D4343] space-y-1">
        <div className="font-semibold text-[#141616]">Petunjuk Pengisian Asesmen Formatif:</div>
        <p>
          1. Kolom <strong>KKTP</strong>: Pilih <strong className="text-[#264790]">1</strong> jika siswa{' '}
          <strong>sudah menunjukkan pemahaman</strong> (memenuhi KKTP), pilih{' '}
          <strong className="text-[#e42d35]">0</strong> jika siswa{' '}
          <strong>membutuhkan bimbingan</strong> (belum memenuhi KKTP).
        </p>
        <p>
          2. Kolom <strong>Tampil</strong>: Pilih <strong>1</strong> untuk menampilkan TP tersebut di deskripsi Capaian Kompetensi Rapor, atau <strong>0</strong> jika tidak ditampilkan.
        </p>
      </div>

      {!subject || allTPs.length === 0 ? (
        <div className="rounded-xl border border-[#E9EAEA] bg-white p-10 text-center text-sm text-[#3D4343]">
          {subject && isReligionMode
            ? `Belum ada Tujuan Pembelajaran (TP) khusus agama ${selectedAgama}. Tambahkan Ruang Lingkup & TP agama ${selectedAgama} di menu Mata Pelajaran & TP.`
            : 'Mata pelajaran ini belum memiliki Tujuan Pembelajaran (TP). Tambahkan TP di menu Mata Pelajaran & TP.'}
        </div>
      ) : displayedStudents.length === 0 ? (
        <div className="rounded-xl border border-[#E9EAEA] bg-white p-10 text-center text-sm text-[#3D4343]">
          Belum ada siswa beragama <strong>{selectedAgama}</strong> pada Data Siswa.
        </div>
      ) : (
        <div className="rounded-xl border border-[#E9EAEA] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E9EAEA] bg-[#E9EAEA]/45 text-xs font-semibold text-[#3D4343]">
                  <th rowSpan={3} className="border-r border-[#E9EAEA] px-3 py-2 text-center w-12">
                    No
                  </th>
                  <th
                    rowSpan={3}
                    className="border-r border-[#E9EAEA] px-4 py-2 text-left min-w-[190px] sticky left-0 bg-[#E9EAEA]/45 z-10 text-[#141616]"
                  >
                    Nama Siswa
                  </th>
                  <th
                    colSpan={allTPs.length * 2}
                    className="border-b border-r border-[#E9EAEA] bg-[#CFDEFF] px-3 py-2 text-center text-[#264790]"
                  >
                    Tujuan Pembelajaran — {subject.nama}
                    {isReligionMode ? ` (${selectedAgama})` : ''}
                  </th>
                  <th
                    rowSpan={3}
                    className="border-r border-[#E9EAEA] bg-[#E9EAEA]/45 px-4 py-2 text-left min-w-[240px] text-[#141616]"
                  >
                    Deskripsi Capaian Tertinggi dalam Rapor
                  </th>
                  <th
                    rowSpan={3}
                    className="bg-[#E9EAEA]/45 px-4 py-2 text-left min-w-[240px] text-[#141616]"
                  >
                    Deskripsi Capaian Terendah dalam Rapor
                  </th>
                </tr>

                {/* TP Headers */}
                <tr className="border-b border-[#E9EAEA] bg-[#CFDEFF]/45 text-xs text-[#3D4343]">
                  {allTPs.map((tp) => (
                    <th
                      key={tp.id}
                      colSpan={2}
                      className="border-r border-[#E9EAEA] px-2 py-2 text-center align-top min-w-[130px] max-w-[170px]"
                    >
                      <div className="font-mono-num font-bold text-[#141616]">{tp.kode}</div>
                      <div className="mt-1 line-clamp-3 text-[11px] font-normal text-[#3D4343] leading-snug">
                        {tp.deskripsi || '-'}
                      </div>
                    </th>
                  ))}
                </tr>

                {/* Sub-columns KKTP & Tampil with quick-fill */}
                <tr className="border-b border-[#E9EAEA] bg-[#E9EAEA]/45 text-[11px] font-semibold text-[#3D4343]">
                  {allTPs.map((tp) => (
                    <TPSubHeaders
                      key={tp.id}
                      onSetAllKKTP={(val) =>
                        bulkSetFormativeColumn(
                          subject.id,
                          tp.id,
                          'kktp',
                          val,
                          isReligionMode ? displayedStudentIds : undefined
                        )
                      }
                      onSetAllTampil={(val) =>
                        bulkSetFormativeColumn(
                          subject.id,
                          tp.id,
                          'tampil',
                          val,
                          isReligionMode ? displayedStudentIds : undefined
                        )
                      }
                    />
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E9EAEA]">
                {displayedStudents.map((stu) => {
                  const stuFormative = state.formative[subject.id]?.[stu.id];
                  const finalScore = computeSubjectFinalScore(
                    subject,
                    state.summative[subject.id]?.[stu.id],
                    state.weights,
                    stu.agama
                  );
                  const desc = generateFormativeDescriptions(
                    stu.namaSiswa,
                    subject,
                    stuFormative,
                    finalScore,
                    stu.agama
                  );

                  return (
                    <tr key={stu.id} className="hover:bg-[#E9EAEA]/45 align-top">
                      <td className="border-r border-[#E9EAEA] px-3 py-3 text-center font-mono-num text-[#3D4343]">
                        {stu.no}
                      </td>
                      <td className="border-r border-[#E9EAEA] px-4 py-3 font-medium text-[#141616] sticky left-0 bg-white z-10">
                        <div>{stu.namaSiswa}</div>
                        {isReligionMode && (
                          <div className="text-[11px] font-normal text-[#3D4343]/80">
                            {formatAgamaDisplay(stu.agama) || stu.agama || '-'}
                          </div>
                        )}
                      </td>

                      {allTPs.map((tp) => {
                        const cell = stuFormative?.[tp.id] ?? { kktp: null, tampil: 1 };
                        return (
                          <FormativeCellInputs
                            key={tp.id}
                            kktp={cell.kktp}
                            tampil={cell.tampil}
                            onToggleKKTP={(next) =>
                              updateFormativeCell(subject.id, stu.id, tp.id, { kktp: next })
                            }
                            onToggleTampil={(next) =>
                              updateFormativeCell(subject.id, stu.id, tp.id, { tampil: next })
                            }
                          />
                        );
                      })}

                      <td className="border-r border-[#E9EAEA] px-3.5 py-2.5 text-xs leading-relaxed text-[#3D4343]">
                        {desc.tertinggi || (
                          <span className="text-[#3D4343]/50 italic">
                            Belum ada TP dengan KKTP = 1 & Tampil = 1
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-xs leading-relaxed text-[#3D4343]">
                        {desc.terendah || (
                          <span className="text-[#3D4343]/50 italic">
                            Tidak ada TP perlu bimbingan yang ditampilkan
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
  );
}

function TPSubHeaders({
  onSetAllKKTP,
  onSetAllTampil,
}: {
  onSetAllKKTP: (val: 0 | 1) => void;
  onSetAllTampil: (val: 0 | 1) => void;
}) {
  return (
    <>
      <th className="border-r border-[#E9EAEA] px-1.5 py-1.5 text-center w-16">
        <div>KKTP</div>
        <div className="mt-1 flex justify-center gap-1">
          <button
            type="button"
            onClick={() => onSetAllKKTP(1)}
            title="Set semua siswa 1"
            className="rounded border border-[#3B5FB1]/40 bg-[#CFDEFF] px-1.5 py-0.5 text-[10px] font-semibold text-[#264790] hover:bg-[#3B5FB1]/25"
          >
            1
          </button>
          <button
            type="button"
            onClick={() => onSetAllKKTP(0)}
            title="Set semua siswa 0"
            className="rounded border border-[#e42d35]/30 bg-[#fce8e8] px-1.5 py-0.5 text-[10px] font-semibold text-[#D1000A] hover:bg-[#e42d35]/20"
          >
            0
          </button>
        </div>
      </th>
      <th className="border-r border-[#E9EAEA] px-1.5 py-1.5 text-center w-16">
        <div>Tampil</div>
        <div className="mt-1 flex justify-center gap-1">
          <button
            type="button"
            onClick={() => onSetAllTampil(1)}
            title="Tampilkan semua"
            className="rounded border border-[#E9EAEA] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#141616] hover:bg-[#CFDEFF] hover:text-[#264790]"
          >
            1
          </button>
          <button
            type="button"
            onClick={() => onSetAllTampil(0)}
            title="Sembunyikan semua"
            className="rounded border border-[#E9EAEA] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#3D4343]/70 hover:bg-[#E9EAEA]/45"
          >
            0
          </button>
        </div>
      </th>
    </>
  );
}

function FormativeCellInputs({
  kktp,
  tampil,
  onToggleKKTP,
  onToggleTampil,
}: {
  kktp: 0 | 1 | null;
  tampil: 0 | 1;
  onToggleKKTP: (val: 0 | 1) => void;
  onToggleTampil: (val: 0 | 1) => void;
}) {
  return (
    <>
      <td className="border-r border-[#E9EAEA] p-1.5 text-center">
        <div className="inline-flex rounded-md border border-[#E9EAEA] overflow-hidden">
          <button
            type="button"
            onClick={() => onToggleKKTP(1)}
            title="1: Sudah menunjukkan pemahaman"
            className={`h-7 w-7 font-mono-num text-xs font-bold transition-colors ${
              kktp === 1
                ? 'bg-[#264790] text-white'
                : 'bg-white text-[#3D4343]/70 hover:bg-[#CFDEFF] hover:text-[#264790]'
            }`}
          >
            1
          </button>
          <button
            type="button"
            onClick={() => onToggleKKTP(0)}
            title="0: Membutuhkan bimbingan"
            className={`h-7 w-7 font-mono-num text-xs font-bold border-l border-[#E9EAEA] transition-colors ${
              kktp === 0
                ? 'bg-[#e42d35] text-white'
                : 'bg-white text-[#3D4343]/70 hover:bg-[#fce8e8] hover:text-[#D1000A]'
            }`}
          >
            0
          </button>
        </div>
      </td>
      <td className="border-r border-[#E9EAEA] p-1.5 text-center">
        <button
          type="button"
          onClick={() => onToggleTampil(tampil === 1 ? 0 : 1)}
          title={tampil === 1 ? 'Ditampilkan di Rapor (klik untuk ubah)' : 'Tidak ditampilkan (klik untuk ubah)'}
          className={`h-7 w-10 rounded-md border font-mono-num text-xs font-bold transition-colors ${
            tampil === 1
              ? 'border-[#3B5FB1]/45 bg-[#CFDEFF] text-[#264790] hover:bg-[#3B5FB1]/25'
              : 'border-[#E9EAEA] bg-[#E9EAEA]/45 text-[#3D4343]/60 hover:bg-[#E9EAEA]/60'
          }`}
        >
          {tampil}
        </button>
      </td>
    </>
  );
}

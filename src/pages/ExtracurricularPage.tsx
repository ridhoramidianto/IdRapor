import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StudentNavigator } from '../components/StudentNavigator';
import { useRaport } from '../context/RaportContext';
import { ExtraPredikat } from '../types/rapor';
import { normalizeExtraPredikat } from '../utils/calculations';

const EXTRA_PREDIKAT_OPTIONS: ExtraPredikat[] = ['A', 'B', 'C', 'D'];

export function ExtracurricularPage() {
  const { state, upsertStudentExtra, removeStudentExtra } = useRaport();
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    state.students[0]?.id ?? ''
  );
  const [newExtraId, setNewExtraId] = useState<string>(
    state.extracurriculars[0]?.id ?? ''
  );

  useEffect(() => {
    if (!state.students.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(state.students[0]?.id ?? '');
    }
  }, [state.students, selectedStudentId]);

  useEffect(() => {
    if (!state.extracurriculars.some((e) => e.id === newExtraId)) {
      setNewExtraId(state.extracurriculars[0]?.id ?? '');
    }
  }, [state.extracurriculars, newExtraId]);

  const student = state.students.find((s) => s.id === selectedStudentId);
  const records = student ? state.studentExtras[student.id] ?? [] : [];

  const availableToAdd = state.extracurriculars.filter(
    (e) => !records.some((r) => r.extraId === e.id)
  );

  const handleAddForStudent = () => {
    if (!student || !newExtraId) return;
    const master = state.extracurriculars.find((e) => e.id === newExtraId);
    if (!master) return;
    upsertStudentExtra(student.id, {
      extraId: master.id,
      predikat: 'B',
      keterangan: master.keteranganDefault,
    });
    const remaining = availableToAdd.filter((e) => e.id !== master.id);
    if (remaining[0]) setNewExtraId(remaining[0].id);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E9EAEA] bg-white p-5">
        <h1 className="font-display text-xl font-bold text-[#141616]">
          Penilaian Ekstrakurikuler Siswa
        </h1>
        <p className="mt-0.5 text-sm text-[#3D4343]">
          Tetapkan kegiatan ekstrakurikuler yang diikuti setiap siswa beserta predikat dan keterangannya. Data tampil terpisah dari mapel wajib di Rapor.
        </p>
      </div>

      <StudentNavigator
        students={state.students}
        selectedStudentId={selectedStudentId}
        onSelectStudent={setSelectedStudentId}
      />

      {student && (
        <div className="rounded-xl border border-[#E9EAEA] bg-white p-6 space-y-5">
          <div className="flex flex-col gap-3 border-b border-[#E9EAEA] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#141616]">
                Ekstrakurikuler Diikuti — {student.namaSiswa}
              </h2>
              <p className="text-xs text-[#3D4343] font-mono-num">
                NIS {student.noInduk} · NISN {student.nisn}
              </p>
            </div>

            {availableToAdd.length > 0 && (
              <div className="flex w-full sm:w-auto items-center gap-2 min-w-0">
                <select
                  value={availableToAdd.some((e) => e.id === newExtraId) ? newExtraId : availableToAdd[0].id}
                  onChange={(e) => setNewExtraId(e.target.value)}
                  className="h-9 min-w-0 flex-1 sm:flex-initial sm:max-w-[260px] truncate rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                >
                  {availableToAdd.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nama}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const targetId = availableToAdd.some((e) => e.id === newExtraId)
                      ? newExtraId
                      : availableToAdd[0].id;
                    const master = state.extracurriculars.find((e) => e.id === targetId);
                    if (master && student) {
                      upsertStudentExtra(student.id, {
                        extraId: master.id,
                        predikat: 'B',
                        keterangan: master.keteranganDefault,
                      });
                    }
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-3.5 text-xs font-medium text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambahkan</span>
                </button>
              </div>
            )}
          </div>

          {records.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-[#3D4343]">
                Siswa ini belum memiliki catatan kegiatan ekstrakurikuler.
              </p>
              {availableToAdd.length > 0 && (
                <button
                  type="button"
                  onClick={handleAddForStudent}
                  className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white px-3.5 text-xs font-medium text-[#141616] hover:bg-[#E9EAEA]/45"
                >
                  <Plus className="h-4 w-4 text-[#264790]" />
                  <span>Tambah {availableToAdd[0].nama}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E9EAEA] bg-[#E9EAEA]/45 text-xs font-semibold text-[#3D4343]">
                    <th className="px-4 py-3 w-12">No</th>
                    <th className="px-4 py-3 w-48">Ekstrakurikuler</th>
                    <th className="px-4 py-3 w-36">
                      <div>Predikat</div>
                      <div className="text-[10px] font-normal text-[#3D4343]/70">
                        A · B · C · D
                      </div>
                    </th>
                    <th className="px-4 py-3">Keterangan di Rapor</th>
                    <th className="px-4 py-3 text-right w-20">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9EAEA]/70">
                  {records.map((rec, idx) => {
                    const master = state.extracurriculars.find((e) => e.id === rec.extraId);
                    if (!master) return null;
                    const currentPredikat = normalizeExtraPredikat(rec.predikat);
                    return (
                      <tr key={rec.extraId} className="align-top hover:bg-[#E9EAEA]/45">
                        <td className="px-4 py-3 font-mono-num text-[#3D4343]">{idx + 1}</td>
                        <td className="px-4 py-3 font-semibold text-[#141616]">{master.nama}</td>
                        <td className="px-4 py-3">
                          <select
                            value={currentPredikat}
                            onChange={(e) =>
                              upsertStudentExtra(student.id, {
                                ...rec,
                                predikat: e.target.value as ExtraPredikat,
                              })
                            }
                            aria-label={`Predikat ${master.nama}`}
                            className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-sm font-semibold text-[#141616] focus:border-[#264790] focus:outline-none"
                          >
                            {EXTRA_PREDIKAT_OPTIONS.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <textarea
                            rows={2}
                            value={rec.keterangan}
                            onChange={(e) =>
                              upsertStudentExtra(student.id, {
                                ...rec,
                                keterangan: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-[#E9EAEA] p-2 text-xs leading-relaxed text-[#141616] focus:border-[#264790] focus:outline-none"
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => removeStudentExtra(student.id, rec.extraId)}
                            aria-label={`Hapus ${master.nama}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E9EAEA] text-[#3D4343]/70 hover:border-[#e42d35]/40 hover:bg-[#fce8e8] hover:text-[#e42d35]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

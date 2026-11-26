import { Plus, Trash2, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { useRaport } from '../context/RaportContext';
import { KokurikulerDimension, KokurikulerPredikat } from '../types/rapor';
import {
  ALL_DEEP_LEARNING_DIMENSIONS,
  generateKokurikulerNarrative,
} from '../utils/calculations';

const PREDIKAT_OPTIONS: KokurikulerPredikat[] = [
  'Mulai Berkembang',
  'Berkembang',
  'Cakap',
  'Mahir',
];

export function KokurikulerPage() {
  const { state, updateKokurikulerConfig, updateStudentKokurikuler } = useRaport();
  const [activeTab, setActiveTab] = useState<'penilaian' | 'pengaturan'>('penilaian');
  const [selectedDimId, setSelectedDimId] = useState<string>(
    state.kokurikulerConfig.dimensions[0]?.id ?? ''
  );

  const config = state.kokurikulerConfig;
  const activeDim =
    config.dimensions.find((d) => d.id === selectedDimId) ?? config.dimensions[0];

  const handleAddDimension = () => {
    const newDim: KokurikulerDimension = {
      id: `dim-${Date.now()}`,
      dimensi: 'Kreativitas',
      templateBerkembang: 'menghasilkan gagasan sederhana dengan arahan guru.',
      templateCakap: 'mengembangkan gagasan kreatif lintas mata pelajaran secara konsisten.',
      templateMahir: 'menciptakan karya orisinal dan solusi inovatif secara mandiri.',
    };
    updateKokurikulerConfig({
      ...config,
      dimensions: [...config.dimensions, newDim],
    });
    setSelectedDimId(newDim.id);
  };

  const handleUpdateDimension = (id: string, patch: Partial<KokurikulerDimension>) => {
    updateKokurikulerConfig({
      ...config,
      dimensions: config.dimensions.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    });
  };

  const handleRemoveDimension = (id: string) => {
    updateKokurikulerConfig({
      ...config,
      dimensions: config.dimensions.filter((d) => d.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-[#E9EAEA] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[#141616]">
            Kokurikuler (Pembelajaran Mendalam / Deep Learning)
          </h1>
          <p className="mt-0.5 text-sm text-[#3D4343]">
            Atur tema pembelajaran kolaborasi lintas disiplin ilmu dan nilai capaian Dimensi Profil Kelulusan.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#E9EAEA]/75 p-1 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setActiveTab('penilaian')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'penilaian'
                ? 'bg-white text-[#264790] shadow-sm'
                : 'text-[#3D4343] hover:text-[#141616]'
            }`}
          >
            Penilaian Siswa
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pengaturan')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'pengaturan'
                ? 'bg-white text-[#264790] shadow-sm'
                : 'text-[#3D4343] hover:text-[#141616]'
            }`}
          >
            Tema & Dimensi ({config.dimensions.length})
          </button>
        </div>
      </div>

      {activeTab === 'pengaturan' ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E9EAEA] bg-white p-6">
            <h2 className="font-display text-base font-bold text-[#141616] border-b border-[#E9EAEA] pb-3">
              Identitas Program Kokurikuler
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#3D4343] mb-1.5">
                  Jenis Kokurikuler
                </label>
                <input
                  type="text"
                  value={config.jenisKokurikuler}
                  onChange={(e) =>
                    updateKokurikulerConfig({ ...config, jenisKokurikuler: e.target.value })
                  }
                  placeholder="Contoh: Pembelajaran kolaborasi lintas disiplin ilmu"
                  className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3D4343] mb-1.5">
                  Tema Kokurikuler
                </label>
                <input
                  type="text"
                  value={config.tema}
                  onChange={(e) => updateKokurikulerConfig({ ...config, tema: e.target.value })}
                  placeholder="Contoh: Peduli Lingkungan"
                  className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E9EAEA] bg-white p-6">
            <div className="flex items-center justify-between gap-3 border-b border-[#E9EAEA] pb-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#141616]">
                  Dimensi Profil Kelulusan (8 Dimensi Deep Learning)
                </h2>
                <p className="mt-0.5 text-xs text-[#3D4343]">
                  Setiap dimensi yang ditambahkan akan tampil pada bagian Kokurikuler di Rapor Siswa.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddDimension}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-3.5 text-xs font-medium text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Dimensi</span>
              </button>
            </div>

            <div className="mt-4 divide-y divide-[#E9EAEA]">
              {config.dimensions.map((dim, idx) => (
                <div key={dim.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num text-xs font-bold text-[#264790]">
                        Dimensi {idx + 1}
                      </span>
                      <select
                        value={dim.dimensi}
                        onChange={(e) =>
                          handleUpdateDimension(dim.id, { dimensi: e.target.value })
                        }
                        className="h-9 rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm font-semibold text-[#141616] focus:border-[#264790] focus:outline-none"
                      >
                        {ALL_DEEP_LEARNING_DIMENSIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveDimension(dim.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E9EAEA] px-2.5 text-xs text-[#3D4343] hover:border-[#e42d35]/40 hover:bg-[#fce8e8] hover:text-[#e42d35] whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-[#3D4343] mb-1">
                        Template Predikat Berkembang
                      </label>
                      <textarea
                        rows={2}
                        value={dim.templateBerkembang}
                        onChange={(e) =>
                          handleUpdateDimension(dim.id, { templateBerkembang: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E9EAEA] p-2.5 text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#3D4343] mb-1">
                        Template Predikat Cakap
                      </label>
                      <textarea
                        rows={2}
                        value={dim.templateCakap}
                        onChange={(e) =>
                          handleUpdateDimension(dim.id, { templateCakap: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E9EAEA] p-2.5 text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#3D4343] mb-1">
                        Template Predikat Mahir
                      </label>
                      <textarea
                        rows={2}
                        value={dim.templateMahir}
                        onChange={(e) =>
                          handleUpdateDimension(dim.id, { templateMahir: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E9EAEA] p-2.5 text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E9EAEA] bg-white overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-[#E9EAEA] bg-[#E9EAEA]/45 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-[#3D4343]">
              <span className="font-semibold text-[#141616]">{config.jenisKokurikuler}</span>
              <span className="mx-2 text-[#3D4343]/40">·</span>
              <span>Tema: <strong className="text-[#141616]">{config.tema}</strong></span>
            </div>

            {config.dimensions.length > 0 && (
              <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:flex-row sm:items-center sm:gap-2 min-w-0">
                <label htmlFor="dim-select" className="text-xs font-medium text-[#3D4343] shrink-0">
                  Pilih Dimensi:
                </label>
                <select
                  id="dim-select"
                  value={activeDim?.id ?? ''}
                  onChange={(e) => setSelectedDimId(e.target.value)}
                  className="h-9 w-full min-w-0 max-w-full sm:w-auto sm:max-w-[320px] truncate rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm font-medium text-[#141616] focus:border-[#264790] focus:outline-none"
                >
                  {config.dimensions.map((d, idx) => (
                    <option key={d.id} value={d.id}>
                      Dimensi {idx + 1}: {d.dimensi}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {!activeDim ? (
            <div className="p-10 text-center text-sm text-[#3D4343]">
              Tambahkan minimal satu Dimensi Profil Kelulusan pada tab Tema & Dimensi.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E9EAEA] bg-[#E9EAEA]/45 text-xs font-semibold text-[#3D4343]">
                    <th className="px-4 py-3 w-12">No</th>
                    <th className="px-4 py-3 min-w-[200px]">Nama Siswa</th>
                    <th className="px-4 py-3 w-48">Capaian Predikat</th>
                    <th className="px-4 py-3 min-w-[360px]">
                      Narasi Capaian Dimensi ({activeDim.dimensi})
                    </th>
                    <th className="px-4 py-3 text-right w-36">Otomatis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9EAEA]/70">
                  {state.students.map((stu) => {
                    const entry = state.studentKokurikuler[stu.id]?.[activeDim.id] ?? {
                      predikat: 'Cakap' as KokurikulerPredikat,
                      catatan: generateKokurikulerNarrative(
                        stu.namaSiswa,
                        activeDim,
                        'Cakap'
                      ),
                    };

                    return (
                      <tr key={stu.id} className="align-top hover:bg-[#E9EAEA]/45">
                        <td className="px-4 py-3 font-mono-num text-[#3D4343]">{stu.no}</td>
                        <td className="px-4 py-3 font-medium text-[#141616]">{stu.namaSiswa}</td>
                        <td className="px-4 py-3">
                          <select
                            value={entry.predikat}
                            onChange={(e) => {
                              const nextPredikat = e.target.value as KokurikulerPredikat;
                              updateStudentKokurikuler(stu.id, activeDim.id, {
                                predikat: nextPredikat,
                                catatan: generateKokurikulerNarrative(
                                  stu.namaSiswa,
                                  activeDim,
                                  nextPredikat
                                ),
                              });
                            }}
                            className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                          >
                            {PREDIKAT_OPTIONS.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <textarea
                            rows={2}
                            value={entry.catatan}
                            onChange={(e) =>
                              updateStudentKokurikuler(stu.id, activeDim.id, {
                                ...entry,
                                catatan: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-[#E9EAEA] p-2 text-xs leading-relaxed text-[#141616] focus:border-[#264790] focus:outline-none"
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              updateStudentKokurikuler(stu.id, activeDim.id, {
                                ...entry,
                                catatan: generateKokurikulerNarrative(
                                  stu.namaSiswa,
                                  activeDim,
                                  entry.predikat
                                ),
                              })
                            }
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#3B5FB1]/40 bg-[#CFDEFF] px-2.5 text-xs font-medium text-[#264790] hover:bg-[#3B5FB1]/20 whitespace-nowrap shrink-0"
                          >
                            <Wand2 className="h-3.5 w-3.5 text-[#264790]" />
                            <span>Buat Narasi</span>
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

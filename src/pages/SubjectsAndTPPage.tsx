import { BookOpen, Layers, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useRaport } from '../context/RaportContext';
import { ExtracurricularMaster, ScopeUnit, Subject } from '../types/rapor';
import {
  STANDARD_RELIGIONS,
  formatAgamaDisplay,
  isSubjectReligionBased,
  normalizeAgama,
} from '../utils/calculations';

export function SubjectsAndTPPage() {
  const {
    state,
    addSubject,
    updateSubject,
    deleteSubject,
    addExtracurricular,
    updateExtracurricular,
    deleteExtracurricular,
  } = useRaport();

  const [activeTab, setActiveTab] = useState<'wajib' | 'ekstra'>('wajib');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    state.subjects[0]?.id ?? ''
  );
  const [selectedAgama, setSelectedAgama] = useState<string>('Islam');

  // Subject modal state
  const [subjectModal, setSubjectModal] = useState<{
    id?: string;
    nama: string;
    kode: string;
    urutan: number;
    isReligionSubject: boolean;
  } | null>(null);

  // Extracurricular modal state
  const [extraModal, setExtraModal] = useState<
    (Omit<ExtracurricularMaster, 'id'> & { id?: string }) | null
  >(null);

  useEffect(() => {
    if (!state.subjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(state.subjects[0]?.id ?? '');
    }
  }, [state.subjects, selectedSubjectId]);

  const selectedSubject = state.subjects.find((s) => s.id === selectedSubjectId);
  const isReligionMode = selectedSubject ? isSubjectReligionBased(selectedSubject) : false;

  // Build ordered list of religions + student count from Data Siswa
  const { religionOptions, studentCountsByNorm } = useMemo(() => {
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

    for (const r of STANDARD_RELIGIONS) {
      pushAgama(r);
    }

    if (selectedSubject) {
      for (const u of selectedSubject.units) {
        if (u.agama?.trim()) {
          pushAgama(u.agama);
        }
      }
    }

    return { religionOptions: ordered, studentCountsByNorm: counts };
  }, [state.students, selectedSubject]);

  useEffect(() => {
    if (religionOptions.length === 0) return;
    const currentNorm = normalizeAgama(selectedAgama);
    const hasMatch = religionOptions.some((r) => normalizeAgama(r) === currentNorm);
    if (!hasMatch) {
      setSelectedAgama(religionOptions[0]);
    }
  }, [religionOptions, selectedAgama]);

  const hasUntaggedUnits = useMemo(() => {
    if (!selectedSubject || !isReligionMode) return false;
    return selectedSubject.units.some((u) => !u.agama?.trim());
  }, [selectedSubject, isReligionMode]);

  const visibleUnits = useMemo(() => {
    if (!selectedSubject) return [];
    if (!isReligionMode) return selectedSubject.units;
    const targetNorm = normalizeAgama(selectedAgama);
    if (selectedAgama === '__umum__') {
      return selectedSubject.units.filter((u) => !u.agama?.trim());
    }
    return selectedSubject.units.filter(
      (u) => normalizeAgama(u.agama) === targetNorm
    );
  }, [selectedSubject, isReligionMode, selectedAgama]);

  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectModal) return;
    if (subjectModal.id) {
      const existing = state.subjects.find((s) => s.id === subjectModal.id);
      if (existing) {
        updateSubject({
          ...existing,
          nama: subjectModal.nama,
          kode: subjectModal.kode,
          urutan: subjectModal.urutan,
          isReligionSubject: subjectModal.isReligionSubject,
        });
      }
    } else {
      const unitId = `u-${Date.now()}`;
      const tpId = `tp-${Date.now()}`;
      addSubject({
        nama: subjectModal.nama,
        kode: subjectModal.kode,
        urutan: subjectModal.urutan,
        isReligionSubject: subjectModal.isReligionSubject,
        units: [
          {
            id: unitId,
            unitLabel: 'Unit 1',
            ruangLingkup: 'Ruang Lingkup 1',
            capaianKompetensi: '',
            kb: 75,
            ...(subjectModal.isReligionSubject ? { agama: religionOptions[0] || 'Islam' } : {}),
            tps: [
              {
                id: tpId,
                kode: 'TP 1',
                deskripsi: 'memahami konsep dasar pembelajaran pada unit 1',
              },
            ],
          },
        ],
      });
    }
    setSubjectModal(null);
  };

  const handleToggleReligionMode = (subject: Subject) => {
    const nextVal = !isSubjectReligionBased(subject);
    const fallbackAgama = selectedAgama === '__umum__' ? religionOptions[0] || 'Islam' : selectedAgama;
    const updatedUnits = nextVal
      ? subject.units.map((u) => (u.agama?.trim() ? u : { ...u, agama: fallbackAgama }))
      : subject.units;
    updateSubject({
      ...subject,
      isReligionSubject: nextVal,
      units: updatedUnits,
    });
  };

  const handleAddUnit = (subject: Subject) => {
    const activeReligion = isReligionMode
      ? selectedAgama === '__umum__'
        ? undefined
        : selectedAgama
      : undefined;
    const scopedUnits = isReligionMode
      ? subject.units.filter((u) =>
          activeReligion ? normalizeAgama(u.agama) === normalizeAgama(activeReligion) : !u.agama?.trim()
        )
      : subject.units;
    const nextIdx = scopedUnits.length + 1;
    const totalExistingTPs = scopedUnits.reduce((acc, u) => acc + u.tps.length, 0);
    const newUnit: ScopeUnit = {
      id: `u-${Date.now()}`,
      unitLabel: `Unit ${nextIdx}`,
      ruangLingkup: '',
      capaianKompetensi: '',
      kb: 75,
      ...(activeReligion ? { agama: activeReligion } : {}),
      tps: [
        {
          id: `tp-${Date.now()}`,
          kode: `TP ${totalExistingTPs + 1}`,
          deskripsi: '',
        },
      ],
    };
    updateSubject({ ...subject, units: [...subject.units, newUnit] });
  };

  const handleUpdateUnit = (subject: Subject, unitId: string, patch: Partial<ScopeUnit>) => {
    updateSubject({
      ...subject,
      units: subject.units.map((u) => (u.id === unitId ? { ...u, ...patch } : u)),
    });
  };

  const handleDeleteUnit = (subject: Subject, unitId: string) => {
    const targetUnit = subject.units.find((u) => u.id === unitId);
    const targetNorm = normalizeAgama(targetUnit?.agama);
    const remaining = subject.units.filter((u) => u.id !== unitId);

    let counter = 0;
    const updatedUnits = remaining.map((u) => {
      if (isSubjectReligionBased(subject)) {
        if (normalizeAgama(u.agama) === targetNorm) {
          counter += 1;
          return { ...u, unitLabel: `Unit ${counter}` };
        }
        return u;
      }
      counter += 1;
      return { ...u, unitLabel: `Unit ${counter}` };
    });
    updateSubject({ ...subject, units: updatedUnits });
  };

  const handleAddTP = (subject: Subject, unitId: string) => {
    const unitObj = subject.units.find((u) => u.id === unitId);
    const unitNorm = normalizeAgama(unitObj?.agama);
    const scopedUnits = isSubjectReligionBased(subject)
      ? subject.units.filter((u) => normalizeAgama(u.agama) === unitNorm)
      : subject.units;
    const totalTPs = scopedUnits.reduce((acc, u) => acc + u.tps.length, 0);
    updateSubject({
      ...subject,
      units: subject.units.map((u) =>
        u.id === unitId
          ? {
              ...u,
              tps: [
                ...u.tps,
                {
                  id: `tp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  kode: `TP ${totalTPs + 1}`,
                  deskripsi: '',
                },
              ],
            }
          : u
      ),
    });
  };

  const handleUpdateTP = (
    subject: Subject,
    unitId: string,
    tpId: string,
    field: 'kode' | 'deskripsi',
    value: string
  ) => {
    updateSubject({
      ...subject,
      units: subject.units.map((u) =>
        u.id === unitId
          ? {
              ...u,
              tps: u.tps.map((tp) => (tp.id === tpId ? { ...tp, [field]: value } : tp)),
            }
          : u
      ),
    });
  };

  const handleDeleteTP = (subject: Subject, unitId: string, tpId: string) => {
    updateSubject({
      ...subject,
      units: subject.units.map((u) =>
        u.id === unitId ? { ...u, tps: u.tps.filter((tp) => tp.id !== tpId) } : u
      ),
    });
  };

  const handleSaveExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extraModal) return;
    if (extraModal.id) {
      updateExtracurricular(extraModal as ExtracurricularMaster);
    } else {
      addExtracurricular(extraModal);
    }
    setExtraModal(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-[#E9EAEA] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[#141616]">
            Mata Pelajaran, Ruang Lingkup & TP
          </h1>
          <p className="mt-0.5 text-sm text-[#3D4343]">
            Kelola daftar mata pelajaran wajib, unit ruang lingkup, tujuan pembelajaran (TP), serta kegiatan ekstrakurikuler secara terpisah.
          </p>
        </div>

        {/* Interactive Segmented Tabs */}
        <div className="flex items-center gap-1 rounded-lg bg-[#E9EAEA]/75 p-1 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setActiveTab('wajib')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'wajib'
                ? 'bg-white text-[#264790] shadow-sm'
                : 'text-[#3D4343] hover:text-[#141616]'
            }`}
          >
            Mata Pelajaran Wajib ({state.subjects.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ekstra')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'ekstra'
                ? 'bg-white text-[#264790] shadow-sm'
                : 'text-[#3D4343] hover:text-[#141616]'
            }`}
          >
            Ekstrakurikuler ({state.extracurriculars.length})
          </button>
        </div>
      </div>

      {activeTab === 'wajib' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Panel: Daftar Mata Pelajaran Wajib */}
          <div className="lg:col-span-4 rounded-xl border border-[#E9EAEA] bg-white p-5 self-start">
            <div className="flex items-center justify-between border-b border-[#E9EAEA] pb-3">
              <h2 className="font-display text-base font-bold text-[#141616]">
                Daftar Mapel Wajib
              </h2>
              <button
                type="button"
                onClick={() =>
                  setSubjectModal({
                    nama: '',
                    kode: '',
                    urutan: state.subjects.length + 1,
                    isReligionSubject: false,
                  })
                }
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#264790] px-3 text-xs font-medium text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah</span>
              </button>
            </div>

            {state.subjects.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#3D4343]">
                Belum ada mata pelajaran wajib.
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-[#E9EAEA]">
                {state.subjects.map((subj) => {
                  const isSelected = subj.id === selectedSubjectId;
                  const tpCount = subj.units.reduce((acc, u) => acc + u.tps.length, 0);
                  const subjReligion = isSubjectReligionBased(subj);
                  return (
                    <li key={subj.id} className="py-2">
                      <div
                        className={`flex items-center justify-between gap-2 rounded-lg p-2.5 transition-colors ${
                          isSelected ? 'bg-[#CFDEFF]' : 'hover:bg-[#E9EAEA]/45'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedSubjectId(subj.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div
                            className={`text-sm font-semibold truncate ${
                              isSelected ? 'text-[#264790]' : 'text-[#141616]'
                            }`}
                          >
                            {subj.urutan}. {subj.nama}
                          </div>
                          <div className="mt-0.5 text-xs text-[#3D4343] font-mono-num">
                            {subj.kode} · {subj.units.length} Unit · {tpCount} TP
                            {subjReligion ? ' · Per Agama' : ''}
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setSubjectModal({
                                id: subj.id,
                                nama: subj.nama,
                                kode: subj.kode,
                                urutan: subj.urutan,
                                isReligionSubject: isSubjectReligionBased(subj),
                              })
                            }
                            aria-label={`Edit ${subj.nama}`}
                            className="rounded p-1.5 text-[#3D4343]/70 hover:bg-white hover:text-[#141616]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSubject(subj.id)}
                            aria-label={`Hapus ${subj.nama}`}
                            className="rounded p-1.5 text-[#3D4343]/70 hover:bg-[#fce8e8] hover:text-[#e42d35]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Right Panel: Ruang Lingkup & TP per Unit */}
          <div className="lg:col-span-8 space-y-4">
            {selectedSubject ? (
              <div className="rounded-xl border border-[#E9EAEA] bg-white p-6">
                <div className="flex flex-col gap-3 border-b border-[#E9EAEA] pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#264790]">
                      Input Ruang Lingkup & Tujuan Pembelajaran (TP)
                    </div>
                    <h2 className="mt-0.5 font-display text-lg font-bold text-[#141616]">
                      {selectedSubject.nama}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddUnit(selectedSubject)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-3.5 text-xs font-medium text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      Tambah Unit{isReligionMode && selectedAgama !== '__umum__' ? ` (${selectedAgama})` : ''}
                    </span>
                  </button>
                </div>

                {/* Religion Mode & Tabs Bar */}
                <div
                  className={`mt-4 rounded-xl border px-4 transition-colors ${
                    isReligionMode
                      ? 'border-[#3B5FB1]/25 bg-[#CFDEFF]/35 py-3.5 space-y-3'
                      : 'border-[#E9EAEA] bg-[#E9EAEA]/25 py-2.5'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Users
                        className={`h-4 w-4 shrink-0 ${
                          isReligionMode ? 'text-[#264790]' : 'text-[#3D4343]/70'
                        }`}
                      />
                      {isReligionMode ? (
                        <span className="font-semibold text-[#264790]">
                          Ruang Lingkup &amp; TP Otomatis Mengikuti Agama Siswa di Data Siswa
                        </span>
                      ) : (
                        <span className="text-[#3D4343]">
                          <strong className="font-semibold text-[#141616]">Pengelompokan Agama:</strong>{' '}
                          Materi berlaku sama untuk semua siswa
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isReligionMode}
                      onClick={() => handleToggleReligionMode(selectedSubject)}
                      className={`inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        isReligionMode
                          ? 'border-[#264790]/40 bg-white text-[#264790] hover:bg-[#CFDEFF]/60'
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
                    <div className="flex flex-wrap gap-1.5 border-t border-[#3B5FB1]/15 pt-2.5">
                      {religionOptions.map((rel) => {
                        const norm = normalizeAgama(rel);
                        const stuCount = studentCountsByNorm.get(norm) ?? 0;
                        const unitCount = selectedSubject.units.filter(
                          (u) => normalizeAgama(u.agama) === norm
                        ).length;
                        const active = normalizeAgama(selectedAgama) === norm;
                        return (
                          <button
                            key={rel}
                            type="button"
                            onClick={() => setSelectedAgama(rel)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                              active
                                ? 'border-[#264790] bg-[#264790] text-white'
                                : stuCount > 0
                                  ? 'border-[#3B5FB1]/40 bg-white text-[#264790] hover:bg-[#CFDEFF]/60'
                                  : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/50'
                            }`}
                          >
                            <span>{rel}</span>
                            <span
                              className={`font-mono-num text-[11px] ${
                                active ? 'text-[#CFDEFF]' : 'text-[#3D4343]/75'
                              }`}
                            >
                              · {unitCount}U{stuCount > 0 ? ` (${stuCount} siswa)` : ''}
                            </span>
                          </button>
                        );
                      })}
                      {hasUntaggedUnits && (
                        <button
                          type="button"
                          onClick={() => setSelectedAgama('__umum__')}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            selectedAgama === '__umum__'
                              ? 'border-[#264790] bg-[#264790] text-white'
                              : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/50'
                          }`}
                        >
                          <span>Umum (Semua Agama)</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {visibleUnits.length === 0 ? (
                  <div className="py-10 text-center">
                    <Layers className="mx-auto h-8 w-8 text-[#3D4343]/40" />
                    <p className="mt-2 text-sm text-[#3D4343]">
                      {isReligionMode
                        ? `Belum ada Unit Ruang Lingkup untuk agama ${selectedAgama}.`
                        : 'Belum ada Unit Ruang Lingkup untuk mata pelajaran ini.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAddUnit(selectedSubject)}
                      className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-3.5 text-xs font-medium text-white hover:bg-[#3B5FB1]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>
                        Tambah Unit 1{isReligionMode && selectedAgama !== '__umum__' ? ` (${selectedAgama})` : ''}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 divide-y divide-[#E9EAEA]">
                    {visibleUnits.map((unit) => (
                      <div key={unit.id} className="py-5 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-3">
                            <input
                              type="text"
                              value={unit.unitLabel}
                              onChange={(e) =>
                                handleUpdateUnit(selectedSubject, unit.id, {
                                  unitLabel: e.target.value,
                                })
                              }
                              className="h-9 w-28 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 px-3 text-sm font-semibold text-[#141616] focus:border-[#264790] focus:bg-white focus:outline-none"
                            />
                            <div className="flex items-center gap-1.5">
                              <label className="text-xs font-medium text-[#3D4343]">KB / KKTP:</label>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={unit.kb}
                                onChange={(e) =>
                                  handleUpdateUnit(selectedSubject, unit.id, {
                                    kb: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                                  })
                                }
                                className="h-9 w-20 rounded-lg border border-[#E9EAEA] px-2.5 text-sm font-mono-num text-[#141616] focus:border-[#264790] focus:outline-none"
                              />
                            </div>
                            {isReligionMode && (
                              <div className="flex items-center gap-1.5">
                                <label className="text-xs font-medium text-[#3D4343]">Agama:</label>
                                <select
                                  value={unit.agama ?? ''}
                                  onChange={(e) =>
                                    handleUpdateUnit(selectedSubject, unit.id, {
                                      agama: e.target.value || undefined,
                                    })
                                  }
                                  className="h-9 rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-xs font-medium text-[#141616] focus:border-[#264790] focus:outline-none"
                                >
                                  <option value="">Umum (Semua)</option>
                                  {religionOptions.map((rel) => (
                                    <option key={rel} value={rel}>
                                      {rel}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteUnit(selectedSubject, unit.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E9EAEA] px-2.5 text-xs font-medium text-[#3D4343] hover:border-[#e42d35]/35 hover:bg-[#fce8e8] hover:text-[#D1000A]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus Unit</span>
                          </button>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-medium text-[#3D4343] mb-1">
                              Ruang Lingkup Materi
                            </label>
                            <input
                              type="text"
                              placeholder="Contoh: Menyayangi Anak Yatim"
                              value={unit.ruangLingkup}
                              onChange={(e) =>
                                handleUpdateUnit(selectedSubject, unit.id, {
                                  ruangLingkup: e.target.value,
                                })
                              }
                              className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[#3D4343] mb-1">
                              Capaian Kompetensi
                            </label>
                            <input
                              type="text"
                              placeholder="(Optional) Ringkasan capaian kompetensi unit"
                              value={unit.capaianKompetensi}
                              onChange={(e) =>
                                handleUpdateUnit(selectedSubject, unit.id, {
                                  capaianKompetensi: e.target.value,
                                })
                              }
                              className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                            />
                          </div>
                        </div>

                        {/* Tujuan Pembelajaran List inside Unit */}
                        <div className="mt-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-[#3D4343]">
                              Tujuan Pembelajaran (terhubung ke Asesmen Formatif & Deskripsi Rapor)
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddTP(selectedSubject, unit.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#264790] hover:text-[#3B5FB1]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Tambah TP</span>
                            </button>
                          </div>

                          <div className="space-y-2">
                            {unit.tps.map((tp) => (
                              <div key={tp.id} className="flex items-start gap-2">
                                <input
                                  type="text"
                                  value={tp.kode}
                                  onChange={(e) =>
                                    handleUpdateTP(
                                      selectedSubject,
                                      unit.id,
                                      tp.id,
                                      'kode',
                                      e.target.value
                                    )
                                  }
                                  className="h-9 w-20 shrink-0 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 px-2.5 text-xs font-mono-num font-semibold text-[#141616] focus:border-[#264790] focus:outline-none"
                                />
                                <input
                                  type="text"
                                  placeholder="Tuliskan deskripsi tujuan pembelajaran (huruf kecil di awal agar rapi di kalimat rapor)..."
                                  value={tp.deskripsi}
                                  onChange={(e) =>
                                    handleUpdateTP(
                                      selectedSubject,
                                      unit.id,
                                      tp.id,
                                      'deskripsi',
                                      e.target.value
                                    )
                                  }
                                  className="h-9 flex-1 rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTP(selectedSubject, unit.id, tp.id)}
                                  aria-label={`Hapus ${tp.kode}`}
                                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E9EAEA] text-[#3D4343]/70 hover:border-[#e42d35]/35 hover:bg-[#fce8e8] hover:text-[#e42d35]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-[#E9EAEA] bg-white p-10 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-[#3D4343]/40" />
                <p className="mt-2 text-sm text-[#3D4343]">
                  Pilih atau tambahkan mata pelajaran wajib di panel sebelah kiri.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Tab 2: Master Ekstrakurikuler */
        <div className="rounded-xl border border-[#E9EAEA] bg-white p-6">
          <div className="flex flex-col gap-3 border-b border-[#E9EAEA] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#141616]">
                Daftar Kegiatan Ekstrakurikuler
              </h2>
              <p className="mt-0.5 text-sm text-[#3D4343]">
                Kegiatan di bawah ini tampil pada bagian khusus Ekstrakurikuler di Rapor Siswa.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setExtraModal({
                  nama: '',
                  pembina: '',
                  keteranganDefault: '',
                })
              }
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#264790] px-4 text-sm font-medium text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Ekstrakurikuler</span>
            </button>
          </div>

          {state.extracurriculars.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#3D4343]">
              Belum ada kegiatan ekstrakurikuler yang terdaftar.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E9EAEA] bg-[#E9EAEA]/45 text-xs font-semibold text-[#3D4343]">
                    <th className="px-4 py-3 w-12">No</th>
                    <th className="px-4 py-3">Nama Ekstrakurikuler</th>
                    <th className="px-4 py-3">Pembina</th>
                    <th className="px-4 py-3">Template Keterangan</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9EAEA]">
                  {state.extracurriculars.map((ext, idx) => (
                    <tr key={ext.id} className="hover:bg-[#CFDEFF]/45">
                      <td className="px-4 py-3 font-mono-num text-[#3D4343]">{idx + 1}</td>
                      <td className="px-4 py-3 font-semibold text-[#141616]">{ext.nama}</td>
                      <td className="px-4 py-3 text-[#3D4343]">{ext.pembina || '-'}</td>
                      <td className="px-4 py-3 text-[#3D4343] max-w-md">
                        {ext.keteranganDefault || '-'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setExtraModal({ ...ext })}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E9EAEA] px-2.5 text-xs font-medium text-[#3D4343] hover:border-[#264790]/40 hover:bg-[#CFDEFF]/45 hover:text-[#264790]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteExtracurricular(ext.id)}
                            aria-label={`Hapus ${ext.nama}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E9EAEA] text-[#3D4343]/70 hover:border-[#e42d35]/35 hover:bg-[#fce8e8] hover:text-[#e42d35]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Subject Modal */}
      {subjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141616]/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E9EAEA] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E9EAEA] px-5 py-4">
              <h3 className="font-display text-base font-bold text-[#141616]">
                {subjectModal.id ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran Wajib'}
              </h3>
              <button
                type="button"
                onClick={() => setSubjectModal(null)}
                className="rounded-lg p-1 text-[#3D4343]/70 hover:bg-[#E9EAEA]/45"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSubject} className="space-y-4 p-5">
              <div>
                <label className="block text-xs font-medium text-[#3D4343] mb-1">
                  Nama Mata Pelajaran
                </label>
                <input
                  type="text"
                  required
                  value={subjectModal.nama}
                  onChange={(e) => {
                    const nextNama = e.target.value;
                    setSubjectModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            nama: nextNama,
                            isReligionSubject:
                              !prev.id && /agama/i.test(nextNama)
                                ? true
                                : prev.isReligionSubject,
                          }
                        : prev
                    );
                  }}
                  placeholder="Contoh: Matematika"
                  className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3D4343] mb-1">
                    Kode Singkat
                  </label>
                  <input
                    type="text"
                    required
                    value={subjectModal.kode}
                    onChange={(e) => setSubjectModal({ ...subjectModal, kode: e.target.value })}
                    placeholder="Contoh: MTK"
                    className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm font-mono-num text-[#141616] focus:border-[#264790] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3D4343] mb-1">
                    No. Urut di Rapor
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={subjectModal.urutan}
                    onChange={(e) =>
                      setSubjectModal({ ...subjectModal, urutan: Number(e.target.value) || 1 })
                    }
                    className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm font-mono-num text-[#141616] focus:border-[#264790] focus:outline-none"
                  />
                </div>
              </div>
              <label className="flex items-start gap-2.5 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/35 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={subjectModal.isReligionSubject}
                  onChange={(e) =>
                    setSubjectModal({ ...subjectModal, isReligionSubject: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
                />
                <span className="text-xs leading-relaxed text-[#3D4343]">
                  <strong className="block text-[#141616]">
                    Bedakan Ruang Lingkup & TP per Agama Siswa
                  </strong>
                  Mengambil agama masing-masing siswa dari Data Siswa sehingga materi Pendidikan Agama berbeda tiap agama.
                </span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubjectModal(null)}
                  className="h-9 rounded-lg border border-[#E9EAEA] px-4 text-sm font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#264790] px-4 text-sm font-medium text-white hover:bg-[#3B5FB1]"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Extracurricular Modal */}
      {extraModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141616]/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-[#E9EAEA] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E9EAEA] px-5 py-4">
              <h3 className="font-display text-base font-bold text-[#141616]">
                {extraModal.id ? 'Edit Ekstrakurikuler' : 'Tambah Ekstrakurikuler'}
              </h3>
              <button
                type="button"
                onClick={() => setExtraModal(null)}
                className="rounded-lg p-1 text-[#3D4343]/70 hover:bg-[#E9EAEA]/45"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveExtra} className="space-y-4 p-5">
              <div>
                <label className="block text-xs font-medium text-[#3D4343] mb-1">
                  Nama Ekstrakurikuler
                </label>
                <input
                  type="text"
                  required
                  value={extraModal.nama}
                  onChange={(e) => setExtraModal({ ...extraModal, nama: e.target.value })}
                  placeholder="Contoh: Pramuka"
                  className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3D4343] mb-1">
                  Nama Pembina
                </label>
                <input
                  type="text"
                  value={extraModal.pembina}
                  onChange={(e) => setExtraModal({ ...extraModal, pembina: e.target.value })}
                  placeholder="Contoh: Kak Wahyudi, S.Pd."
                  className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3D4343] mb-1">
                  Template Keterangan
                </label>
                <textarea
                  rows={3}
                  value={extraModal.keteranganDefault}
                  onChange={(e) =>
                    setExtraModal({ ...extraModal, keteranganDefault: e.target.value })
                  }
                  placeholder="Contoh: Sudah menunjukkan baik dalam kegiatan kepramukaan..."
                  className="w-full rounded-lg border border-[#E9EAEA] p-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExtraModal(null)}
                  className="h-9 rounded-lg border border-[#E9EAEA] px-4 text-sm font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#264790] px-4 text-sm font-medium text-white hover:bg-[#3B5FB1]"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

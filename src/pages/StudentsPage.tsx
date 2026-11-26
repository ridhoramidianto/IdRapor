import { Pencil, Plus, Search, Trash2, Upload, UserPlus, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useRaport } from '../context/RaportContext';
import { Gender, KeputusanStatus, Student } from '../types/rapor';

function createEmptyStudent(nextNo: number): Omit<Student, 'id'> {
  return {
    no: nextNo,
    nisn: '',
    noInduk: '',
    namaSiswa: '',
    tempatLahir: '',
    tanggalLahir: '',
    jenisKelamin: 'L',
    agama: 'Islam',
    pendidikanSebelumnya: '',
    alamatSiswa: '',
    orangTua: {
      namaAyah: '',
      namaIbu: '',
      pekerjaanAyah: '',
      pekerjaanIbu: '',
      alamatJalan: '',
      alamatDesa: '',
      alamatKecamatan: '',
      alamatKabupaten: '',
      alamatProvinsi: '',
      alamatNegara: 'Indonesia',
    },
    wali: {
      nama: '',
      pekerjaan: '',
      alamat: '',
    },
    absensi: {
      sakit: 0,
      izin: 0,
      tanpaKeterangan: 0,
    },
    catatanWaliKelas:
      'Tingkatkan terus semangat belajar dan pertahankan sikap baik di sekolah maupun di rumah.',
    keputusan: 'NAIK',
    kelasTujuan: '',
  };
}

export function StudentsPage() {
  const { state, addStudent, updateStudent, deleteStudent } = useRaport();
  const [search, setSearch] = useState('');
  const [editingStudent, setEditingStudent] = useState<Omit<Student, 'id'> & { id?: string } | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.students;
    return state.students.filter(
      (s) =>
        s.namaSiswa.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.noInduk.toLowerCase().includes(q)
    );
  }, [state.students, search]);

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    if (editingStudent.id) {
      updateStudent(editingStudent as Student);
    } else {
      addStudent(editingStudent);
    }
    setEditingStudent(null);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingStudent) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        const maxW = 300;
        const maxH = 400;
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const compressed = canvas.toDataURL('image/jpeg', 0.8);
          setEditingStudent((prev) =>
            prev ? { ...prev, fotoBase64: compressed.length <= 200000 ? compressed : '' } : prev
          );
        } else {
          setEditingStudent((prev) =>
            prev ? { ...prev, fotoBase64: dataUrl.length <= 200000 ? dataUrl : '' } : prev
          );
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-[#E9EAEA] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[#141616]">Data Siswa</h1>
          <p className="mt-0.5 text-sm text-[#3D4343]">
            Kelola biodata peserta didik, orang tua/wali, ketidakhadiran, dan catatan wali kelas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditingStudent(createEmptyStudent(state.students.length + 1))}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#264790] px-4 text-sm font-medium text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0 transition-colors"
        >
          <UserPlus className="h-4 w-4" />
          <span>Tambah Siswa</span>
        </button>
      </div>

      {/* Search & Count */}
      <div className="rounded-xl border border-[#E9EAEA] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E9EAEA] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#3D4343]/60" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NISN, atau No. Induk..."
              className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 pl-9 pr-3 text-sm text-[#141616] placeholder:text-[#3D4343]/60 focus:border-[#264790] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B5FB1]/25"
            />
          </div>
          <div className="text-sm text-[#3D4343] font-mono-num">
            Menampilkan {filteredStudents.length} dari {state.students.length} siswa
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-[#3D4343]">Belum ada data siswa yang cocok.</p>
            <button
              type="button"
              onClick={() => setEditingStudent(createEmptyStudent(state.students.length + 1))}
              className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-3.5 text-xs font-medium text-white hover:bg-[#3B5FB1]"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Siswa Pertama</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E9EAEA] bg-[#E9EAEA]/45 text-xs font-semibold text-[#3D4343]">
                  <th className="px-4 py-3 w-12">No</th>
                  <th className="px-4 py-3">Nama Siswa</th>
                  <th className="px-4 py-3">NIS / NISN</th>
                  <th className="px-4 py-3">L/P</th>
                  <th className="px-4 py-3">Agama</th>
                  <th className="px-4 py-3">Tempat, Tgl Lahir</th>
                  <th className="px-4 py-3">Orang Tua (Ayah / Ibu)</th>
                  <th className="px-4 py-3">S / I / A</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9EAEA]">
                {filteredStudents.map((stu) => (
                  <tr key={stu.id} className="hover:bg-[#CFDEFF]/45 transition-colors">
                    <td className="px-4 py-3 font-mono-num text-[#3D4343]">{stu.no}</td>
                    <td className="px-4 py-3 font-medium text-[#141616]">{stu.namaSiswa}</td>
                    <td className="px-4 py-3 font-mono-num text-xs text-[#3D4343]">
                      {stu.noInduk} / {stu.nisn}
                    </td>
                    <td className="px-4 py-3 text-[#3D4343]">{stu.jenisKelamin}</td>
                    <td className="px-4 py-3 text-[#3D4343]">{stu.agama || '-'}</td>
                    <td className="px-4 py-3 text-[#3D4343]">
                      {stu.tempatLahir}, {stu.tanggalLahir}
                    </td>
                    <td className="px-4 py-3 text-[#3D4343]">
                      <div>{stu.orangTua.namaAyah || '-'}</div>
                      <div className="text-xs text-[#3D4343]/70">{stu.orangTua.namaIbu || '-'}</div>
                    </td>
                    <td className="px-4 py-3 font-mono-num text-xs text-[#3D4343]">
                      {stu.absensi.sakit} / {stu.absensi.izin} / {stu.absensi.tanpaKeterangan}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingStudent(JSON.parse(JSON.stringify(stu)))}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E9EAEA] bg-white px-2.5 text-xs font-medium text-[#3D4343] hover:border-[#264790]/40 hover:bg-[#CFDEFF]/45 hover:text-[#264790]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteId === stu.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                deleteStudent(stu.id);
                                setConfirmDeleteId(null);
                              }}
                              className="h-8 rounded-md bg-[#e42d35] px-2.5 text-xs font-medium text-white hover:bg-[#D1000A]"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="h-8 rounded-md border border-[#E9EAEA] px-2 text-xs text-[#3D4343] hover:bg-[#E9EAEA]/45"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(stu.id)}
                            aria-label={`Hapus ${stu.namaSiswa}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E9EAEA] bg-white text-[#3D4343]/75 hover:border-[#e42d35]/35 hover:bg-[#fce8e8] hover:text-[#e42d35]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141616]/50 p-4">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[#E9EAEA] bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E9EAEA] bg-white px-6 py-4">
              <h2 className="font-display text-lg font-bold text-[#141616]">
                {editingStudent.id ? 'Edit Biodata Siswa' : 'Tambah Siswa Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="rounded-lg p-1.5 text-[#3D4343]/70 hover:bg-[#E9EAEA]/45 hover:text-[#141616]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-6 p-6">
              {/* Biodata Siswa */}
              <div>
                <h3 className="text-sm font-bold text-[#141616] border-b border-[#E9EAEA] pb-2">
                  Identitas Peserta Didik
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">No. Urut</label>
                    <input
                      type="number"
                      min={1}
                      value={editingStudent.no}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, no: Number(e.target.value) || 1 })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] font-mono-num focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">NISN</label>
                    <input
                      type="text"
                      required
                      value={editingStudent.nisn}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, nisn: e.target.value })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] font-mono-num focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      No. Induk / NIS
                    </label>
                    <input
                      type="text"
                      required
                      value={editingStudent.noInduk}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, noInduk: e.target.value })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] font-mono-num focus:border-[#264790] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Nama Siswa Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={editingStudent.namaSiswa}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, namaSiswa: e.target.value })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Jenis Kelamin (L/P)
                    </label>
                    <select
                      value={editingStudent.jenisKelamin}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          jenisKelamin: e.target.value as Gender,
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    >
                      <option value="L">L (Laki-laki)</option>
                      <option value="P">P (Perempuan)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Tempat Lahir
                    </label>
                    <input
                      type="text"
                      value={editingStudent.tempatLahir}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, tempatLahir: e.target.value })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Tanggal Lahir
                    </label>
                    <input
                      type="text"
                      placeholder="DD-MM-YYYY"
                      value={editingStudent.tanggalLahir}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, tanggalLahir: e.target.value })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] font-mono-num focus:border-[#264790] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">Agama</label>
                    <select
                      value={editingStudent.agama}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, agama: e.target.value })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    >
                      <option value="Islam">Islam</option>
                      <option value="Kristen">Kristen</option>
                      <option value="Protestan">Protestan</option>
                      <option value="Katolik">Katolik</option>
                      <option value="Hindu">Hindu</option>
                      <option value="Buddha">Buddha</option>
                      <option value="Konghucu">Konghucu</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Pendidikan Sebelumnya
                    </label>
                    <input
                      type="text"
                      value={editingStudent.pendidikanSebelumnya}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          pendidikanSebelumnya: e.target.value,
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Alamat Peserta Didik
                    </label>
                    <input
                      type="text"
                      value={editingStudent.alamatSiswa}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, alamatSiswa: e.target.value })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Pas Foto 3×4 (Opsional)
                    </label>
                    <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 px-3 text-xs font-medium text-[#141616] hover:bg-[#E9EAEA]/50">
                      <Upload className="h-4 w-4 text-[#264790]" />
                      <span>{editingStudent.fotoBase64 ? 'Ganti Foto' : 'Unggah Foto'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Biodata Orang Tua */}
              <div>
                <h3 className="text-sm font-bold text-[#141616] border-b border-[#E9EAEA] pb-2">
                  Biodata Orang Tua
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Nama Ayah
                    </label>
                    <input
                      type="text"
                      value={editingStudent.orangTua.namaAyah}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          orangTua: { ...editingStudent.orangTua, namaAyah: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Nama Ibu
                    </label>
                    <input
                      type="text"
                      value={editingStudent.orangTua.namaIbu}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          orangTua: { ...editingStudent.orangTua, namaIbu: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Pekerjaan Ayah
                    </label>
                    <input
                      type="text"
                      value={editingStudent.orangTua.pekerjaanAyah}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          orangTua: { ...editingStudent.orangTua, pekerjaanAyah: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Pekerjaan Ibu
                    </label>
                    <input
                      type="text"
                      value={editingStudent.orangTua.pekerjaanIbu}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          orangTua: { ...editingStudent.orangTua, pekerjaanIbu: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Alamat — Jalan
                    </label>
                    <input
                      type="text"
                      value={editingStudent.orangTua.alamatJalan}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          orangTua: { ...editingStudent.orangTua, alamatJalan: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Desa / Kelurahan
                    </label>
                    <input
                      type="text"
                      value={editingStudent.orangTua.alamatDesa}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          orangTua: { ...editingStudent.orangTua, alamatDesa: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Kecamatan
                    </label>
                    <input
                      type="text"
                      value={editingStudent.orangTua.alamatKecamatan}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          orangTua: {
                            ...editingStudent.orangTua,
                            alamatKecamatan: e.target.value,
                          },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Kabupaten / Kota
                    </label>
                    <input
                      type="text"
                      value={editingStudent.orangTua.alamatKabupaten}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          orangTua: {
                            ...editingStudent.orangTua,
                            alamatKabupaten: e.target.value,
                          },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Provinsi
                    </label>
                    <input
                      type="text"
                      value={editingStudent.orangTua.alamatProvinsi}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          orangTua: { ...editingStudent.orangTua, alamatProvinsi: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">Negara</label>
                    <input
                      type="text"
                      value={editingStudent.orangTua.alamatNegara}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          orangTua: { ...editingStudent.orangTua, alamatNegara: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Wali Peserta Didik */}
              <div>
                <h3 className="text-sm font-bold text-[#141616] border-b border-[#E9EAEA] pb-2">
                  Wali Peserta Didik (Opsional)
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Nama Wali
                    </label>
                    <input
                      type="text"
                      value={editingStudent.wali.nama}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          wali: { ...editingStudent.wali, nama: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Pekerjaan Wali
                    </label>
                    <input
                      type="text"
                      value={editingStudent.wali.pekerjaan}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          wali: { ...editingStudent.wali, pekerjaan: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Alamat Wali
                    </label>
                    <input
                      type="text"
                      value={editingStudent.wali.alamat}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          wali: { ...editingStudent.wali, alamat: e.target.value },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Absensi & Catatan & Keputusan */}
              <div>
                <h3 className="text-sm font-bold text-[#141616] border-b border-[#E9EAEA] pb-2">
                  Ketidakhadiran, Catatan Wali Kelas & Keputusan
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-5">
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Sakit (hari)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingStudent.absensi.sakit}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          absensi: {
                            ...editingStudent.absensi,
                            sakit: Math.max(0, Number(e.target.value) || 0),
                          },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] font-mono-num focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Izin (hari)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingStudent.absensi.izin}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          absensi: {
                            ...editingStudent.absensi,
                            izin: Math.max(0, Number(e.target.value) || 0),
                          },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] font-mono-num focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Tanpa Ket. (hari)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingStudent.absensi.tanpaKeterangan}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          absensi: {
                            ...editingStudent.absensi,
                            tanpaKeterangan: Math.max(0, Number(e.target.value) || 0),
                          },
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] font-mono-num focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Keputusan
                    </label>
                    <select
                      value={editingStudent.keputusan}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          keputusan: e.target.value as KeputusanStatus,
                        })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    >
                      <option value="NAIK">Naik Kelas</option>
                      <option value="TIDAK_NAIK">Tidak Naik Kelas</option>
                      <option value="LULUS">Lulus</option>
                      <option value="TIDAK_LULUS">Tidak Lulus</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4343] mb-1">
                      Kelas Tujuan
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: VI (enam)"
                      value={editingStudent.kelasTujuan ?? ''}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, kelasTujuan: e.target.value })
                      }
                      className="h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-medium text-[#3D4343] mb-1">
                    Catatan Wali Kelas
                  </label>
                  <textarea
                    rows={2}
                    value={editingStudent.catatanWaliKelas}
                    onChange={(e) =>
                      setEditingStudent({ ...editingStudent, catatanWaliKelas: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#E9EAEA] p-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#E9EAEA] pt-4">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="h-10 rounded-lg border border-[#E9EAEA] bg-white px-4 text-sm font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-lg bg-[#264790] px-5 text-sm font-medium text-white hover:bg-[#3B5FB1]"
                >
                  Simpan Data Siswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

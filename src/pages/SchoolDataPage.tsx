import { Check, Pencil, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRaport } from '../context/RaportContext';
import { Jenjang, SchoolData } from '../types/rapor';
import { getFaseOptions, getKelasOptions } from '../utils/calculations';

export function SchoolDataPage() {
  const { state, updateSchool, applyJenjangPresetSubjects } = useRaport();
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<SchoolData>(state.school);
  const [savedNotice, setSavedNotice] = useState(false);
  const [showPresetPrompt, setShowPresetPrompt] = useState<Jenjang | null>(null);

  useEffect(() => {
    if (!isEditing) {
      setForm(state.school);
    }
  }, [state.school, isEditing]);

  const handleField = <K extends keyof SchoolData>(key: K, value: SchoolData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleJenjangChange = (nextJenjang: Jenjang) => {
    const faseOpts = getFaseOptions(nextJenjang);
    const kelasOpts = getKelasOptions(nextJenjang);
    setForm((prev) => ({
      ...prev,
      jenjang: nextJenjang,
      fase: faseOpts[0],
      kelas: kelasOpts[0],
    }));
    if (nextJenjang !== state.school.jenjang) {
      setShowPresetPrompt(nextJenjang);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSchool(form);
    setIsEditing(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleCancel = () => {
    setForm(state.school);
    setIsEditing(false);
    setShowPresetPrompt(null);
  };

  const ALL_FASE_OPTIONS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const faseOptions = ALL_FASE_OPTIONS;
  const kelasOptions = getKelasOptions(form.jenjang);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-[#E9EAEA] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[#141616]">Data Sekolah</h1>
          <p className="mt-0.5 text-sm text-[#3D4343]">
            Data ini digunakan otomatis pada Sampul Rapor dan Laporan Hasil Belajar (hanya Edit & Simpan).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#264790]">
              <Check className="h-4 w-4 text-[#3B5FB1]" />
              <span>Tersimpan</span>
            </span>
          )}
          {!isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#264790] px-4 text-sm font-medium text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0 transition-colors"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit Data Sekolah</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white px-4 text-sm font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45 hover:text-[#141616] whitespace-nowrap shrink-0"
              >
                <X className="h-4 w-4" />
                <span>Batal</span>
              </button>
              <button
                type="submit"
                form="school-form"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#264790] px-4 text-sm font-medium text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0"
              >
                <Save className="h-4 w-4" />
                <span>Simpan Data</span>
              </button>
            </>
          )}
        </div>
      </div>

      {showPresetPrompt && isEditing && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#3B5FB1]/40 bg-[#CFDEFF] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-[#141616]">
            Jenjang diubah ke <strong className="text-[#264790]">{showPresetPrompt}</strong>. Muat daftar mata pelajaran & TP bawaan jenjang{' '}
            {showPresetPrompt}?
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                applyJenjangPresetSubjects(showPresetPrompt);
                setShowPresetPrompt(null);
              }}
              className="rounded-lg bg-[#264790] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3B5FB1]"
            >
              Terapkan Mapel {showPresetPrompt}
            </button>
            <button
              type="button"
              onClick={() => setShowPresetPrompt(null)}
              className="rounded-lg border border-[#264790]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#264790] hover:bg-[#CFDEFF]"
            >
              Pertahankan Mapel Sekarang
            </button>
          </div>
        </div>
      )}

      <form id="school-form" onSubmit={handleSave} className="space-y-6">
        {/* Section 1: IDENTITAS SEKOLAH */}
        <section className="rounded-xl border border-[#E9EAEA] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#141616] border-b border-[#E9EAEA] pb-3">
            Identitas Sekolah
          </h2>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1.5">
                Jenjang Pendidikan
              </label>
              <select
                disabled={!isEditing}
                value={form.jenjang}
                onChange={(e) => handleJenjangChange(e.target.value as Jenjang)}
                className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] disabled:bg-[#E9EAEA]/45 disabled:text-[#3D4343] focus:border-[#264790] focus:outline-none"
              >
                <option value="SD">Sekolah Dasar (SD)</option>
                <option value="SMP">Sekolah Menengah Pertama (SMP)</option>
                <option value="SMA">Sekolah Menengah Atas (SMA)</option>
              </select>
            </div>

            <FormField
              label="Instansi"
              value={form.instansi}
              disabled={!isEditing}
              onChange={(v) => handleField('instansi', v)}
            />
            <FormField
              label="Nama Sekolah"
              value={form.namaSekolah}
              disabled={!isEditing}
              onChange={(v) => handleField('namaSekolah', v)}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                label="NIS"
                value={form.nis}
                disabled={!isEditing}
                onChange={(v) => handleField('nis', v)}
                mono
              />
              <FormField
                label="NPSN"
                value={form.npsn}
                disabled={!isEditing}
                onChange={(v) => handleField('npsn', v)}
                mono
              />
            </div>
            <FormField
              label="Alamat Sekolah"
              value={form.alamatSekolah}
              disabled={!isEditing}
              onChange={(v) => handleField('alamatSekolah', v)}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                label="Telepon"
                value={form.telepon}
                disabled={!isEditing}
                onChange={(v) => handleField('telepon', v)}
                mono
              />
              <FormField
                label="Kode Pos"
                value={form.kodePos}
                disabled={!isEditing}
                onChange={(v) => handleField('kodePos', v)}
                mono
              />
            </div>
            <FormField
              label="Desa / Kelurahan"
              value={form.kelurahan}
              disabled={!isEditing}
              onChange={(v) => handleField('kelurahan', v)}
            />
            <FormField
              label="Kecamatan"
              value={form.kecamatan}
              disabled={!isEditing}
              onChange={(v) => handleField('kecamatan', v)}
            />
            <FormField
              label="Kabupaten / Kota"
              value={form.kabupatenKota}
              disabled={!isEditing}
              onChange={(v) => handleField('kabupatenKota', v)}
            />
            <FormField
              label="Provinsi"
              value={form.provinsi}
              disabled={!isEditing}
              onChange={(v) => handleField('provinsi', v)}
            />
            <FormField
              label="Website"
              value={form.website}
              disabled={!isEditing}
              onChange={(v) => handleField('website', v)}
            />
            <FormField
              label="E-mail"
              type="email"
              value={form.email}
              disabled={!isEditing}
              onChange={(v) => handleField('email', v)}
            />
          </div>
        </section>

        {/* Section 2: IDENTITAS KEPALA SEKOLAH */}
        <section className="rounded-xl border border-[#E9EAEA] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#141616] border-b border-[#E9EAEA] pb-3">
            Identitas Kepala Sekolah
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField
              label="Nama Kepala Sekolah"
              value={form.kepalaSekolah}
              disabled={!isEditing}
              onChange={(v) => handleField('kepalaSekolah', v)}
              required
            />
            <FormField
              label="NIP Kepala Sekolah"
              value={form.nipKepalaSekolah}
              disabled={!isEditing}
              onChange={(v) => handleField('nipKepalaSekolah', v)}
              mono
            />
          </div>
        </section>

        {/* Section 3: IDENTITAS WALI KELAS */}
        <section className="rounded-xl border border-[#E9EAEA] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#141616] border-b border-[#E9EAEA] pb-3">
            Identitas Wali Kelas & Periode Rapor
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            <FormField
              label="Nama Wali Kelas"
              value={form.waliKelas}
              disabled={!isEditing}
              onChange={(v) => handleField('waliKelas', v)}
              required
            />
            <FormField
              label="NIP Wali Kelas"
              value={form.nipWaliKelas}
              disabled={!isEditing}
              onChange={(v) => handleField('nipWaliKelas', v)}
              mono
            />
            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1.5">Kelas</label>
              {isEditing ? (
                <input
                  list="kelas-suggestions"
                  value={form.kelas}
                  onChange={(e) => handleField('kelas', e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              ) : (
                <input
                  disabled
                  value={form.kelas}
                  className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 px-3 text-sm text-[#3D4343]"
                />
              )}
              <datalist id="kelas-suggestions">
                {kelasOptions.map((k) => (
                  <option key={k} value={k} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1.5">Semester</label>
              <select
                disabled={!isEditing}
                value={form.semester}
                onChange={(e) => handleField('semester', e.target.value as '1' | '2')}
                className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] disabled:bg-[#E9EAEA]/45 disabled:text-[#3D4343] focus:border-[#264790] focus:outline-none"
              >
                <option value="1">1 (Ganjil)</option>
                <option value="2">2 (Genap)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1.5">Fase</label>
              <select
                disabled={!isEditing}
                value={form.fase}
                onChange={(e) => handleField('fase', e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] disabled:bg-[#E9EAEA]/45 disabled:text-[#3D4343] focus:border-[#264790] focus:outline-none"
              >
                {faseOptions.map((f) => (
                  <option key={f} value={f}>
                    Fase {f}
                  </option>
                ))}
              </select>
            </div>

            <FormField
              label="Tahun Pelajaran"
              value={form.tahunPelajaran}
              disabled={!isEditing}
              onChange={(v) => handleField('tahunPelajaran', v)}
              mono
            />

            <FormField
              label="Tanggal Raport"
              value={form.tanggalRaport}
              disabled={!isEditing}
              onChange={(v) => handleField('tanggalRaport', v)}
              placeholder="Contoh: 13 Desember 2025"
            />
          </div>
        </section>
      </form>
    </div>
  );
}

interface FormFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  type?: string;
  required?: boolean;
  mono?: boolean;
  placeholder?: string;
}

function FormField({
  label,
  value,
  onChange,
  disabled,
  type = 'text',
  required,
  mono,
  placeholder,
}: FormFieldProps) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#3D4343] mb-1.5">{label}</label>
      <input
        type={type}
        value={value}
        disabled={disabled}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`h-10 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm transition-colors focus:border-[#264790] focus:outline-none focus:ring-2 focus:ring-[#3B5FB1]/25 ${
          disabled ? 'bg-[#E9EAEA]/45 text-[#3D4343]' : 'bg-white text-[#141616]'
        } ${mono ? 'font-mono-num' : ''}`}
      />
    </div>
  );
}

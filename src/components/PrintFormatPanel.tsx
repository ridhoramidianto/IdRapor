import { ImagePlus, RotateCcw, Sliders, Trash2 } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { useRaport } from '../context/RaportContext';
import { INITIAL_STATE } from '../data/defaultData';
import { CoverLogoMode, PaperSize } from '../types/rapor';
import { SYSTEM_FONT_PRESETS } from '../utils/pdfExport';
import { TutWuriLogo } from './TutWuriLogo';

interface PrintFormatPanelProps {
  mode: 'cover' | 'report';
}

const HEADER_COLOR_PRESETS = [
  { label: 'Biru Resmi', value: '#e3effa' },
  { label: 'Abu Netral', value: '#f1f5f9' },
  { label: 'Hijau Lembut', value: '#dcfce7' },
  { label: 'Krem Hangat', value: '#fef3c7' },
  { label: 'Putih Polos', value: '#ffffff' },
];

export function compressLogoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak dikenali.'));
      img.onload = () => {
        const maxSide = 360;
        const scale = Math.min(1, maxSide / img.width, maxSide / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl.slice(0, 145000));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        // Try transparent PNG first so PNG logos keep clean background
        const pngData = canvas.toDataURL('image/png');
        if (pngData.length <= 145000) {
          resolve(pngData);
          return;
        }
        // Fallback to high-quality JPEG over white background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const jpegData = canvas.toDataURL('image/jpeg', 0.85);
        resolve(jpegData);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function PrintFormatPanel({ mode }: PrintFormatPanelProps) {
  const { state, updatePrintPreferences } = useRaport();
  const prefs = state.printPreferences;
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [logoNotice, setLogoNotice] = useState<string | null>(null);

  const logoMode: CoverLogoMode = prefs.coverLogoMode ?? 'official';

  const handleResetFormat = () => {
    updatePrintPreferences(INITIAL_STATE.printPreferences);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressLogoToDataUrl(file);
      updatePrintPreferences({
        showCoverLogo: true,
        coverLogoMode: 'custom',
        coverLogoCustomBase64: compressed,
      });
      setLogoNotice('Logo sampul kustom berhasil dipasang.');
      setTimeout(() => setLogoNotice(null), 3000);
    } catch {
      setLogoNotice('Gagal memuat file gambar logo.');
    }
  };

  return (
    <div className="no-print rounded-xl border border-[#E9EAEA] bg-white p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9EAEA] pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-[#264790]" />
          <h2 className="font-display text-sm font-bold text-[#141616]">
            Pengaturan Font & Format Cetak {mode === 'cover' ? 'Sampul Rapor' : 'Nilai Rapor'}
          </h2>
        </div>

        <button
          type="button"
          onClick={handleResetFormat}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white px-3 text-xs font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45 hover:text-[#141616]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Format Bawaan</span>
        </button>
      </div>

      {/* Font & Typography Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-[#3D4343] mb-1.5">
            Font Sistem / Dokumen
          </label>
          <select
            value={prefs.fontFamily}
            onChange={(e) =>
              updatePrintPreferences({ fontFamily: e.target.value, customFontName: '' })
            }
            className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
          >
            {SYSTEM_FONT_PRESETS.map((f) => (
              <option key={f.label} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#3D4343] mb-1.5">
            Atau Ketik Nama Font Sistem Lain
          </label>
          <input
            type="text"
            value={prefs.customFontName}
            onChange={(e) => updatePrintPreferences({ customFontName: e.target.value })}
            placeholder="Misal: Cambria, Century Gothic"
            className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] placeholder:text-[#3D4343]/55 focus:border-[#264790] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#3D4343] mb-1.5">
            Ukuran Font ({prefs.fontSizePt} pt)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={8}
              max={18}
              step={0.5}
              value={prefs.fontSizePt}
              onChange={(e) => updatePrintPreferences({ fontSizePt: Number(e.target.value) })}
              className="w-full accent-[#264790]"
            />
            <span className="font-mono-num w-12 text-right text-xs font-semibold text-[#141616]">
              {prefs.fontSizePt}pt
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#3D4343] mb-1.5">
            Spasi Baris ({prefs.lineHeight})
          </label>
          <select
            value={prefs.lineHeight}
            onChange={(e) => updatePrintPreferences({ lineHeight: Number(e.target.value) })}
            className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
          >
            <option value={1.2}>Rapat (1.2)</option>
            <option value={1.35}>Sedang (1.35)</option>
            <option value={1.4}>Standar (1.4)</option>
            <option value={1.55}>Lega (1.55)</option>
            <option value={1.7}>Lebar (1.7)</option>
          </select>
        </div>
      </div>

      {/* Paper Size, Margins & Color Row */}
      <div className="grid grid-cols-1 gap-4 border-t border-[#E9EAEA] pt-4 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-[#3D4343] mb-1.5">Ukuran Kertas</label>
          <select
            value={prefs.paperSize}
            onChange={(e) => updatePrintPreferences({ paperSize: e.target.value as PaperSize })}
            className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
          >
            <option value="A4">A4 (210 × 297 mm)</option>
            <option value="F4">F4 / Folio (215 × 330 mm)</option>
            <option value="Letter">Letter (216 × 279 mm)</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-[#3D4343] mb-1.5">
            Margin Halaman (mm) — Atas / Bawah / Kiri / Kanan
          </label>
          <div className="grid grid-cols-4 gap-2">
            <input
              type="number"
              min={5}
              max={40}
              value={prefs.margins.top}
              onChange={(e) =>
                updatePrintPreferences({
                  margins: { ...prefs.margins, top: Math.max(5, Number(e.target.value) || 5) },
                })
              }
              title="Margin Atas (mm)"
              className="h-9 w-full rounded-lg border border-[#E9EAEA] px-2 text-center font-mono-num text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
            />
            <input
              type="number"
              min={5}
              max={40}
              value={prefs.margins.bottom}
              onChange={(e) =>
                updatePrintPreferences({
                  margins: { ...prefs.margins, bottom: Math.max(5, Number(e.target.value) || 5) },
                })
              }
              title="Margin Bawah (mm)"
              className="h-9 w-full rounded-lg border border-[#E9EAEA] px-2 text-center font-mono-num text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
            />
            <input
              type="number"
              min={5}
              max={40}
              value={prefs.margins.left}
              onChange={(e) =>
                updatePrintPreferences({
                  margins: { ...prefs.margins, left: Math.max(5, Number(e.target.value) || 5) },
                })
              }
              title="Margin Kiri (mm)"
              className="h-9 w-full rounded-lg border border-[#E9EAEA] px-2 text-center font-mono-num text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
            />
            <input
              type="number"
              min={5}
              max={40}
              value={prefs.margins.right}
              onChange={(e) =>
                updatePrintPreferences({
                  margins: { ...prefs.margins, right: Math.max(5, Number(e.target.value) || 5) },
                })
              }
              title="Margin Kanan (mm)"
              className="h-9 w-full rounded-lg border border-[#E9EAEA] px-2 text-center font-mono-num text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
            />
          </div>
        </div>

        {mode === 'report' ? (
          <div>
            <label className="block text-xs font-medium text-[#3D4343] mb-1.5">
              Warna Header Tabel
            </label>
            <div className="flex items-center gap-2">
              <select
                value={
                  HEADER_COLOR_PRESETS.some((p) => p.value === prefs.tableHeaderBg)
                    ? prefs.tableHeaderBg
                    : 'custom'
                }
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    updatePrintPreferences({ tableHeaderBg: e.target.value });
                  }
                }}
                className="h-9 flex-1 rounded-lg border border-[#E9EAEA] bg-white px-2 text-xs text-[#141616] focus:border-[#264790] focus:outline-none"
              >
                {HEADER_COLOR_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
                {!HEADER_COLOR_PRESETS.some((p) => p.value === prefs.tableHeaderBg) && (
                  <option value="custom">Kustom</option>
                )}
              </select>
              <input
                type="color"
                value={prefs.tableHeaderBg}
                onChange={(e) => updatePrintPreferences({ tableHeaderBg: e.target.value })}
                aria-label="Pilih warna header tabel"
                className="h-9 w-10 cursor-pointer rounded border border-[#E9EAEA] bg-white p-0.5"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#3D4343]">
              Logo Sampul ({prefs.coverLogoSizePx ?? 128} px)
            </label>
            <div className="flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#141616] whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={prefs.showCoverLogo}
                  onChange={(e) => updatePrintPreferences({ showCoverLogo: e.target.checked })}
                  className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
                />
                <span>Tampil</span>
              </label>
              <input
                type="range"
                min={72}
                max={200}
                step={4}
                disabled={!prefs.showCoverLogo}
                value={prefs.coverLogoSizePx ?? 128}
                onChange={(e) =>
                  updatePrintPreferences({ coverLogoSizePx: Number(e.target.value) })
                }
                title="Atur ukuran logo sampul"
                className="w-full accent-[#264790] disabled:opacity-40"
              />
            </div>
          </div>
        )}
      </div>

      {/* Mode-specific extra format controls */}
      {mode === 'cover' ? (
        <div className="space-y-4 border-t border-[#E9EAEA] pt-4">
          {/* Logo Source & Upload Controls */}
          <div className="rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 p-3.5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#E9EAEA] bg-white p-1">
                  <TutWuriLogo
                    className="h-10 w-10"
                    mode={logoMode}
                    customSrc={prefs.coverLogoCustomBase64}
                  />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#141616]">
                    Gambar Logo Sampul Rapor
                  </div>
                  <div className="text-xs text-[#3D4343]">
                    Gunakan logo resmi Tut Wuri Handayani atau unggah file logo sekolah/kustom (PNG/JPG).
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updatePrintPreferences({ showCoverLogo: true, coverLogoMode: 'official' })
                  }
                  className={`inline-flex h-8 items-center rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    logoMode === 'official'
                      ? 'border-[#264790] bg-[#CFDEFF] text-[#264790]'
                      : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/45'
                  }`}
                >
                  Logo Tut Wuri Resmi
                </button>
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    logoMode === 'custom'
                      ? 'border-[#264790] bg-[#CFDEFF] text-[#264790]'
                      : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/45'
                  }`}
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{prefs.coverLogoCustomBase64 ? 'Ganti Logo Upload' : 'Upload Logo'}</span>
                </button>
                {prefs.coverLogoCustomBase64 && (
                  <button
                    type="button"
                    onClick={() =>
                      updatePrintPreferences({
                        coverLogoMode: 'official',
                        coverLogoCustomBase64: '',
                      })
                    }
                    title="Hapus logo upload dan kembali ke logo resmi"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-xs font-medium text-[#3D4343] hover:border-[#e42d35]/30 hover:bg-[#fce8e8] hover:text-[#D1000A] whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus Upload</span>
                  </button>
                )}
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>
            </div>
            {logoNotice && <div className="mt-2 text-xs font-medium text-[#264790]">{logoNotice}</div>}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1">
                Judul Sampul Baris 1
              </label>
              <input
                type="text"
                value={prefs.coverTitleLine1 ?? 'RAPOR'}
                onChange={(e) => updatePrintPreferences({ coverTitleLine1: e.target.value })}
                placeholder="RAPOR"
                className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1">
                Judul Sampul Baris 2
              </label>
              <input
                type="text"
                value={prefs.coverTitleLine2 ?? 'PESERTA DIDIK'}
                onChange={(e) => updatePrintPreferences({ coverTitleLine2: e.target.value })}
                placeholder="PESERTA DIDIK"
                className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1">
                Baris 3 (Jenjang Lengkap)
              </label>
              <input
                type="text"
                value={prefs.coverTitleLine3 ?? 'SEKOLAH DASAR'}
                onChange={(e) => updatePrintPreferences({ coverTitleLine3: e.target.value })}
                placeholder="SEKOLAH DASAR"
                className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1">
                Baris 4 (Singkatan Jenjang)
              </label>
              <input
                type="text"
                value={prefs.coverTitleLine4 ?? '(SD)'}
                onChange={(e) => updatePrintPreferences({ coverTitleLine4: e.target.value })}
                placeholder="(SD)"
                className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1">
                Judul Halaman 3 (Identitas)
              </label>
              <input
                type="text"
                value={prefs.coverPage3Title ?? 'IDENTITAS PESERTA DIDIK'}
                onChange={(e) => updatePrintPreferences({ coverPage3Title: e.target.value })}
                placeholder="IDENTITAS PESERTA DIDIK"
                className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1">
                Teks Kementerian Baris 1 (Sampul Depan)
              </label>
              <input
                type="text"
                value={prefs.coverMinistryLine1}
                onChange={(e) => updatePrintPreferences({ coverMinistryLine1: e.target.value })}
                className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1">
                Teks Kementerian Baris 2
              </label>
              <input
                type="text"
                value={prefs.coverMinistryLine2}
                onChange={(e) => updatePrintPreferences({ coverMinistryLine2: e.target.value })}
                className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-[#141616]">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.showCoverPage1}
                onChange={(e) => updatePrintPreferences({ showCoverPage1: e.target.checked })}
                className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
              />
              <span>Halaman 1: Sampul Depan</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.showCoverPage2}
                onChange={(e) => updatePrintPreferences({ showCoverPage2: e.target.checked })}
                className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
              />
              <span>Halaman 2: Identitas Sekolah</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.showCoverPage3}
                onChange={(e) => updatePrintPreferences({ showCoverPage3: e.target.checked })}
                className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
              />
              <span>Halaman 3: Identitas Peserta Didik</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.showFotoSiswa}
                onChange={(e) => updatePrintPreferences({ showFotoSiswa: e.target.checked })}
                className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
              />
              <span>Kotak Pas Foto 3×4</span>
            </label>
          </div>
        </div>
      ) : (
        <div className="space-y-4 border-t border-[#E9EAEA] pt-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1">
                Judul Rapor Baris 1
              </label>
              <input
                type="text"
                value={prefs.reportTitleLine1 ?? 'LAPORAN HASIL BELAJAR'}
                onChange={(e) => updatePrintPreferences({ reportTitleLine1: e.target.value })}
                placeholder="LAPORAN HASIL BELAJAR"
                className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3D4343] mb-1">
                Judul Rapor Baris 2
              </label>
              <input
                type="text"
                value={prefs.reportTitleLine2 ?? '(RAPOR)'}
                onChange={(e) => updatePrintPreferences({ reportTitleLine2: e.target.value })}
                placeholder="(RAPOR)"
                className="h-9 w-full rounded-lg border border-[#E9EAEA] px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-[#141616]">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.showKokurikuler}
                onChange={(e) => updatePrintPreferences({ showKokurikuler: e.target.checked })}
                className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
              />
              <span>Tampilkan Kokurikuler</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.showEkstrakurikuler}
                onChange={(e) => updatePrintPreferences({ showEkstrakurikuler: e.target.checked })}
                className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
              />
              <span>Tampilkan Ekstrakurikuler</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.showCatatanOrangTua}
                onChange={(e) => updatePrintPreferences({ showCatatanOrangTua: e.target.checked })}
                className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
              />
              <span>Aktifkan Catatan Orang Tua/Wali Murid</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.showKeputusan}
                onChange={(e) => updatePrintPreferences({ showKeputusan: e.target.checked })}
                className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
              />
              <span>Tampilkan Keputusan Naik / Tidak Naik Kelas</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

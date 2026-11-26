import { ChevronDown, HelpCircle, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ContactInfoBanner } from '../components/ContactInfoBanner';

type FaqCategory = 'Semua' | 'Akun & Simpan' | 'Siswa & Mapel' | 'Penilaian' | 'Cetak & PDF';

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'Semua'>;
  question: string;
  answer: string;
  keywords: string[];
}

const FAQ_CATEGORIES: FaqCategory[] = [
  'Semua',
  'Akun & Simpan',
  'Siswa & Mapel',
  'Penilaian',
  'Cetak & PDF',
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'autosave',
    category: 'Akun & Simpan',
    question: 'Apakah data nilai tersimpan otomatis tanpa tombol Save?',
    answer:
      'Ya. Setiap kali Anda selesai mengetik nilai atau data, aplikasi otomatis menyimpannya ke cloud dalam ~1,5 detik. Pastikan indikator di bilah atas tidak bertuliskan "Menyimpan..." sebelum menutup halaman.',
    keywords: ['simpan', 'autosave', 'save', 'otomatis', 'cloud', 'hilang'],
  },
  {
    id: 'login-denied',
    category: 'Akun & Simpan',
    question: 'Kenapa saat login muncul pesan akun belum terdaftar atau akses ditolak?',
    answer:
      'Hanya akun Google yang sudah didaftarkan Admin yang dapat masuk. Hubungi kontak di bawah untuk mendaftarkan email Google Anda atau memperpanjang masa aktif akun.',
    keywords: ['login', 'masuk', 'google', 'ditolak', 'daftar', 'akses', 'expired', 'masa aktif'],
  },
  {
    id: 'device-conflict',
    category: 'Akun & Simpan',
    question: 'Kenapa muncul pesan "Anda sedang login di device lain"?',
    answer:
      'Satu akun hanya bisa aktif di satu perangkat atau satu tab browser pada waktu bersamaan agar data tidak bertabrakan. Keluar dari perangkat sebelumnya terlebih dahulu lalu muat ulang halaman ini.',
    keywords: ['device', 'perangkat', 'tab', 'bentrok', 'sesi', 'keluar'],
  },
  {
    id: 'import-students',
    category: 'Siswa & Mapel',
    question: 'Bagaimana cara memasukkan banyak siswa sekaligus tanpa ketik satu per satu?',
    answer:
      'Buka menu Data Siswa lalu klik Impor CSV / Excel. Anda dapat mengunduh format contohnya terlebih dahulu agar urutan kolom langsung cocok saat diunggah.',
    keywords: ['siswa', 'impor', 'excel', 'csv', 'banyak', 'massal', 'upload'],
  },
  {
    id: 'religion-filter',
    category: 'Siswa & Mapel',
    question: 'Bagaimana cara membedakan materi & TP untuk siswa yang berbeda agama?',
    answer:
      'Pastikan kolom Agama tiap siswa sudah diisi di Data Siswa. Lalu pada menu Mata Pelajaran & TP, Asesmen Sumatif, atau Asesmen Formatif, aktifkan tombol "Bedakan Per Agama" agar materi dan daftar siswa otomatis terpisah sesuai agama.',
    keywords: ['agama', 'islam', 'kristen', 'katolik', 'hindu', 'budha', 'konghucu', 'tp', 'filter'],
  },
  {
    id: 'capaian-optional',
    category: 'Siswa & Mapel',
    question: 'Apakah kolom Capaian Kompetensi di Mata Pelajaran & TP wajib diisi?',
    answer:
      'Tidak wajib (opsional). Anda boleh membiarkannya kosong apabila deskripsi rapor cukup diambil dari penilaian formatif per TP.',
    keywords: ['capaian', 'kompetensi', 'opsional', 'kosong', 'wajib', 'tp'],
  },
  {
    id: 'fase-dropdown',
    category: 'Siswa & Mapel',
    question: 'Di mana cara mengubah Kelas, Fase (A–F), atau Tanggal Rapor?',
    answer:
      'Buka menu Data Sekolah, klik "Edit Data Sekolah", ubah bagian yang diperlukan termasuk pilihan Fase A sampai Fase F, lalu klik "Simpan Data".',
    keywords: ['fase', 'kelas', 'sekolah', 'tanggal', 'wali kelas', 'kepala sekolah'],
  },
  {
    id: 'auto-description',
    category: 'Penilaian',
    question: 'Bagaimana cara agar deskripsi capaian di rapor terisi otomatis?',
    answer:
      'Isi menu Asesmen Formatif dengan menandai tiap TP sebagai "Tercapai" atau "Perlu Bimbingan". Aplikasi otomatis menyusun kalimat deskripsi rapor setiap siswa berdasarkan pilihan tersebut.',
    keywords: ['deskripsi', 'formatif', 'kktp', 'otomatis', 'capaian', 'kalimat'],
  },
  {
    id: 'print-per-subject',
    category: 'Cetak & PDF',
    question: 'Bisakah mencetak daftar nilai hanya untuk 1 mata pelajaran saja?',
    answer:
      'Bisa. Buka menu Asesmen Sumatif, pilih mata pelajarannya, lalu klik "Tampilkan Info Cetak" di sebelah tombol Bedakan Per Agama untuk melihat pratinjau, mencetak, atau mengunduh PDF.',
    keywords: ['cetak', 'print', 'sumatif', 'mapel', 'daftar nilai', 'pdf'],
  },
  {
    id: 'pdf-fallback',
    category: 'Cetak & PDF',
    question: 'Bagaimana jika tombol "Cetak" tidak memunculkan jendela printer?',
    answer:
      'Klik tombol "Unduh PDF" yang tersedia di halaman cetak (Leger, Sampul, Nilai Rapor, Mutasi, atau Sumatif). File PDF siap cetak langsung tersimpan ke perangkat Anda.',
    keywords: ['pdf', 'unduh', 'download', 'print', 'printer', 'mutasi', 'leger', 'sampul'],
  },
];

export function FaqPage() {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>('Semua');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    autosave: true,
    'religion-filter': true,
  });

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (selectedCategory !== 'Semua' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [query, selectedCategory]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Header + Search */}
      <div className="rounded-xl border border-[#E9EAEA] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md bg-[#CFDEFF] px-2.5 py-0.5 text-xs font-semibold text-[#264790]">
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Pusat Bantuan Singkat</span>
            </div>
            <h1 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#141616]">
              Pertanyaan yang Sering Diajukan (FAQ)
            </h1>
            <p className="mt-1 text-sm text-[#3D4343]">
              Temukan jawaban cepat dan ringkas seputar cara menggunakan idRapor.
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-80 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3D4343]/60" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari pertanyaan (misal: cetak, agama, pdf)..."
              aria-label="Cari pertanyaan FAQ"
              className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white pl-9 pr-9 text-sm text-[#141616] placeholder:text-[#3D4343]/50 focus:border-[#264790] focus:outline-none focus:ring-2 focus:ring-[#3B5FB1]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#3D4343]/60 hover:bg-[#E9EAEA]/60 hover:text-[#141616]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E9EAEA] pt-4">
          <div className="flex flex-wrap gap-2">
            {FAQ_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#264790] bg-[#264790] text-white'
                      : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/45 hover:text-[#141616]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-[#3D4343]">
            Menampilkan <strong className="font-mono-num text-[#141616]">{filteredFaqs.length}</strong> dari{' '}
            <strong className="font-mono-num text-[#141616]">{FAQ_ITEMS.length}</strong> pertanyaan
          </span>
        </div>
      </div>

      {/* FAQ Accordion List */}
      {filteredFaqs.length === 0 ? (
        <div className="rounded-xl border border-[#E9EAEA] bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[#141616]">
            Pertanyaan yang cocok dengan &ldquo;{query}&rdquo; tidak ditemukan.
          </p>
          <p className="mt-1 text-xs text-[#3D4343]">
            Coba kata kunci lain atau hubungi kontak bantuan di bawah.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('Semua');
            }}
            className="mt-4 inline-flex h-9 items-center rounded-lg border border-[#E9EAEA] bg-white px-4 text-xs font-semibold text-[#264790] hover:bg-[#CFDEFF]"
          >
            Tampilkan Semua FAQ
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFaqs.map((item) => {
            const isOpen = query.trim().length > 0 || Boolean(openIds[item.id]);
            return (
              <div
                key={item.id}
                className={`rounded-xl border bg-white transition-colors ${
                  isOpen ? 'border-[#3B5FB1]/40' : 'border-[#E9EAEA]'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleItem(item.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span className="rounded-md bg-[#CFDEFF] px-2 py-0.5 text-[11px] font-semibold text-[#264790] shrink-0">
                      {item.category}
                    </span>
                    <span className="font-display text-sm sm:text-[15px] font-semibold text-[#141616]">
                      {item.question}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#3D4343] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#264790]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#E9EAEA] px-5 py-3.5 text-sm leading-relaxed text-[#3D4343]">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Contact Person Banner */}
      <ContactInfoBanner />
    </div>
  );
}

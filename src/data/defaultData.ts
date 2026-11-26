import { RaportState, Subject } from '../types/rapor';

export const DEFAULT_SUBJECTS_BY_JENJANG: Record<'SD' | 'SMP' | 'SMA', Subject[]> = {
  SD: [
    {
      id: 'subj-paibp',
      nama: 'Pendidikan Agama dan Budi Pekerti',
      kode: 'PABP',
      urutan: 1,
      isReligionSubject: true,
      units: [
        {
          id: 'u-paibp-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Menyayangi Anak Yatim',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Islam',
          tps: [
            {
              id: 'tp-paibp-1',
              kode: 'TP 1',
              deskripsi: 'mengenal Allah Swt dan membiasakan perilaku terpuji melalui Asmaul Husna',
            },
            {
              id: 'tp-paibp-2',
              kode: 'TP 2',
              deskripsi: 'memahami makna dan menerapkan sikap yang sesuai dengan makna indahnya saling menghargai',
            },
          ],
        },
        {
          id: 'u-paibp-2',
          unitLabel: 'Unit 2',
          ruangLingkup: 'Lebih Dekat dengan Nama-Nama Allah',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Islam',
          tps: [
            {
              id: 'tp-paibp-3',
              kode: 'TP 3',
              deskripsi: 'mengimplementasikan nilai Asmaul Husna Al-Qawiyyu dan Al-Qayyum dalam sikap mandiri',
            },
          ],
        },
        {
          id: 'u-paibp-3',
          unitLabel: 'Unit 3',
          ruangLingkup: 'Aku Anak Saleh',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Islam',
          tps: [
            {
              id: 'tp-paibp-4',
              kode: 'TP 4',
              deskripsi: 'menunjukkan sikap amanah dan saling menghargai dalam pergaulan di sekolah dan rumah',
            },
          ],
        },
        {
          id: 'u-pak-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Kasih Allah dalam Kehidupan Keluarga',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Kristen',
          tps: [
            {
              id: 'tp-pak-1',
              kode: 'TP 1',
              deskripsi: 'mensyukuri kehadiran keluarga sebagai anugerah Tuhan dan mempraktikkan sikap saling mengasihi',
            },
          ],
        },
        {
          id: 'u-pap-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Hidup Rukun dan Saling Mengasihi',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Protestan',
          tps: [
            {
              id: 'tp-pap-1',
              kode: 'TP 1',
              deskripsi: 'meneladani kasih Kristus melalui sikap rendah hati, jujur, dan peduli sesama',
            },
          ],
        },
        {
          id: 'u-pakat-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Aku Dipanggil untuk Mengasihi Sesama',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Katolik',
          tps: [
            {
              id: 'tp-pakat-1',
              kode: 'TP 1',
              deskripsi: 'memahami ajaran kasih serta mewujudkannya melalui tindakan menolong sesama di sekolah',
            },
          ],
        },
        {
          id: 'u-pah-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Tri Hita Karana dalam Kehidupan Sehari-hari',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Hindu',
          tps: [
            {
              id: 'tp-pah-1',
              kode: 'TP 1',
              deskripsi: 'menerapkan nilai keharmonisan Tri Hita Karana di lingkungan keluarga dan sekolah',
            },
          ],
        },
        {
          id: 'u-pab-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Mengembangkan Cinta Kasih (Metta) dan Kasih Sayang',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Buddha',
          tps: [
            {
              id: 'tp-pab-1',
              kode: 'TP 1',
              deskripsi: 'membiasakan sikap cinta kasih (metta), welas asih, dan saling menghormati terhadap semua makhluk',
            },
          ],
        },
        {
          id: 'u-pakh-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Kebajikan Mulia dan Bakti kepada Orang Tua',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Konghucu',
          tps: [
            {
              id: 'tp-pakh-1',
              kode: 'TP 1',
              deskripsi: 'menunjukkan sikap bakti (Xiao), jujur (Xin), dan susila (Li) dalam kehidupan sehari-hari',
            },
          ],
        },
      ],
    },
    {
      id: 'subj-pancasila',
      nama: 'Pendidikan Pancasila',
      kode: 'PPKn',
      urutan: 2,
      units: [
        {
          id: 'u-ppkn-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Pancasila dalam Kehidupanku',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            {
              id: 'tp-ppkn-1',
              kode: 'TP 1',
              deskripsi: 'memahami kronologi sejarah kelahiran Pancasila',
            },
          ],
        },
        {
          id: 'u-ppkn-2',
          unitLabel: 'Unit 2',
          ruangLingkup: 'Norma dalam Kehidupanku',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            {
              id: 'tp-ppkn-2',
              kode: 'TP 2',
              deskripsi: 'menyajikan hasil identifikasi bentuk-bentuk norma, hak, dan kewajiban dalam kedudukannya sebagai anggota keluarga, warga sekolah, dan warga negara',
            },
          ],
        },
      ],
    },
    {
      id: 'subj-bind',
      nama: 'Bahasa Indonesia',
      kode: 'BIN',
      urutan: 3,
      units: [
        {
          id: 'u-bind-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Aku yang Unik & Buku Jendela Dunia',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            {
              id: 'tp-bind-1',
              kode: 'TP 1',
              deskripsi: 'menjelaskan makna kosakata baru pada teks yang dibacakan berdasarkan pemahaman dan pemaknaannya terhadap tulisan dan gambar pendukung',
            },
          ],
        },
        {
          id: 'u-bind-2',
          unitLabel: 'Unit 2',
          ruangLingkup: 'Ekspresi Diri Melalui Hobi',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            {
              id: 'tp-bind-2',
              kode: 'TP 2',
              deskripsi: 'membuat teks sederhana dan bermakna sebuah topik dengan struktur deskripsi untuk beragam tujuan',
            },
          ],
        },
      ],
    },
    {
      id: 'subj-mtk',
      nama: 'Matematika',
      kode: 'MTK',
      urutan: 4,
      units: [
        {
          id: 'u-mtk-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Bilangan Cacah sampai 100.000',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            {
              id: 'tp-mtk-1',
              kode: 'TP 1',
              deskripsi: 'menentukan nilai tempat bilangan cacah sampai 100.000',
            },
          ],
        },
        {
          id: 'u-mtk-2',
          unitLabel: 'Unit 2',
          ruangLingkup: 'KPK dan FPB',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            {
              id: 'tp-mtk-2',
              kode: 'TP 2',
              deskripsi: 'mengevaluasi kebenaran pernyataan yang terkait dengan KPK dan FPB',
            },
          ],
        },
      ],
    },
    {
      id: 'subj-ipas',
      nama: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
      kode: 'IPAS',
      urutan: 5,
      units: [
        {
          id: 'u-ipas-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Harmoni dalam Ekosistem',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            {
              id: 'tp-ipas-1',
              kode: 'TP 1',
              deskripsi: 'menjelaskan hubungan antarkomponen ekosistem',
            },
            {
              id: 'tp-ipas-2',
              kode: 'TP 2',
              deskripsi: 'menyimpulkan bagaimana aktivitas manusia dapat mengganggu atau menjaga keseimbangan ekosistem',
            },
          ],
        },
      ],
    },
  ],
  SMP: [
    {
      id: 'subj-smp-paibp',
      nama: 'Pendidikan Agama dan Budi Pekerti',
      kode: 'PABP',
      urutan: 1,
      isReligionSubject: true,
      units: [
        {
          id: 'u-smp-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Al-Quran sebagai Pedoman Hidup',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Islam',
          tps: [
            { id: 'tp-smp-1', kode: 'TP 1', deskripsi: 'menganalisis makna ayat tentang semangat menuntut ilmu dan melestarikan alam' },
          ],
        },
        {
          id: 'u-smp-pak-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Allah Memelihara Hidupku',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Kristen',
          tps: [
            { id: 'tp-smp-pak-1', kode: 'TP 1', deskripsi: 'memahami karya pemeliharaan Allah dan mewujudkannya melalui tanggung jawab sosial' },
          ],
        },
        {
          id: 'u-smp-pap-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Iman dan Pengharapan Remaja',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Protestan',
          tps: [
            { id: 'tp-smp-pap-1', kode: 'TP 1', deskripsi: 'menunjukkan ketekunan iman dan solidaritas dalam pergaulan remaja' },
          ],
        },
        {
          id: 'u-smp-pakat-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Pribadi yang Unik dan Bertumbuh Bersama Sesama',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Katolik',
          tps: [
            { id: 'tp-smp-pakat-1', kode: 'TP 1', deskripsi: 'mengembangkan talenta pribadi sebagai wujud syukur atas citra Allah' },
          ],
        },
        {
          id: 'u-smp-pah-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Upaweda dan Ajaran Dharma',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Hindu',
          tps: [
            { id: 'tp-smp-pah-1', kode: 'TP 1', deskripsi: 'menerapkan nilai dharma dalam menjaga keharmonisan bermasyarakat' },
          ],
        },
        {
          id: 'u-smp-pab-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Jalan Mulia Berunsur Delapan',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Buddha',
          tps: [
            { id: 'tp-smp-pab-1', kode: 'TP 1', deskripsi: 'memahami dan membiasakan perilaku benar sesuai Jalan Mulia Berunsur Delapan' },
          ],
        },
        {
          id: 'u-smp-pakh-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Menjadi Junzi di Era Modern',
          capaianKompetensi: '',
          kb: 75,
          agama: 'Konghucu',
          tps: [
            { id: 'tp-smp-pakh-1', kode: 'TP 1', deskripsi: 'menunjukkan sifat luhur Junzi melalui integritas dan kepedulian sosial' },
          ],
        },
      ],
    },
    {
      id: 'subj-smp-ppkn',
      nama: 'Pendidikan Pancasila',
      kode: 'PPKn',
      urutan: 2,
      units: [
        {
          id: 'u-smp-2',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Sejarah Kelahiran Pancasila & UUD NRI 1945',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            { id: 'tp-smp-2', kode: 'TP 1', deskripsi: 'menganalisis peran tokoh perumus Pancasila dan penerapan norma dalam masyarakat' },
          ],
        },
      ],
    },
    {
      id: 'subj-smp-bind',
      nama: 'Bahasa Indonesia',
      kode: 'BIN',
      urutan: 3,
      units: [
        {
          id: 'u-smp-3',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Teks Deskripsi & Teks Prosedur',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            { id: 'tp-smp-3', kode: 'TP 1', deskripsi: 'mengidentifikasi struktur kebahasaan dan menulis teks deskripsi objek budaya lokal' },
          ],
        },
      ],
    },
    {
      id: 'subj-smp-mtk',
      nama: 'Matematika',
      kode: 'MTK',
      urutan: 4,
      units: [
        {
          id: 'u-smp-4',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Bilangan Bulat & Aljabar Dasar',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            { id: 'tp-smp-4', kode: 'TP 1', deskripsi: 'menyelesaikan operasi bentuk aljabar dan persamaan linear satu variabel' },
          ],
        },
      ],
    },
    {
      id: 'subj-smp-ipa',
      nama: 'Ilmu Pengetahuan Alam (IPA)',
      kode: 'IPA',
      urutan: 5,
      units: [
        {
          id: 'u-smp-5',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Hakikat Ilmu Sains dan Pengukuran',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            { id: 'tp-smp-5', kode: 'TP 1', deskripsi: 'menggunakan alat ukur baku dan menyajikan data hasil pengamatan ilmiah' },
          ],
        },
      ],
    },
  ],
  SMA: [
    {
      id: 'subj-sma-paibp',
      nama: 'Pendidikan Agama dan Budi Pekerti',
      kode: 'PABP',
      urutan: 1,
      isReligionSubject: true,
      units: [
        {
          id: 'u-sma-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Etos Kerja & Kompetisi dalam Kebaikan',
          capaianKompetensi: '',
          kb: 78,
          agama: 'Islam',
          tps: [
            { id: 'tp-sma-1', kode: 'TP 1', deskripsi: 'menganalisis nilai kompetisi dalam kebaikan dan menerapkannya pada proyek kolaborasi' },
          ],
        },
        {
          id: 'u-sma-pak-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Dewasa dalam Iman dan Tanggung Jawab Sosial',
          capaianKompetensi: '',
          kb: 78,
          agama: 'Kristen',
          tps: [
            { id: 'tp-sma-pak-1', kode: 'TP 1', deskripsi: 'menganalisis makna kedewasaan rohani dan menerapkannya dalam pelayanan masyarakat' },
          ],
        },
        {
          id: 'u-sma-pap-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Etika Kristen dan Panggilan Hidup',
          capaianKompetensi: '',
          kb: 78,
          agama: 'Protestan',
          tps: [
            { id: 'tp-sma-pap-1', kode: 'TP 1', deskripsi: 'menerapkan nilai keadilan dan etika Kristen dalam pengambilan keputusan sehari-hari' },
          ],
        },
        {
          id: 'u-sma-pakat-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Panggilan Hidup dan Keadilan Sosial',
          capaianKompetensi: '',
          kb: 78,
          agama: 'Katolik',
          tps: [
            { id: 'tp-sma-pakat-1', kode: 'TP 1', deskripsi: 'mengkaji ajaran sosial Gereja dan berkontribusi dalam aksi kemanusiaan di lingkungan' },
          ],
        },
        {
          id: 'u-sma-pah-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Yoga Asanas dan Pengendalian Diri',
          capaianKompetensi: '',
          kb: 78,
          agama: 'Hindu',
          tps: [
            { id: 'tp-sma-pah-1', kode: 'TP 1', deskripsi: 'mempraktikkan pengendalian diri dan nilai dharma dalam kehidupan bermasyarakat' },
          ],
        },
        {
          id: 'u-sma-pab-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Hukum Kesunyataan dan Etika Buddhis',
          capaianKompetensi: '',
          kb: 78,
          agama: 'Buddha',
          tps: [
            { id: 'tp-sma-pab-1', kode: 'TP 1', deskripsi: 'menganalisis hukum sebab-akibat moral (kamma) serta menerapkannya secara bijaksana' },
          ],
        },
        {
          id: 'u-sma-pakh-1',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Satya dan Tepa Selira dalam Kehidupan Berbangsa',
          capaianKompetensi: '',
          kb: 78,
          agama: 'Konghucu',
          tps: [
            { id: 'tp-sma-pakh-1', kode: 'TP 1', deskripsi: 'mengaktualisasikan sikap satya dan tepa selira dalam membangun kerukunan umat' },
          ],
        },
      ],
    },
    {
      id: 'subj-sma-bind',
      nama: 'Bahasa Indonesia',
      kode: 'BIN',
      urutan: 2,
      units: [
        {
          id: 'u-sma-2',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Teks Laporan Hasil Observasi & Eksposisi',
          capaianKompetensi: '',
          kb: 78,
          tps: [
            { id: 'tp-sma-2', kode: 'TP 1', deskripsi: 'mengonstruksi teks laporan hasil observasi secara objektif, logis, dan berbasis bukti' },
          ],
        },
      ],
    },
    {
      id: 'subj-sma-mtk',
      nama: 'Matematika',
      kode: 'MTK',
      urutan: 3,
      units: [
        {
          id: 'u-sma-3',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Eksponen, Logaritma & Barisan',
          capaianKompetensi: '',
          kb: 75,
          tps: [
            { id: 'tp-sma-3', kode: 'TP 1', deskripsi: 'menyelesaikan permasalahan kontekstual yang berkaitan dengan fungsi eksponen dan logaritma' },
          ],
        },
      ],
    },
    {
      id: 'subj-sma-ing',
      nama: 'Bahasa Inggris',
      kode: 'ING',
      urutan: 4,
      units: [
        {
          id: 'u-sma-4',
          unitLabel: 'Unit 1',
          ruangLingkup: 'Descriptive & Analytical Exposition',
          capaianKompetensi: '',
          kb: 78,
          tps: [
            { id: 'tp-sma-4', kode: 'TP 1', deskripsi: 'menyusun dan mempresentasikan argumen eksposisi analitis mengenai isu lingkungan' },
          ],
        },
      ],
    },
  ],
};

export const INITIAL_STATE: RaportState = {
  school: {
    jenjang: 'SD',
    instansi: 'Dinas Pendidikan',
    namaSekolah: 'Nama Tingkat dan Sekolah Anda (Contoh: SDN Mekar Sari)',
    nis: '000000',
    npsn: '000000',
    alamatSekolah: 'Jl. Wilis No. 368',
    telepon: '(0800) 87897',
    kodePos: '28912',
    kelurahan: 'Mekar Timur',
    kecamatan: 'Mekar',
    kabupatenKota: 'Mekar Sari',
    provinsi: 'Riau',
    website: 'https://websitesekolah/',
    email: 'sdn.mekarsari@yahoo.com',
    kepalaSekolah: 'Nama Kepsek, S.Pd., M.Pd.',
    nipKepalaSekolah: '1100110011',
    waliKelas: 'Rami, S.Pd.',
    nipWaliKelas: '1234567890',
    kelas: 'V (lima)',
    semester: '1',
    fase: 'C',
    tahunPelajaran: '2025/2026',
    tanggalRaport: '13 Desember 2026',
  },
  students: [
    {
      id: 'stu-1',
      no: 1,
      nisn: '3178875679',
      noInduk: '5525',
      namaSiswa: 'Abidzar Lazuardy Kurniawan',
      tempatLahir: 'Sumenep',
      tanggalLahir: '09-11-2017',
      jenisKelamin: 'L',
      agama: 'Islam',
      pendidikanSebelumnya: 'TK Dharma Wanita',
      alamatSiswa: 'Lenteng Timur',
      orangTua: {
        namaAyah: 'Ahmad Fawaid Kurniawan',
        namaIbu: 'Emylia Al Imamy',
        pekerjaanAyah: 'Karyawan Swasta',
        pekerjaanIbu: 'Tidak bekerja',
        alamatJalan: 'Jl. Raya Lenteng No. 14',
        alamatDesa: 'Lenteng Timur',
        alamatKecamatan: 'Lenteng',
        alamatKabupaten: 'Sumenep',
        alamatProvinsi: 'Jawa Timur',
        alamatNegara: 'Indonesia',
      },
      wali: {
        nama: '',
        pekerjaan: '',
        alamat: '',
      },
      absensi: {
        sakit: 2,
        izin: 1,
        tanpaKeterangan: 0,
      },
      catatanWaliKelas:
        'Ulangi terus pelajaran yang sudah ananda peroleh di sekolah ketika di rumah dan tingkatkan terus semangat belajar ananda.',
      keputusan: 'NAIK',
      kelasTujuan: 'VI (enam)',
    },
    {
      id: 'stu-2',
      no: 2,
      nisn: '3174458912',
      noInduk: '5526',
      namaSiswa: 'Adrian Pradana Efendi',
      tempatLahir: 'Sumenep',
      tanggalLahir: '14-03-2017',
      jenisKelamin: 'L',
      agama: 'Islam',
      pendidikanSebelumnya: 'TK Pertiwi',
      alamatSiswa: 'Lenteng Barat',
      orangTua: {
        namaAyah: 'Budi Efendi',
        namaIbu: 'Siti Aminah',
        pekerjaanAyah: 'Wiraswasta',
        pekerjaanIbu: 'Ibu Rumah Tangga',
        alamatJalan: 'Dusun Tengah RT 02',
        alamatDesa: 'Lenteng Barat',
        alamatKecamatan: 'Lenteng',
        alamatKabupaten: 'Sumenep',
        alamatProvinsi: 'Jawa Timur',
        alamatNegara: 'Indonesia',
      },
      wali: { nama: '', pekerjaan: '', alamat: '' },
      absensi: { sakit: 1, izin: 0, tanpaKeterangan: 0 },
      catatanWaliKelas:
        'Pertahankan ketekunan belajar dan terus aktif berpartisipasi dalam diskusi kelompok di kelas.',
      keputusan: 'NAIK',
      kelasTujuan: 'VI (enam)',
    },
    {
      id: 'stu-3',
      no: 3,
      nisn: '3179921045',
      noInduk: '5527',
      namaSiswa: 'Ahmad Arifan Nizal',
      tempatLahir: 'Pamekasan',
      tanggalLahir: '22-07-2017',
      jenisKelamin: 'L',
      agama: 'Islam',
      pendidikanSebelumnya: 'RA Al-Hidayah',
      alamatSiswa: 'Darus Salam',
      orangTua: {
        namaAyah: 'Hendra Nizal',
        namaIbu: 'Nurul Hasanah',
        pekerjaanAyah: 'Petani',
        pekerjaanIbu: 'Pedagang',
        alamatJalan: 'Jl. Melati No. 8',
        alamatDesa: 'Lenteng Timur',
        alamatKecamatan: 'Lenteng',
        alamatKabupaten: 'Sumenep',
        alamatProvinsi: 'Jawa Timur',
        alamatNegara: 'Indonesia',
      },
      wali: { nama: '', pekerjaan: '', alamat: '' },
      absensi: { sakit: 0, izin: 2, tanpaKeterangan: 0 },
      catatanWaliKelas:
        'Ananda menunjukkan perkembangan karakter yang positif. Terus berlatih membaca pemahaman di rumah.',
      keputusan: 'NAIK',
      kelasTujuan: 'VI (enam)',
    },
    {
      id: 'stu-4',
      no: 4,
      nisn: '3176612388',
      noInduk: '5528',
      namaSiswa: 'Ainayya Fathiyyaturahma',
      tempatLahir: 'Sumenep',
      tanggalLahir: '05-01-2017',
      jenisKelamin: 'P',
      agama: 'Islam',
      pendidikanSebelumnya: 'TK Muslimat NU',
      alamatSiswa: 'Lenteng Timur',
      orangTua: {
        namaAyah: 'Fathorrahman',
        namaIbu: 'Lailatul Qomariyah',
        pekerjaanAyah: 'Guru',
        pekerjaanIbu: 'Guru',
        alamatJalan: 'Jl. Wilis No. 112',
        alamatDesa: 'Lenteng Timur',
        alamatKecamatan: 'Lenteng',
        alamatKabupaten: 'Sumenep',
        alamatProvinsi: 'Jawa Timur',
        alamatNegara: 'Indonesia',
      },
      wali: { nama: '', pekerjaan: '', alamat: '' },
      absensi: { sakit: 0, izin: 0, tanpaKeterangan: 0 },
      catatanWaliKelas:
        'Prestasi akademik ananda sangat membanggakan. Terus kembangkan potensi kepemimpinan dan kreativitas.',
      keputusan: 'NAIK',
      kelasTujuan: 'VI (enam)',
    },
    {
      id: 'stu-5',
      no: 5,
      nisn: '3175548201',
      noInduk: '5529',
      namaSiswa: 'Aisyah Aqilah',
      tempatLahir: 'Sumenep',
      tanggalLahir: '18-09-2017',
      jenisKelamin: 'P',
      agama: 'Islam',
      pendidikanSebelumnya: 'TK Aisyiyah',
      alamatSiswa: 'Ellak Daya',
      orangTua: {
        namaAyah: 'Moh. Zainuri',
        namaIbu: 'Halimatus Sadiyah',
        pekerjaanAyah: 'Pedagang',
        pekerjaanIbu: 'Penjahit',
        alamatJalan: 'Jl. Kemuning No. 5',
        alamatDesa: 'Ellak Daya',
        alamatKecamatan: 'Lenteng',
        alamatKabupaten: 'Sumenep',
        alamatProvinsi: 'Jawa Timur',
        alamatNegara: 'Indonesia',
      },
      wali: { nama: '', pekerjaan: '', alamat: '' },
      absensi: { sakit: 1, izin: 1, tanpaKeterangan: 0 },
      catatanWaliKelas:
        'Semangat belajar ananda sudah baik, terus tingkatkan ketelitian saat mengerjakan latihan soal numerasi.',
      keputusan: 'NAIK',
      kelasTujuan: 'VI (enam)',
    },
  ],
  subjects: DEFAULT_SUBJECTS_BY_JENJANG.SD,
  extracurriculars: [
    {
      id: 'ext-pramuka',
      nama: 'Pramuka',
      pembina: 'Kak Wahyudi, S.Pd.',
      keteranganDefault:
        'Sudah menunjukkan baik dalam upacara, berbagai sandi, pionering, baris-berbaris, permainan, senam, olahraga, dan lagu-lagu.',
    },
    {
      id: 'ext-komputer',
      nama: 'Komputer',
      pembina: 'Rizky Pratama, S.Kom.',
      keteranganDefault:
        'Sudah menunjukkan baik dalam mengoperasikan pengolah kata untuk membuat dan mengedit dokumen sederhana, termasuk memberi judul, mengatur huruf, serta menyimpan dokumen dengan benar.',
    },
    {
      id: 'ext-drumband',
      nama: 'Drumband',
      pembina: 'Dewi Lestari, S.Pd.',
      keteranganDefault: 'Sudah menunjukkan sangat baik dalam memainkan pianika dalam 4 lagu.',
    },
  ],
  weights: {
    lingkupWeight: 50,
    utsWeight: 25,
    uasWeight: 25,
  },
  summative: {
    'subj-paibp': {
      'stu-1': {
        unitScores: {
          'u-paibp-1': { uh: 80, tugas: 79 },
          'u-paibp-2': { uh: 86, tugas: 82 },
          'u-paibp-3': { uh: 86, tugas: 79 },
        },
        uts: 80,
        uas: 80,
      },
      'stu-2': {
        unitScores: {
          'u-paibp-1': { uh: 84, tugas: 85 },
          'u-paibp-2': { uh: 82, tugas: 84 },
          'u-paibp-3': { uh: 88, tugas: 85 },
        },
        uts: 82,
        uas: 84,
      },
      'stu-3': {
        unitScores: {
          'u-paibp-1': { uh: 78, tugas: 80 },
          'u-paibp-2': { uh: 76, tugas: 80 },
          'u-paibp-3': { uh: 80, tugas: 82 },
        },
        uts: 78,
        uas: 80,
      },
      'stu-4': {
        unitScores: {
          'u-paibp-1': { uh: 92, tugas: 90 },
          'u-paibp-2': { uh: 90, tugas: 92 },
          'u-paibp-3': { uh: 94, tugas: 91 },
        },
        uts: 90,
        uas: 92,
      },
      'stu-5': {
        unitScores: {
          'u-paibp-1': { uh: 85, tugas: 86 },
          'u-paibp-2': { uh: 84, tugas: 85 },
          'u-paibp-3': { uh: 86, tugas: 88 },
        },
        uts: 84,
        uas: 85,
      },
    },
    'subj-pancasila': {
      'stu-1': {
        unitScores: {
          'u-ppkn-1': { uh: 82, tugas: 84 },
          'u-ppkn-2': { uh: 80, tugas: 83 },
        },
        uts: 81,
        uas: 83,
      },
      'stu-2': {
        unitScores: {
          'u-ppkn-1': { uh: 80, tugas: 82 },
          'u-ppkn-2': { uh: 84, tugas: 82 },
        },
        uts: 80,
        uas: 82,
      },
      'stu-3': {
        unitScores: {
          'u-ppkn-1': { uh: 76, tugas: 78 },
          'u-ppkn-2': { uh: 78, tugas: 80 },
        },
        uts: 77,
        uas: 79,
      },
      'stu-4': {
        unitScores: {
          'u-ppkn-1': { uh: 90, tugas: 92 },
          'u-ppkn-2': { uh: 91, tugas: 90 },
        },
        uts: 89,
        uas: 92,
      },
      'stu-5': {
        unitScores: {
          'u-ppkn-1': { uh: 84, tugas: 85 },
          'u-ppkn-2': { uh: 86, tugas: 84 },
        },
        uts: 85,
        uas: 86,
      },
    },
    'subj-bind': {
      'stu-1': {
        unitScores: {
          'u-bind-1': { uh: 75, tugas: 78 },
          'u-bind-2': { uh: 74, tugas: 77 },
        },
        uts: 76,
        uas: 76,
      },
      'stu-2': {
        unitScores: {
          'u-bind-1': { uh: 82, tugas: 84 },
          'u-bind-2': { uh: 80, tugas: 82 },
        },
        uts: 82,
        uas: 84,
      },
      'stu-3': {
        unitScores: {
          'u-bind-1': { uh: 74, tugas: 76 },
          'u-bind-2': { uh: 75, tugas: 78 },
        },
        uts: 74,
        uas: 76,
      },
      'stu-4': {
        unitScores: {
          'u-bind-1': { uh: 91, tugas: 90 },
          'u-bind-2': { uh: 92, tugas: 93 },
        },
        uts: 90,
        uas: 92,
      },
      'stu-5': {
        unitScores: {
          'u-bind-1': { uh: 86, tugas: 85 },
          'u-bind-2': { uh: 88, tugas: 86 },
        },
        uts: 84,
        uas: 86,
      },
    },
    'subj-mtk': {
      'stu-1': {
        unitScores: {
          'u-mtk-1': { uh: 85, tugas: 86 },
          'u-mtk-2': { uh: 84, tugas: 85 },
        },
        uts: 84,
        uas: 86,
      },
      'stu-2': {
        unitScores: {
          'u-mtk-1': { uh: 80, tugas: 82 },
          'u-mtk-2': { uh: 78, tugas: 80 },
        },
        uts: 79,
        uas: 81,
      },
      'stu-3': {
        unitScores: {
          'u-mtk-1': { uh: 75, tugas: 78 },
          'u-mtk-2': { uh: 74, tugas: 76 },
        },
        uts: 75,
        uas: 78,
      },
      'stu-4': {
        unitScores: {
          'u-mtk-1': { uh: 94, tugas: 92 },
          'u-mtk-2': { uh: 95, tugas: 94 },
        },
        uts: 92,
        uas: 95,
      },
      'stu-5': {
        unitScores: {
          'u-mtk-1': { uh: 82, tugas: 84 },
          'u-mtk-2': { uh: 80, tugas: 82 },
        },
        uts: 81,
        uas: 83,
      },
    },
    'subj-ipas': {
      'stu-1': {
        unitScores: {
          'u-ipas-1': { uh: 86, tugas: 85 },
        },
        uts: 84,
        uas: 85,
      },
      'stu-2': {
        unitScores: {
          'u-ipas-1': { uh: 84, tugas: 86 },
        },
        uts: 82,
        uas: 84,
      },
      'stu-3': {
        unitScores: {
          'u-ipas-1': { uh: 79, tugas: 80 },
        },
        uts: 78,
        uas: 80,
      },
      'stu-4': {
        unitScores: {
          'u-ipas-1': { uh: 92, tugas: 94 },
        },
        uts: 90,
        uas: 93,
      },
      'stu-5': {
        unitScores: {
          'u-ipas-1': { uh: 85, tugas: 87 },
        },
        uts: 84,
        uas: 86,
      },
    },
  },
  formative: {
    'subj-paibp': {
      'stu-1': {
        'tp-paibp-1': { kktp: 1, tampil: 1 },
        'tp-paibp-2': { kktp: 1, tampil: 1 },
        'tp-paibp-3': { kktp: 1, tampil: 0 },
        'tp-paibp-4': { kktp: 0, tampil: 0 },
      },
      'stu-2': {
        'tp-paibp-1': { kktp: 1, tampil: 1 },
        'tp-paibp-2': { kktp: 1, tampil: 1 },
        'tp-paibp-3': { kktp: 1, tampil: 1 },
        'tp-paibp-4': { kktp: 1, tampil: 0 },
      },
      'stu-3': {
        'tp-paibp-1': { kktp: 1, tampil: 1 },
        'tp-paibp-2': { kktp: 0, tampil: 1 },
        'tp-paibp-3': { kktp: 1, tampil: 0 },
        'tp-paibp-4': { kktp: 1, tampil: 1 },
      },
      'stu-4': {
        'tp-paibp-1': { kktp: 1, tampil: 1 },
        'tp-paibp-2': { kktp: 1, tampil: 1 },
        'tp-paibp-3': { kktp: 1, tampil: 1 },
        'tp-paibp-4': { kktp: 1, tampil: 1 },
      },
      'stu-5': {
        'tp-paibp-1': { kktp: 1, tampil: 1 },
        'tp-paibp-2': { kktp: 1, tampil: 1 },
        'tp-paibp-3': { kktp: 1, tampil: 0 },
        'tp-paibp-4': { kktp: 1, tampil: 1 },
      },
    },
    'subj-pancasila': {
      'stu-1': {
        'tp-ppkn-1': { kktp: 1, tampil: 1 },
        'tp-ppkn-2': { kktp: 1, tampil: 1 },
      },
    },
    'subj-bind': {
      'stu-1': {
        'tp-bind-1': { kktp: 1, tampil: 1 },
        'tp-bind-2': { kktp: 0, tampil: 1 },
      },
    },
    'subj-mtk': {
      'stu-1': {
        'tp-mtk-1': { kktp: 1, tampil: 1 },
        'tp-mtk-2': { kktp: 1, tampil: 1 },
      },
    },
    'subj-ipas': {
      'stu-1': {
        'tp-ipas-1': { kktp: 1, tampil: 1 },
        'tp-ipas-2': { kktp: 1, tampil: 1 },
      },
    },
  },
  studentExtras: {
    'stu-1': [
      {
        extraId: 'ext-pramuka',
        predikat: 'B',
        keterangan:
          'Sudah menunjukkan baik dalam upacara, berbagai sandi, pionering, baris-berbaris, permainan, senam, olahraga, dan lagu-lagu.',
      },
      {
        extraId: 'ext-komputer',
        predikat: 'B',
        keterangan:
          'Sudah menunjukkan baik dalam mengoperasikan Microsoft Word untuk membuat dan mengedit dokumen sederhana, termasuk memberi judul, mengatur huruf, serta menyimpan dokumen dengan benar.',
      },
      {
        extraId: 'ext-drumband',
        predikat: 'A',
        keterangan: 'Sudah menunjukkan sangat baik dalam memainkan pianika dalam 4 lagu.',
      },
    ],
    'stu-2': [
      {
        extraId: 'ext-pramuka',
        predikat: 'A',
        keterangan:
          'Aktif memimpin regu dan terampil dalam tali-temali serta kegiatan kepramukaan.',
      },
    ],
  },
  kokurikulerConfig: {
    jenisKokurikuler: 'Pembelajaran kolaborasi lintas disiplin ilmu',
    tema: 'Peduli Lingkungan',
    dimensions: [
      {
        id: 'dim-1',
        dimensi: 'Kolaborasi',
        templateBerkembang:
          'kepedulian pada teman sebaya saat bekerja kelompok dengan arahan guru.',
        templateCakap:
          'kepedulian secara konsisten pada teman sebaya dan anggota keluarga dengan bimbingan guru dan orang tua di lingkungan satuan pendidikan dan keluarga.',
        templateMahir:
          'inisiatif kolaborasi lintas kelompok serta mengoordinasikan tugas bersama secara mandiri.',
      },
      {
        id: 'dim-2',
        dimensi: 'Penalaran Kritis',
        templateBerkembang: 'menyampaikan argumen sederhana namun belum tepat.',
        templateCakap:
          'mengajukan pertanyaan relevan serta mengidentifikasi sebab-akibat masalah lingkungan di sekitar.',
        templateMahir:
          'menganalisis data pengamatan lingkungan dan merumuskan solusi berbasis bukti secara runtut.',
      },
    ],
  },
  studentKokurikuler: {
    'stu-1': {
      'dim-1': {
        predikat: 'Cakap',
        catatan:
          'Ananda Abidzar Lazuardy Kurniawan sudah menunjukkan cakap dalam kepedulian secara konsisten pada teman sebaya dan anggota keluarga dengan bimbingan guru dan orang tua di lingkungan satuan pendidikan dan keluarga.',
      },
      'dim-2': {
        predikat: 'Berkembang',
        catatan:
          'Ananda Abidzar Lazuardy Kurniawan sudah menunjukkan berkembang dalam menyampaikan argumen sederhana namun belum tepat.',
      },
    },
  },
  printPreferences: {
    showCatatanOrangTua: true,
    showKeputusan: true,
    showFotoSiswa: true,
    showKokurikuler: true,
    showEkstrakurikuler: true,
    showCoverPage1: true,
    showCoverPage2: true,
    showCoverPage3: true,
    showCoverLogo: true,
    coverLogoMode: 'official',
    coverLogoCustomBase64: '',
    coverLogoSizePx: 128,
    coverTitleLine1: 'RAPOR',
    coverTitleLine2: 'PESERTA DIDIK',
    coverTitleLine3: 'SEKOLAH DASAR',
    coverTitleLine4: '(SD)',
    coverPage3Title: 'IDENTITAS PESERTA DIDIK',
    reportTitleLine1: 'LAPORAN HASIL BELAJAR',
    reportTitleLine2: '(RAPOR)',
    coverMinistryLine1: 'KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH',
    coverMinistryLine2: 'REPUBLIK INDONESIA',
    fontFamily: "'Book Antiqua', Palatino, 'Palatino Linotype', Georgia, serif",
    customFontName: '',
    fontSizePt: 11,
    lineHeight: 1.4,
    paperSize: 'A4',
    margins: {
      top: 14,
      bottom: 14,
      left: 16,
      right: 16,
    },
    tableHeaderBg: '#e3effa',
  },
};

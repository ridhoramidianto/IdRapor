export type Jenjang = 'SD' | 'SMP' | 'SMA';
export type Gender = 'L' | 'P';
export type ExtraPredikat = 'A' | 'B' | 'C' | 'D';

export type UserRole = 'admin' | 'guru';
export type UserAccessStatus = 'active' | 'suspended';

export interface ManagedUser {
  accessId: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserAccessStatus;
  hasExpiry: boolean;
  expiresAt: string | null;
  schoolLabel: string;
  notes: string;
  createdByUid: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export type AccessRequestStatus = 'pending' | 'approved' | 'rejected';

export interface AccessRequest {
  accessId: string;
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  status: AccessRequestStatus;
  attemptCount: number;
  lastAttemptAt: string | null;
  reviewedByUid?: string;
  reviewedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ActiveSessionInfo {
  accessId: string;
  uid: string;
  email: string;
  active: boolean;
  expiresAt: string | null;
  lastLoginAt: string | null;
  lastLogoutAt: string | null;
  updatedAt: string | null;
}

export type AccessGateState =
  | 'loading'
  | 'unauthenticated'
  | 'granted'
  | 'expired'
  | 'suspended'
  | 'unregistered'
  | 'unverified'
  | 'session-conflict';

export type KokurikulerPredikat =
  | 'Mulai Berkembang'
  | 'Berkembang'
  | 'Cakap'
  | 'Mahir';

export type KeputusanStatus = 'NAIK' | 'TIDAK_NAIK' | 'LULUS' | 'TIDAK_LULUS';

export interface SchoolData {
  jenjang: Jenjang;
  instansi: string;
  namaSekolah: string;
  nis: string;
  npsn: string;
  alamatSekolah: string;
  telepon: string;
  kodePos: string;
  kelurahan: string;
  kecamatan: string;
  kabupatenKota: string;
  provinsi: string;
  website: string;
  email: string;
  kepalaSekolah: string;
  nipKepalaSekolah: string;
  waliKelas: string;
  nipWaliKelas: string;
  kelas: string;
  semester: '1' | '2';
  fase: string;
  tahunPelajaran: string;
  tanggalRaport: string;
}

export interface ParentInfo {
  namaAyah: string;
  namaIbu: string;
  pekerjaanAyah: string;
  pekerjaanIbu: string;
  alamatJalan: string;
  alamatDesa: string;
  alamatKecamatan: string;
  alamatKabupaten: string;
  alamatProvinsi: string;
  alamatNegara: string;
}

export interface GuardianInfo {
  nama: string;
  pekerjaan: string;
  alamat: string;
}

export interface StudentAttendance {
  sakit: number;
  izin: number;
  tanpaKeterangan: number;
}

export interface MutasiEntry {
  id: string;
  tanggal: string;
  kelasDitinggalkan: string;
  alasan: string;
  tempatTanggal?: string;
}

export interface Student {
  id: string;
  no: number;
  nisn: string;
  noInduk: string;
  namaSiswa: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: Gender;
  agama: string;
  pendidikanSebelumnya: string;
  alamatSiswa: string;
  fotoBase64?: string;
  orangTua: ParentInfo;
  wali: GuardianInfo;
  absensi: StudentAttendance;
  catatanWaliKelas: string;
  keputusan: KeputusanStatus;
  kelasTujuan?: string;
  mutasi?: MutasiEntry[];
}

export interface LearningObjective {
  id: string;
  kode: string;
  deskripsi: string;
}

export interface ScopeUnit {
  id: string;
  unitLabel: string;
  ruangLingkup: string;
  capaianKompetensi: string;
  kb: number;
  agama?: string;
  tps: LearningObjective[];
}

export interface Subject {
  id: string;
  nama: string;
  kode: string;
  urutan: number;
  isReligionSubject?: boolean;
  units: ScopeUnit[];
}

export interface SummativeUnitScore {
  uh: number | null;
  tugas: number | null;
  nilaiUnitManual?: number | null;
}

export interface StudentSummativeRecord {
  unitScores: Record<string, SummativeUnitScore>;
  uts: number | null;
  uas: number | null;
}

export interface GradingWeights {
  lingkupWeight: number;
  utsWeight: number;
  uasWeight: number;
}

export interface FormativeCell {
  kktp: 0 | 1 | null;
  tampil: 0 | 1;
}

export interface ExtracurricularMaster {
  id: string;
  nama: string;
  pembina: string;
  keteranganDefault: string;
}

export interface StudentExtraRecord {
  extraId: string;
  predikat: ExtraPredikat;
  keterangan: string;
}

export interface KokurikulerDimension {
  id: string;
  dimensi: string;
  templateBerkembang: string;
  templateCakap: string;
  templateMahir: string;
}

export interface KokurikulerConfig {
  jenisKokurikuler: string;
  tema: string;
  dimensions: KokurikulerDimension[];
}

export interface StudentKokurikulerEntry {
  predikat: KokurikulerPredikat;
  catatan: string;
}

export type PaperSize = 'A4' | 'F4' | 'Letter';
export type CoverLogoMode = 'official' | 'custom' | 'svg';

export interface PrintMargins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface PrintPreferences {
  showCatatanOrangTua: boolean;
  showKeputusan: boolean;
  showFotoSiswa: boolean;
  showKokurikuler: boolean;
  showEkstrakurikuler: boolean;
  showCoverPage1: boolean;
  showCoverPage2: boolean;
  showCoverPage3: boolean;
  showCoverLogo: boolean;
  coverLogoMode?: CoverLogoMode;
  coverLogoCustomBase64?: string;
  coverLogoSizePx?: number;
  coverTitleLine1?: string;
  coverTitleLine2?: string;
  coverTitleLine3?: string;
  coverTitleLine4?: string;
  coverPage3Title?: string;
  reportTitleLine1?: string;
  reportTitleLine2?: string;
  coverMinistryLine1: string;
  coverMinistryLine2: string;
  fontFamily: string;
  customFontName: string;
  fontSizePt: number;
  lineHeight: number;
  paperSize: PaperSize;
  margins: PrintMargins;
  tableHeaderBg: string;
}

export interface UnitReportPeriod {
  id: string;
  nama: string;
  order: number;
  unitIdsBySubject: Record<string, string[]>;
  notesByStudent: Record<string, string>;
  createdAt?: string;
}

export interface UnitReportConfig {
  periods: UnitReportPeriod[];
  activePeriodId?: string;
  showKepalaSekolah?: boolean;
}

export interface RaportState {
  school: SchoolData;
  students: Student[];
  subjects: Subject[];
  extracurriculars: ExtracurricularMaster[];
  weights: GradingWeights;
  // summative[subjectId][studentId]
  summative: Record<string, Record<string, StudentSummativeRecord>>;
  // formative[subjectId][studentId][tpId]
  formative: Record<string, Record<string, Record<string, FormativeCell>>>;
  // studentExtras[studentId]
  studentExtras: Record<string, StudentExtraRecord[]>;
  kokurikulerConfig: KokurikulerConfig;
  // studentKokurikuler[studentId][dimensionId]
  studentKokurikuler: Record<string, Record<string, StudentKokurikulerEntry>>;
  printPreferences: PrintPreferences;
  unitReportConfig?: UnitReportConfig;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export type NavSection =
  | 'admin-users'
  | 'dashboard'
  | 'school'
  | 'students'
  | 'subjects'
  | 'summative'
  | 'formative'
  | 'kokurikuler'
  | 'extracurricular'
  | 'rekap'
  | 'unit-report'
  | 'cover-print'
  | 'report-print'
  | 'mutation-print'
  | 'faq'
  | 'tutorial'
  | 'settings';

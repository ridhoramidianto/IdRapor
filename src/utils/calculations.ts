import {
  ExtraPredikat,
  FormativeCell,
  GradingWeights,
  Jenjang,
  KokurikulerDimension,
  KokurikulerPredikat,
  LearningObjective,
  ScopeUnit,
  Student,
  StudentSummativeRecord,
  Subject,
  SummativeUnitScore,
  UnitReportConfig,
  UnitReportPeriod,
} from '../types/rapor';

export function getJenjangFullName(jenjang: Jenjang): string {
  switch (jenjang) {
    case 'SD':
      return 'SEKOLAH DASAR';
    case 'SMP':
      return 'SEKOLAH MENENGAH PERTAMA';
    case 'SMA':
      return 'SEKOLAH MENENGAH ATAS';
  }
}

export function getFaseOptions(jenjang: Jenjang): string[] {
  switch (jenjang) {
    case 'SD':
      return ['A', 'B', 'C'];
    case 'SMP':
      return ['D'];
    case 'SMA':
      return ['E', 'F'];
  }
}

export function getKelasOptions(jenjang: Jenjang): string[] {
  switch (jenjang) {
    case 'SD':
      return ['I (satu)', 'II (dua)', 'III (tiga)', 'IV (empat)', 'V (lima)', 'VI (enam)'];
    case 'SMP':
      return ['VII (tujuh)', 'VIII (delapan)', 'IX (sembilan)'];
    case 'SMA':
      return ['X (sepuluh)', 'XI (sebelas)', 'XII (dua belas)'];
  }
}

export const STANDARD_RELIGIONS = [
  'Islam',
  'Kristen',
  'Protestan',
  'Katolik',
  'Hindu',
  'Buddha',
  'Konghucu',
] as const;

export function normalizeAgama(raw?: string | null): string {
  const cleaned = (raw ?? '').trim().toLowerCase();
  if (!cleaned) return '';
  if (cleaned === 'budha' || cleaned === 'buddha') return 'buddha';
  if (cleaned === 'khonghucu' || cleaned === 'konghucu' || cleaned === 'kong hu cu') {
    return 'konghucu';
  }
  return cleaned;
}

export function formatAgamaDisplay(raw?: string | null): string {
  const norm = normalizeAgama(raw);
  if (!norm) return '';
  const match = STANDARD_RELIGIONS.find((r) => normalizeAgama(r) === norm);
  return match ?? (raw ?? '').trim();
}

export function isSubjectReligionBased(subject: Subject): boolean {
  if (typeof subject.isReligionSubject === 'boolean') {
    return subject.isReligionSubject;
  }
  if (subject.units.some((u) => Boolean(u.agama?.trim()))) {
    return true;
  }
  const haystack = `${subject.nama} ${subject.kode}`.toLowerCase();
  return /\b(agama|paibp|pabp|pak|pah|pab|pakh)\b/.test(haystack) || haystack.includes('pendidikan agama');
}

export function getEffectiveSubjectUnits(
  subject: Subject,
  studentAgama?: string | null
): ScopeUnit[] {
  if (!isSubjectReligionBased(subject) || !studentAgama?.trim()) {
    return subject.units;
  }
  const targetNorm = normalizeAgama(studentAgama);
  return subject.units.filter((u) => {
    const unitAgama = u.agama?.trim();
    if (!unitAgama) return true;
    return normalizeAgama(unitAgama) === targetNorm;
  });
}

export function flattenSubjectTPs(
  subject: Subject,
  studentAgama?: string | null
): Array<LearningObjective & { unitLabel: string; ruangLingkup: string; kb: number; agama?: string }> {
  const result: Array<
    LearningObjective & { unitLabel: string; ruangLingkup: string; kb: number; agama?: string }
  > = [];
  const effectiveUnits = getEffectiveSubjectUnits(subject, studentAgama);
  for (const unit of effectiveUnits) {
    for (const tp of unit.tps) {
      result.push({
        ...tp,
        unitLabel: unit.unitLabel,
        ruangLingkup: unit.ruangLingkup,
        kb: unit.kb,
        agama: unit.agama,
      });
    }
  }
  return result;
}

export function getUnitScoreSource(unitScore?: SummativeUnitScore | null): 'sumatif' | 'ringkas' | null {
  if (!unitScore) return null;
  const hasUh = typeof unitScore.uh === 'number' && !Number.isNaN(unitScore.uh);
  const hasTugas = typeof unitScore.tugas === 'number' && !Number.isNaN(unitScore.tugas);
  if (hasUh || hasTugas) return 'sumatif';
  if (typeof unitScore.nilaiUnitManual === 'number' && !Number.isNaN(unitScore.nilaiUnitManual)) {
    return 'ringkas';
  }
  return null;
}

export function computeUnitAverage(unit: ScopeUnit, record?: StudentSummativeRecord): number | null {
  if (!record) return null;
  const s = record.unitScores?.[unit.id];
  if (!s) return null;
  const vals: number[] = [];
  if (typeof s.uh === 'number' && !Number.isNaN(s.uh)) vals.push(s.uh);
  if (typeof s.tugas === 'number' && !Number.isNaN(s.tugas)) vals.push(s.tugas);
  if (vals.length > 0) {
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }
  if (typeof s.nilaiUnitManual === 'number' && !Number.isNaN(s.nilaiUnitManual)) {
    return s.nilaiUnitManual;
  }
  return null;
}

/**
 * Picks default Unit ke-N for every subject.
 * For religion-based subjects, picks the N-th unit within each religion group so every religion stays represented.
 */
export function buildDefaultUnitIdsForNthPeriod(
  subjects: Subject[],
  unitNumber1Based: number
): Record<string, string[]> {
  const idx = Math.max(0, unitNumber1Based - 1);
  const map: Record<string, string[]> = {};
  for (const subj of subjects) {
    if (isSubjectReligionBased(subj)) {
      const byAgama = new Map<string, ScopeUnit[]>();
      for (const u of subj.units) {
        const key = normalizeAgama(u.agama) || '_all';
        const arr = byAgama.get(key) ?? [];
        arr.push(u);
        byAgama.set(key, arr);
      }
      const selectedIds: string[] = [];
      for (const groupUnits of byAgama.values()) {
        if (groupUnits[idx]) {
          selectedIds.push(groupUnits[idx].id);
        }
      }
      map[subj.id] = selectedIds;
    } else {
      map[subj.id] = subj.units[idx] ? [subj.units[idx].id] : [];
    }
  }
  return map;
}

export function createUnitReportPeriod(
  subjects: Subject[],
  order: number,
  nama?: string
): UnitReportPeriod {
  return {
    id: `period-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nama: (nama ?? `Laporan Unit ${order}`).trim() || `Laporan Unit ${order}`,
    order,
    unitIdsBySubject: buildDefaultUnitIdsForNthPeriod(subjects, order),
    notesByStudent: {},
    createdAt: new Date().toISOString(),
  };
}

export function normalizeUnitReportConfig(
  raw: UnitReportConfig | undefined,
  subjects: Subject[]
): UnitReportConfig {
  const periods = Array.isArray(raw?.periods) ? raw.periods.filter(Boolean) : [];
  if (periods.length === 0) {
    const first = createUnitReportPeriod(subjects, 1, 'Laporan Unit 1');
    return {
      periods: [first],
      activePeriodId: first.id,
      showKepalaSekolah: Boolean(raw?.showKepalaSekolah),
    };
  }
  const activeValid = periods.some((p) => p.id === raw?.activePeriodId);
  return {
    periods,
    activePeriodId: activeValid ? raw?.activePeriodId : periods[0].id,
    showKepalaSekolah: Boolean(raw?.showKepalaSekolah),
  };
}

export function computeSubjectFinalScore(
  subject: Subject,
  record: StudentSummativeRecord | undefined,
  weights: GradingWeights,
  studentAgama?: string | null
): number | null {
  if (!record) return null;

  const effectiveUnits = getEffectiveSubjectUnits(subject, studentAgama);
  const unitAverages: number[] = [];
  for (const unit of effectiveUnits) {
    const avg = computeUnitAverage(unit, record);
    if (avg !== null) unitAverages.push(avg);
  }

  const lingkupAvg =
    unitAverages.length > 0
      ? unitAverages.reduce((a, b) => a + b, 0) / unitAverages.length
      : null;

  const hasUts = typeof record.uts === 'number' && !Number.isNaN(record.uts);
  const hasUas = typeof record.uas === 'number' && !Number.isNaN(record.uas);

  let weightedSum = 0;
  let totalWeight = 0;

  if (lingkupAvg !== null && weights.lingkupWeight > 0) {
    weightedSum += lingkupAvg * weights.lingkupWeight;
    totalWeight += weights.lingkupWeight;
  }
  if (hasUts && weights.utsWeight > 0) {
    weightedSum += (record.uts as number) * weights.utsWeight;
    totalWeight += weights.utsWeight;
  }
  if (hasUas && weights.uasWeight > 0) {
    weightedSum += (record.uas as number) * weights.uasWeight;
    totalWeight += weights.uasWeight;
  }

  if (totalWeight === 0) return null;
  return Math.round(weightedSum / totalWeight);
}

export function getSubjectAverageKB(subject: Subject, studentAgama?: string | null): number {
  const effectiveUnits = getEffectiveSubjectUnits(subject, studentAgama);
  if (effectiveUnits.length === 0) return 75;
  const sum = effectiveUnits.reduce((acc, u) => acc + (u.kb || 75), 0);
  return Math.round(sum / effectiveUnits.length);
}

export function getGradePredicateText(score: number | null): string {
  if (score === null) return 'baik';
  if (score >= 90) return 'sangat baik';
  if (score >= 80) return 'baik';
  if (score >= 70) return 'cukup';
  return 'perlu bimbingan';
}

export function generateFormativeDescriptions(
  studentName: string,
  subject: Subject,
  studentFormative: Record<string, FormativeCell> | undefined,
  finalScore: number | null,
  studentAgama?: string | null
): {
  tertinggi: string;
  terendah: string;
  combined: string;
  achievedCount: number;
  needsGuidanceCount: number;
} {
  const allTPs = flattenSubjectTPs(subject, studentAgama);
  const achievedTexts: string[] = [];
  const guidanceTexts: string[] = [];

  for (const tp of allTPs) {
    const cell = studentFormative?.[tp.id];
    const shouldShow = cell ? cell.tampil === 1 : true;
    if (!shouldShow) continue;

    if (cell?.kktp === 1) {
      achievedTexts.push(tp.deskripsi.trim().replace(/[.;]+$/, ''));
    } else if (cell?.kktp === 0) {
      guidanceTexts.push(tp.deskripsi.trim().replace(/[.;]+$/, ''));
    }
  }

  const firstNameOrFull = studentName;
  const predicateWord = getGradePredicateText(finalScore);

  const tertinggi =
    achievedTexts.length > 0
      ? `Ananda ${firstNameOrFull} sudah menunjukkan pemahaman yang ${predicateWord} dalam ${achievedTexts.join('; ')}.`
      : '';

  const terendah =
    guidanceTexts.length > 0
      ? `Ananda ${firstNameOrFull} membutuhkan bimbingan dalam ${guidanceTexts.join('; ')}.`
      : '';

  const parts: string[] = [];
  if (tertinggi) parts.push(tertinggi);
  if (terendah) parts.push(terendah);

  const combined =
    parts.length > 0
      ? parts.join(' ')
      : `Ananda ${firstNameOrFull} telah mengikuti pembelajaran ${subject.nama} dengan baik.`;

  return {
    tertinggi,
    terendah,
    combined,
    achievedCount: achievedTexts.length,
    needsGuidanceCount: guidanceTexts.length,
  };
}

export function generateKokurikulerNarrative(
  studentName: string,
  dimension: KokurikulerDimension,
  predikat: KokurikulerPredikat
): string {
  const phrase =
    predikat === 'Mahir'
      ? dimension.templateMahir
      : predikat === 'Cakap'
        ? dimension.templateCakap
        : dimension.templateBerkembang;

  const predikatLower = predikat.toLowerCase();
  return `Ananda ${studentName} sudah menunjukkan ${predikatLower} dalam ${phrase}`;
}

export function computeStudentSummaryStats(
  student: Student,
  subjects: Subject[],
  summative: Record<string, Record<string, StudentSummativeRecord>>,
  weights: GradingWeights
): {
  total: number;
  average: number | null;
  completedSubjects: number;
} {
  let sum = 0;
  let count = 0;
  for (const subj of subjects) {
    const score = computeSubjectFinalScore(
      subj,
      summative[subj.id]?.[student.id],
      weights,
      student.agama
    );
    if (score !== null) {
      sum += score;
      count++;
    }
  }
  return {
    total: sum,
    average: count > 0 ? Number((sum / count).toFixed(1)) : null,
    completedSubjects: count,
  };
}

export const ALL_DEEP_LEARNING_DIMENSIONS = [
  'Keimanan dan Ketakwaan terhadap Tuhan YME',
  'Kewargaan',
  'Penalaran Kritis',
  'Kreativitas',
  'Kolaborasi',
  'Kemandirian',
  'Kesehatan',
  'Komunikasi',
] as const;

export function normalizeExtraPredikat(raw: unknown): ExtraPredikat {
  if (raw === 'A' || raw === 'Sangat Berkembang') return 'A';
  if (raw === 'B' || raw === 'Berkembang') return 'B';
  if (raw === 'C' || raw === 'Mulai Berkembang') return 'C';
  if (raw === 'D' || raw === 'Perlu Bimbingan') return 'D';
  return 'B';
}

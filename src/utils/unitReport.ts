import {
  RaportState,
  ScopeUnit,
  Student,
  Subject,
  UnitReportPeriod,
} from '../types/rapor';
import {
  computeUnitAverage,
  getEffectiveSubjectUnits,
  getUnitScoreSource,
} from './calculations';

export interface UnitReportRowItem {
  subject: Subject;
  unit: ScopeUnit;
  uh: number | null;
  tugas: number | null;
  unitScore: number;
  kb: number;
  source: 'sumatif' | 'ringkas';
  isBelowKB: boolean;
  isFirstRowOfSubject: boolean;
  subjectRowSpan: number;
  subjectTrend: 'up' | 'down' | 'same' | null;
  subjectDelta: number | null;
}

export interface StudentUnitReportSummary {
  rows: UnitReportRowItem[];
  subjectCount: number;
  tuntasSubjectCount: number;
  averageUnitScore: number | null;
  hasAnyScore: boolean;
}

export function formatScoreNumber(value: number | null | undefined): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '-';
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(1).replace(/\.0$/, '');
}

export function getSortedUnitPeriods(periods: UnitReportPeriod[]): UnitReportPeriod[] {
  return [...periods].sort((a, b) => a.order - b.order);
}

export function getPreviousUnitPeriod(
  periods: UnitReportPeriod[],
  activePeriodId: string
): UnitReportPeriod | null {
  const sorted = getSortedUnitPeriods(periods);
  const idx = sorted.findIndex((p) => p.id === activePeriodId);
  if (idx <= 0) return null;
  return sorted[idx - 1];
}

function computeSubjectPeriodAverage(
  subject: Subject,
  period: UnitReportPeriod,
  student: Student,
  state: RaportState
): number | null {
  const selectedIds = new Set(period.unitIdsBySubject?.[subject.id] ?? []);
  if (selectedIds.size === 0) return null;
  const effectiveUnits = getEffectiveSubjectUnits(subject, student.agama);
  const rec = state.summative[subject.id]?.[student.id];
  const scores: number[] = [];
  for (const unit of effectiveUnits) {
    if (!selectedIds.has(unit.id)) continue;
    const avg = computeUnitAverage(unit, rec);
    if (avg !== null) scores.push(avg);
  }
  if (scores.length === 0) return null;
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

export function computeStudentUnitReport(
  student: Student,
  period: UnitReportPeriod,
  previousPeriod: UnitReportPeriod | null,
  state: RaportState
): StudentUnitReportSummary {
  const rows: UnitReportRowItem[] = [];
  const subjectAverages: number[] = [];
  let tuntasSubjectCount = 0;

  for (const subject of state.subjects) {
    const selectedIds = new Set(period.unitIdsBySubject?.[subject.id] ?? []);
    if (selectedIds.size === 0) continue;

    const effectiveUnits = getEffectiveSubjectUnits(subject, student.agama);
    const rec = state.summative[subject.id]?.[student.id];

    const scoredUnits: Array<{
      unit: ScopeUnit;
      uh: number | null;
      tugas: number | null;
      unitScore: number;
      source: 'sumatif' | 'ringkas';
    }> = [];

    for (const unit of effectiveUnits) {
      if (!selectedIds.has(unit.id)) continue;
      const rawUnitScore = rec?.unitScores?.[unit.id];
      const avg = computeUnitAverage(unit, rec);
      if (avg === null) continue;
      const source = getUnitScoreSource(rawUnitScore) ?? 'sumatif';
      scoredUnits.push({
        unit,
        uh: source === 'sumatif' ? rawUnitScore?.uh ?? null : null,
        tugas: source === 'sumatif' ? rawUnitScore?.tugas ?? null : null,
        unitScore: avg,
        source,
      });
    }

    if (scoredUnits.length === 0) continue;

    const subjAvg =
      scoredUnits.reduce((acc, item) => acc + item.unitScore, 0) / scoredUnits.length;
    const subjAvgKb =
      scoredUnits.reduce((acc, item) => acc + (item.unit.kb || 75), 0) / scoredUnits.length;

    subjectAverages.push(subjAvg);
    if (subjAvg >= subjAvgKb) {
      tuntasSubjectCount++;
    }

    let subjectTrend: 'up' | 'down' | 'same' | null = null;
    let subjectDelta: number | null = null;

    if (previousPeriod) {
      const prevAvg = computeSubjectPeriodAverage(subject, previousPeriod, student, state);
      if (prevAvg !== null) {
        const diff = Number((subjAvg - prevAvg).toFixed(1));
        subjectDelta = diff;
        if (Math.abs(diff) < 0.05) {
          subjectTrend = 'same';
        } else if (diff > 0) {
          subjectTrend = 'up';
        } else {
          subjectTrend = 'down';
        }
      }
    }

    scoredUnits.forEach((item, idx) => {
      const kb = item.unit.kb || 75;
      rows.push({
        subject,
        unit: item.unit,
        uh: item.uh,
        tugas: item.tugas,
        unitScore: item.unitScore,
        kb,
        source: item.source,
        isBelowKB: item.unitScore < kb,
        isFirstRowOfSubject: idx === 0,
        subjectRowSpan: scoredUnits.length,
        subjectTrend,
        subjectDelta,
      });
    });
  }

  const subjectCount = subjectAverages.length;
  const averageUnitScore =
    subjectCount > 0
      ? Number(
          (
            subjectAverages.reduce((acc, val) => acc + val, 0) / subjectCount
          ).toFixed(1)
        )
      : null;

  return {
    rows,
    subjectCount,
    tuntasSubjectCount,
    averageUnitScore,
    hasAnyScore: rows.length > 0,
  };
}

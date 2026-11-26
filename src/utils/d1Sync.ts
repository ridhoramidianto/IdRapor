import {
  ExtracurricularMaster,
  FormativeCell,
  RaportState,
  Student,
  StudentExtraRecord,
  StudentKokurikulerEntry,
  StudentSummativeRecord,
  Subject,
} from '../types/rapor';
import { sanitizeDocId } from './firestoreSync';

export interface D1AssessmentItem {
  studentId: string;
  summativeBySubject?: Record<string, StudentSummativeRecord>;
  formativeBySubject?: Record<string, Record<string, FormativeCell>>;
  extras?: StudentExtraRecord[];
  kokurikulerByDim?: Record<string, StudentKokurikulerEntry>;
}

export interface D1WorkspaceResponse {
  exists: boolean;
  workspace?: Pick<
    RaportState,
    'school' | 'weights' | 'kokurikulerConfig' | 'printPreferences' | 'unitReportConfig'
  >;
  students?: Student[];
  subjects?: Subject[];
  extracurriculars?: ExtracurricularMaster[];
  assessments?: D1AssessmentItem[];
  updatedAt?: string;
}

function buildAssessmentsArray(state: RaportState): D1AssessmentItem[] {
  const studentIds = new Set<string>(state.students.map((s) => sanitizeDocId(s.id, 'stu')));

  for (const subjMap of Object.values(state.summative || {})) {
    if (subjMap) {
      for (const stuId of Object.keys(subjMap)) {
        studentIds.add(sanitizeDocId(stuId, 'stu'));
      }
    }
  }

  for (const subjMap of Object.values(state.formative || {})) {
    if (subjMap) {
      for (const stuId of Object.keys(subjMap)) {
        studentIds.add(sanitizeDocId(stuId, 'stu'));
      }
    }
  }

  for (const stuId of Object.keys(state.studentExtras || {})) {
    studentIds.add(sanitizeDocId(stuId, 'stu'));
  }

  for (const stuId of Object.keys(state.studentKokurikuler || {})) {
    studentIds.add(sanitizeDocId(stuId, 'stu'));
  }

  const items: D1AssessmentItem[] = [];

  for (const studentId of studentIds) {
    const summativeBySubject: Record<string, StudentSummativeRecord> = {};
    for (const [subjId, stuMap] of Object.entries(state.summative || {})) {
      if (stuMap && stuMap[studentId]) {
        summativeBySubject[subjId] = stuMap[studentId];
      }
    }

    const formativeBySubject: Record<string, Record<string, FormativeCell>> = {};
    for (const [subjId, stuMap] of Object.entries(state.formative || {})) {
      if (stuMap && stuMap[studentId]) {
        formativeBySubject[subjId] = stuMap[studentId];
      }
    }

    const extras = state.studentExtras?.[studentId] ?? [];
    const kokurikulerByDim = state.studentKokurikuler?.[studentId] ?? {};

    items.push({
      studentId,
      summativeBySubject,
      formativeBySubject,
      extras,
      kokurikulerByDim,
    });
  }

  return items;
}

export async function loadWorkspaceFromD1(uid: string): Promise<D1WorkspaceResponse> {
  const safeUid = encodeURIComponent(uid.trim());
  const res = await fetch(`/api/workspace/${safeUid}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (res.status === 404) {
    return { exists: false };
  }

  if (!res.ok) {
    throw new Error(`Gagal memuat data dari D1 (HTTP ${res.status})`);
  }

  return (await res.json()) as D1WorkspaceResponse;
}

export async function saveWorkspaceToD1(
  uid: string,
  state: RaportState
): Promise<{ ok: boolean; updatedAt?: string }> {
  const safeUid = encodeURIComponent(uid.trim());
  const payload = {
    workspace: {
      school: state.school,
      weights: state.weights,
      kokurikulerConfig: state.kokurikulerConfig,
      printPreferences: state.printPreferences,
      unitReportConfig: state.unitReportConfig,
    },
    students: state.students,
    subjects: state.subjects,
    extracurriculars: state.extracurriculars,
    assessments: buildAssessmentsArray(state),
  };

  const res = await fetch(`/api/workspace/${safeUid}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gagal menyimpan data ke D1 (HTTP ${res.status}): ${errText}`);
  }

  return (await res.json()) as { ok: boolean; updatedAt?: string };
}

export function hydrateRaportStateFromD1(
  data: D1WorkspaceResponse,
  fallbackState: RaportState
): RaportState {
  if (!data.exists || !data.workspace) {
    return fallbackState;
  }

  const summative: RaportState['summative'] = {};
  const formative: RaportState['formative'] = {};
  const studentExtras: RaportState['studentExtras'] = {};
  const studentKokurikuler: RaportState['studentKokurikuler'] = {};

  for (const item of data.assessments || []) {
    const stuId = item.studentId;
    if (!stuId) continue;

    if (item.summativeBySubject) {
      for (const [subjId, rec] of Object.entries(item.summativeBySubject)) {
        if (!summative[subjId]) summative[subjId] = {};
        summative[subjId][stuId] = rec;
      }
    }

    if (item.formativeBySubject) {
      for (const [subjId, tpMap] of Object.entries(item.formativeBySubject)) {
        if (!formative[subjId]) formative[subjId] = {};
        formative[subjId][stuId] = tpMap;
      }
    }

    if (Array.isArray(item.extras)) {
      studentExtras[stuId] = item.extras;
    }

    if (item.kokurikulerByDim) {
      studentKokurikuler[stuId] = item.kokurikulerByDim;
    }
  }

  return {
    school: data.workspace.school ?? fallbackState.school,
    weights: data.workspace.weights ?? fallbackState.weights,
    kokurikulerConfig: data.workspace.kokurikulerConfig ?? fallbackState.kokurikulerConfig,
    printPreferences: data.workspace.printPreferences ?? fallbackState.printPreferences,
    unitReportConfig: data.workspace.unitReportConfig ?? fallbackState.unitReportConfig,
    students: Array.isArray(data.students) ? data.students : fallbackState.students,
    subjects: Array.isArray(data.subjects) ? data.subjects : fallbackState.subjects,
    extracurriculars: Array.isArray(data.extracurriculars)
      ? data.extracurriculars
      : fallbackState.extracurriculars,
    summative,
    formative,
    studentExtras,
    studentKokurikuler,
  };
}
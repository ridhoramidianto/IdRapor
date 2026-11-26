import {
  FieldValue,
  Timestamp,
  collection,
  doc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  ExtracurricularMaster,
  FormativeCell,
  GradingWeights,
  KokurikulerConfig,
  PrintPreferences,
  RaportState,
  SchoolData,
  Student,
  StudentExtraRecord,
  StudentKokurikulerEntry,
  StudentSummativeRecord,
  Subject,
} from '../types/rapor';

export function sanitizeDocId(rawId: string, fallbackPrefix: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val : fallback;
  return str.slice(0, maxLen);
}

function clampNonEmptyStr(val: unknown, maxLen: number, fallback: string): string {
  const str = typeof val === 'string' ? val.trim() : '';
  const safe = str.length > 0 ? str : fallback;
  return safe.slice(0, maxLen);
}

function stripUndefinedDeep<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (input !== null && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return input;
}

export function buildWorkspacePayload(
  uid: string,
  state: Pick<
    RaportState,
    'school' | 'weights' | 'kokurikulerConfig' | 'printPreferences' | 'unitReportConfig'
  >,
  isCreate: boolean
): Record<string, unknown> {
  const safeJenjang =
    state.school.jenjang === 'SD' || state.school.jenjang === 'SMP' || state.school.jenjang === 'SMA'
      ? state.school.jenjang
      : 'SD';

  const safeSchool: SchoolData = {
    ...stripUndefinedDeep(state.school),
    jenjang: safeJenjang,
    namaSekolah: clampStr(state.school.namaSekolah, 160),
  };

  const safePrefs = stripUndefinedDeep(state.printPreferences) as PrintPreferences;
  if (
    typeof safePrefs.coverLogoCustomBase64 === 'string' &&
    safePrefs.coverLogoCustomBase64.length > 150000
  ) {
    safePrefs.coverLogoCustomBase64 = '';
  }

  const payload: Record<string, unknown> = {
    ownerId: uid,
    school: safeSchool,
    weights: stripUndefinedDeep(state.weights) as GradingWeights,
    kokurikulerConfig: stripUndefinedDeep(state.kokurikulerConfig) as KokurikulerConfig,
    printPreferences: safePrefs,
    ...(state.unitReportConfig
      ? { unitReportConfig: stripUndefinedDeep(state.unitReportConfig) }
      : {}),
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }

  return payload;
}

export function buildStudentPayload(
  uid: string,
  student: Student,
  isCreate: boolean
): Record<string, unknown> {
  const safeNo = Math.max(1, Math.round(Number(student.no) || 1));
  const safeGender = student.jenisKelamin === 'P' ? 'P' : 'L';
  const safeKeputusan =
    student.keputusan === 'TIDAK_NAIK' ||
    student.keputusan === 'LULUS' ||
    student.keputusan === 'TIDAK_LULUS'
      ? student.keputusan
      : 'NAIK';

  const payload: Record<string, unknown> = {
    ownerId: uid,
    no: safeNo,
    nisn: clampStr(student.nisn, 32),
    noInduk: clampStr(student.noInduk, 32),
    namaSiswa: clampNonEmptyStr(student.namaSiswa, 160, 'Siswa'),
    tempatLahir: clampStr(student.tempatLahir, 100),
    tanggalLahir: clampStr(student.tanggalLahir, 40),
    jenisKelamin: safeGender,
    agama: clampStr(student.agama, 40),
    pendidikanSebelumnya: clampStr(student.pendidikanSebelumnya, 120),
    alamatSiswa: clampStr(student.alamatSiswa, 300),
    orangTua: stripUndefinedDeep(student.orangTua),
    wali: stripUndefinedDeep(student.wali),
    absensi: {
      sakit: Math.max(0, Math.round(Number(student.absensi?.sakit) || 0)),
      izin: Math.max(0, Math.round(Number(student.absensi?.izin) || 0)),
      tanpaKeterangan: Math.max(0, Math.round(Number(student.absensi?.tanpaKeterangan) || 0)),
    },
    catatanWaliKelas: clampStr(student.catatanWaliKelas, 1000),
    keputusan: safeKeputusan,
    kelasTujuan: clampStr(student.kelasTujuan ?? '', 80),
    mutasi: Array.isArray(student.mutasi)
      ? student.mutasi.slice(0, 5).map((m, idx) => ({
          id: clampNonEmptyStr(m.id, 64, `mut-${idx + 1}`),
          tanggal: clampStr(m.tanggal, 60),
          kelasDitinggalkan: clampStr(m.kelasDitinggalkan, 60),
          alasan: clampStr(m.alasan, 200),
          tempatTanggal: clampStr(m.tempatTanggal ?? '', 100),
        }))
      : [],
    updatedAt: serverTimestamp(),
  };

  if (typeof student.fotoBase64 === 'string' && student.fotoBase64.length <= 200000) {
    payload.fotoBase64 = student.fotoBase64;
  } else if (!isCreate) {
    payload.fotoBase64 = '';
  }

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }

  return payload;
}

export function buildSubjectPayload(
  uid: string,
  subject: Subject,
  isCreate: boolean
): Record<string, unknown> {
  const safeUnits = Array.isArray(subject.units)
    ? subject.units.slice(0, 80).map((u) => stripUndefinedDeep(u))
    : [];

  const payload: Record<string, unknown> = {
    ownerId: uid,
    nama: clampNonEmptyStr(subject.nama, 160, 'Mata Pelajaran'),
    kode: clampNonEmptyStr(subject.kode, 32, 'MP'),
    urutan: Math.max(1, Math.round(Number(subject.urutan) || 1)),
    units: safeUnits,
    updatedAt: serverTimestamp(),
  };

  if (typeof subject.isReligionSubject === 'boolean') {
    payload.isReligionSubject = subject.isReligionSubject;
  }

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }

  return payload;
}

export function buildExtracurricularPayload(
  uid: string,
  extra: ExtracurricularMaster,
  isCreate: boolean
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    nama: clampNonEmptyStr(extra.nama, 120, 'Ekstrakurikuler'),
    pembina: clampStr(extra.pembina, 120),
    keteranganDefault: clampStr(extra.keteranganDefault, 600),
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }

  return payload;
}

export function buildAssessmentPayloadForStudent(
  uid: string,
  studentId: string,
  state: Pick<RaportState, 'summative' | 'formative' | 'studentExtras' | 'studentKokurikuler'>,
  isCreate: boolean
): Record<string, unknown> {
  const summativeBySubject: Record<string, StudentSummativeRecord> = {};
  for (const [subjId, stuMap] of Object.entries(state.summative)) {
    if (stuMap && stuMap[studentId]) {
      summativeBySubject[subjId] = stripUndefinedDeep(stuMap[studentId]);
    }
  }

  const formativeBySubject: Record<string, Record<string, FormativeCell>> = {};
  for (const [subjId, stuMap] of Object.entries(state.formative)) {
    if (stuMap && stuMap[studentId]) {
      formativeBySubject[subjId] = stripUndefinedDeep(stuMap[studentId]);
    }
  }

  const extras: StudentExtraRecord[] = (state.studentExtras[studentId] ?? [])
    .slice(0, 20)
    .map((item) => stripUndefinedDeep(item));

  const kokurikulerByDim: Record<string, StudentKokurikulerEntry> = stripUndefinedDeep(
    state.studentKokurikuler[studentId] ?? {}
  );

  const payload: Record<string, unknown> = {
    ownerId: uid,
    studentId: sanitizeDocId(studentId, 'stu'),
    summativeBySubject,
    formativeBySubject,
    extras,
    kokurikulerByDim,
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }

  return payload;
}

export interface ExistingWorkspaceDocs {
  hasWorkspace: boolean;
  studentIds: Set<string>;
  subjectIds: Set<string>;
  extraIds: Set<string>;
  assessmentIds: Set<string>;
}

interface BatchOp {
  type: 'set' | 'update' | 'delete';
  ref: ReturnType<typeof doc>;
  data?: Record<string, unknown | FieldValue>;
}

export async function commitFullWorkspaceToFirestore(
  uid: string,
  targetState: RaportState,
  existing: ExistingWorkspaceDocs
): Promise<void> {
  const ops: BatchOp[] = [];

  const workspaceRef = doc(db, 'workspaces', uid);
  ops.push({
    type: existing.hasWorkspace ? 'update' : 'set',
    ref: workspaceRef,
    data: buildWorkspacePayload(uid, targetState, !existing.hasWorkspace),
  });

  const nextStudentIds = new Set<string>();
  const nextAssessmentIds = new Set<string>();
  for (const stu of targetState.students) {
    const safeId = sanitizeDocId(stu.id, 'stu');
    nextStudentIds.add(safeId);
    nextAssessmentIds.add(safeId);

    const stuRef = doc(db, 'workspaces', uid, 'students', safeId);
    const stuExists = existing.studentIds.has(safeId);
    ops.push({
      type: stuExists ? 'update' : 'set',
      ref: stuRef,
      data: buildStudentPayload(uid, { ...stu, id: safeId }, !stuExists),
    });

    const assessRef = doc(db, 'workspaces', uid, 'assessments', safeId);
    const assessExists = existing.assessmentIds.has(safeId);
    ops.push({
      type: assessExists ? 'update' : 'set',
      ref: assessRef,
      data: buildAssessmentPayloadForStudent(uid, safeId, targetState, !assessExists),
    });
  }

  for (const oldStuId of existing.studentIds) {
    if (!nextStudentIds.has(oldStuId)) {
      ops.push({
        type: 'delete',
        ref: doc(db, 'workspaces', uid, 'students', oldStuId),
      });
    }
  }
  for (const oldAssessId of existing.assessmentIds) {
    if (!nextAssessmentIds.has(oldAssessId)) {
      ops.push({
        type: 'delete',
        ref: doc(db, 'workspaces', uid, 'assessments', oldAssessId),
      });
    }
  }

  const nextSubjectIds = new Set<string>();
  for (const subj of targetState.subjects) {
    const safeId = sanitizeDocId(subj.id, 'subj');
    nextSubjectIds.add(safeId);
    const subjRef = doc(db, 'workspaces', uid, 'subjects', safeId);
    const subjExists = existing.subjectIds.has(safeId);
    ops.push({
      type: subjExists ? 'update' : 'set',
      ref: subjRef,
      data: buildSubjectPayload(uid, { ...subj, id: safeId }, !subjExists),
    });
  }
  for (const oldSubjId of existing.subjectIds) {
    if (!nextSubjectIds.has(oldSubjId)) {
      ops.push({
        type: 'delete',
        ref: doc(db, 'workspaces', uid, 'subjects', oldSubjId),
      });
    }
  }

  const nextExtraIds = new Set<string>();
  for (const extra of targetState.extracurriculars) {
    const safeId = sanitizeDocId(extra.id, 'ext');
    nextExtraIds.add(safeId);
    const extRef = doc(db, 'workspaces', uid, 'extracurriculars', safeId);
    const extExists = existing.extraIds.has(safeId);
    ops.push({
      type: extExists ? 'update' : 'set',
      ref: extRef,
      data: buildExtracurricularPayload(uid, { ...extra, id: safeId }, !extExists),
    });
  }
  for (const oldExtraId of existing.extraIds) {
    if (!nextExtraIds.has(oldExtraId)) {
      ops.push({
        type: 'delete',
        ref: doc(db, 'workspaces', uid, 'extracurriculars', oldExtraId),
      });
    }
  }

  // Commit in chunks under Firestore's 500-op batch ceiling
  const CHUNK_SIZE = 420;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      if (op.type === 'set' && op.data) {
        batch.set(op.ref, op.data);
      } else if (op.type === 'update' && op.data) {
        batch.update(op.ref, op.data);
      } else if (op.type === 'delete') {
        batch.delete(op.ref);
      }
    }
    await batch.commit();
  }
}

export function buildStudentsCollectionRef(uid: string) {
  return collection(db, 'workspaces', uid, 'students');
}

export function buildSubjectsCollectionRef(uid: string) {
  return collection(db, 'workspaces', uid, 'subjects');
}

export function buildExtrasCollectionRef(uid: string) {
  return collection(db, 'workspaces', uid, 'extracurriculars');
}

export function buildAssessmentsCollectionRef(uid: string) {
  return collection(db, 'workspaces', uid, 'assessments');
}

export function timestampToIso(ts: unknown): string | null {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  return null;
}

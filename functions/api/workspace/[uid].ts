interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

interface Env {
  idrapor_db: D1Database;
}

interface PagesContext {
  params: Record<string, string | string[]>;
  request: Request;
  env: Env;
}

type PagesFunction = (context: PagesContext) => Response | Promise<Response>;

interface SyncPayload {
  workspace: Record<string, unknown>;
  students?: Array<{ id?: string; no?: number; namaSiswa?: string } & Record<string, unknown>>;
  subjects?: Array<{ id?: string; urutan?: number } & Record<string, unknown>>;
  extracurriculars?: Array<{ id?: string } & Record<string, unknown>>;
  assessments?: Array<{ studentId?: string } & Record<string, unknown>>;
}

function sanitizeId(raw: unknown, fallbackPrefix: string): string {
  const str = typeof raw === 'string' ? raw : '';
  const cleaned = str.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

export const onRequestGet: PagesFunction = async ({ params, env }) => {
  const uid = String(params.uid || '').trim();
  if (!uid) {
    return Response.json({ error: 'UID wajib diisi' }, { status: 400 });
  }

  const workspaceRow = await env.idrapor_db
    .prepare('SELECT data_json, created_at, updated_at FROM workspaces WHERE owner_id = ?')
    .bind(uid)
    .first<{ data_json: string; created_at: string; updated_at: string }>();

  if (!workspaceRow) {
    return Response.json({ exists: false }, { status: 404 });
  }

  const [studentsRes, subjectsRes, extrasRes, assessmentsRes] = await Promise.all([
    env.idrapor_db
      .prepare('SELECT data_json FROM students WHERE owner_id = ? ORDER BY no ASC')
      .bind(uid)
      .all<{ data_json: string }>(),
    env.idrapor_db
      .prepare('SELECT data_json FROM subjects WHERE owner_id = ? ORDER BY urutan ASC')
      .bind(uid)
      .all<{ data_json: string }>(),
    env.idrapor_db
      .prepare('SELECT data_json FROM extracurriculars WHERE owner_id = ?')
      .bind(uid)
      .all<{ data_json: string }>(),
    env.idrapor_db
      .prepare('SELECT student_id, data_json FROM assessments WHERE owner_id = ?')
      .bind(uid)
      .all<{ student_id: string; data_json: string }>(),
  ]);

  return Response.json({
    exists: true,
    workspace: JSON.parse(workspaceRow.data_json),
    students: studentsRes.results.map((r) => JSON.parse(r.data_json)),
    subjects: subjectsRes.results.map((r) => JSON.parse(r.data_json)),
    extracurriculars: extrasRes.results.map((r) => JSON.parse(r.data_json)),
    assessments: assessmentsRes.results.map((r) => ({
      studentId: r.student_id,
      ...JSON.parse(r.data_json),
    })),
    updatedAt: workspaceRow.updated_at,
  });
};

export const onRequestPost: PagesFunction = async ({ params, request, env }) => {
  const uid = String(params.uid || '').trim();
  if (!uid) {
    return Response.json({ error: 'UID wajib diisi' }, { status: 400 });
  }

  let body: SyncPayload;
  try {
    body = (await request.json()) as SyncPayload;
  } catch {
    return Response.json({ error: 'Payload JSON tidak valid' }, { status: 400 });
  }

  if (!body || typeof body.workspace !== 'object' || body.workspace === null) {
    return Response.json({ error: 'Field workspace wajib ada' }, { status: 400 });
  }

  const now = new Date().toISOString();
  const statements: D1PreparedStatement[] = [];

  // 1. Upsert workspace
  statements.push(
    env.idrapor_db
      .prepare(
        `INSERT INTO workspaces (owner_id, data_json, created_at, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(owner_id) DO UPDATE SET
           data_json = excluded.data_json,
           updated_at = excluded.updated_at`
      )
      .bind(uid, JSON.stringify(body.workspace), now, now)
  );

  // 2. Sync students + bersihkan siswa yang dihapus
  const students = Array.isArray(body.students) ? body.students : [];
  const nextStudentIds: string[] = [];
  for (const stu of students) {
    const id = sanitizeId(stu.id, 'stu');
    nextStudentIds.push(id);
    const normalized = { ...stu, id };
    const no = Math.max(1, Math.round(Number(stu.no) || 1));
    const namaSiswa =
      typeof stu.namaSiswa === 'string' && stu.namaSiswa.trim().length > 0
        ? stu.namaSiswa.trim().slice(0, 160)
        : 'Siswa';

    statements.push(
      env.idrapor_db
        .prepare(
          `INSERT INTO students (id, owner_id, no, nama_siswa, data_json, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(owner_id, id) DO UPDATE SET
             no = excluded.no,
             nama_siswa = excluded.nama_siswa,
             data_json = excluded.data_json,
             updated_at = excluded.updated_at`
        )
        .bind(id, uid, no, namaSiswa, JSON.stringify(normalized), now, now)
    );
  }

  if (nextStudentIds.length === 0) {
    statements.push(
      env.idrapor_db.prepare('DELETE FROM students WHERE owner_id = ?').bind(uid)
    );
  } else {
    const placeholders = nextStudentIds.map(() => '?').join(', ');
    statements.push(
      env.idrapor_db
        .prepare(`DELETE FROM students WHERE owner_id = ? AND id NOT IN (${placeholders})`)
        .bind(uid, ...nextStudentIds)
    );
  }

  // 3. Sync subjects + bersihkan mapel yang dihapus
  const subjects = Array.isArray(body.subjects) ? body.subjects : [];
  const nextSubjectIds: string[] = [];
  for (const subj of subjects) {
    const id = sanitizeId(subj.id, 'subj');
    nextSubjectIds.push(id);
    const normalized = { ...subj, id };
    const urutan = Math.max(1, Math.round(Number(subj.urutan) || 1));

    statements.push(
      env.idrapor_db
        .prepare(
          `INSERT INTO subjects (id, owner_id, urutan, data_json, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(owner_id, id) DO UPDATE SET
             urutan = excluded.urutan,
             data_json = excluded.data_json,
             updated_at = excluded.updated_at`
        )
        .bind(id, uid, urutan, JSON.stringify(normalized), now, now)
    );
  }

  if (nextSubjectIds.length === 0) {
    statements.push(
      env.idrapor_db.prepare('DELETE FROM subjects WHERE owner_id = ?').bind(uid)
    );
  } else {
    const placeholders = nextSubjectIds.map(() => '?').join(', ');
    statements.push(
      env.idrapor_db
        .prepare(`DELETE FROM subjects WHERE owner_id = ? AND id NOT IN (${placeholders})`)
        .bind(uid, ...nextSubjectIds)
    );
  }

  // 4. Sync extracurriculars + bersihkan ekskul yang dihapus
  const extras = Array.isArray(body.extracurriculars) ? body.extracurriculars : [];
  const nextExtraIds: string[] = [];
  for (const extra of extras) {
    const id = sanitizeId(extra.id, 'ext');
    nextExtraIds.push(id);
    const normalized = { ...extra, id };

    statements.push(
      env.idrapor_db
        .prepare(
          `INSERT INTO extracurriculars (id, owner_id, data_json, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(owner_id, id) DO UPDATE SET
             data_json = excluded.data_json,
             updated_at = excluded.updated_at`
        )
        .bind(id, uid, JSON.stringify(normalized), now, now)
    );
  }

  if (nextExtraIds.length === 0) {
    statements.push(
      env.idrapor_db.prepare('DELETE FROM extracurriculars WHERE owner_id = ?').bind(uid)
    );
  } else {
    const placeholders = nextExtraIds.map(() => '?').join(', ');
    statements.push(
      env.idrapor_db
        .prepare(`DELETE FROM extracurriculars WHERE owner_id = ? AND id NOT IN (${placeholders})`)
        .bind(uid, ...nextExtraIds)
    );
  }

  // 5. Sync assessments per student + bersihkan assessment siswa yang dihapus
  const assessments = Array.isArray(body.assessments) ? body.assessments : [];
  const nextAssessmentIds: string[] = [];
  for (const item of assessments) {
    const studentId = sanitizeId(item.studentId, 'stu');
    nextAssessmentIds.push(studentId);
    const { studentId: _ignored, ...rest } = item;

    statements.push(
      env.idrapor_db
        .prepare(
          `INSERT INTO assessments (student_id, owner_id, data_json, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(owner_id, student_id) DO UPDATE SET
             data_json = excluded.data_json,
             updated_at = excluded.updated_at`
        )
        .bind(studentId, uid, JSON.stringify(rest), now, now)
    );
  }

  if (nextAssessmentIds.length === 0) {
    statements.push(
      env.idrapor_db.prepare('DELETE FROM assessments WHERE owner_id = ?').bind(uid)
    );
  } else {
    const placeholders = nextAssessmentIds.map(() => '?').join(', ');
    statements.push(
      env.idrapor_db
        .prepare(
          `DELETE FROM assessments WHERE owner_id = ? AND student_id NOT IN (${placeholders})`
        )
        .bind(uid, ...nextAssessmentIds)
    );
  }

  await env.idrapor_db.batch(statements);

  return Response.json({ ok: true, updatedAt: now });
};
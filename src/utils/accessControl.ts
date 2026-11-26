import {
  Timestamp,
  deleteDoc,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  AccessRequest,
  AccessRequestStatus,
  ActiveSessionInfo,
  ManagedUser,
  UserAccessStatus,
  UserRole,
} from '../types/rapor';

export const BOOTSTRAP_ADMIN_EMAIL = 'juin.mobilelegend@gmail.com';

export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase().slice(0, 160);
}

export function emailToAccessId(email: string): string {
  const norm = normalizeEmail(email);
  return norm.replace(/[^a-z0-9_-]/g, '_').slice(0, 128);
}

export function isBootstrappedAdminEmail(email: string | null | undefined): boolean {
  return normalizeEmail(email) === BOOTSTRAP_ADMIN_EMAIL;
}

export function isManagedUserExpired(
  record: Pick<ManagedUser, 'hasExpiry' | 'expiresAt'> | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!record || !record.hasExpiry || !record.expiresAt) return false;
  const expMs = new Date(record.expiresAt).getTime();
  if (Number.isNaN(expMs)) return true;
  return expMs <= nowMs;
}

export function formatIndonesianDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Tanpa Batas';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }) +
    ' · ' +
    d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
}

export function parseManagedUserDoc(id: string, raw: Record<string, unknown>): ManagedUser {
  const role: UserRole = raw.role === 'admin' ? 'admin' : 'guru';
  const status: UserAccessStatus = raw.status === 'suspended' ? 'suspended' : 'active';
  const hasExpiry = Boolean(raw.hasExpiry);

  let expiresAt: string | null = null;
  if (raw.expiresAt instanceof Timestamp) {
    expiresAt = raw.expiresAt.toDate().toISOString();
  } else if (typeof raw.expiresAt === 'string' && raw.expiresAt) {
    expiresAt = raw.expiresAt;
  }

  let createdAt: string | null = null;
  if (raw.createdAt instanceof Timestamp) {
    createdAt = raw.createdAt.toDate().toISOString();
  }

  let updatedAt: string | null = null;
  if (raw.updatedAt instanceof Timestamp) {
    updatedAt = raw.updatedAt.toDate().toISOString();
  }

  return {
    accessId: typeof raw.accessId === 'string' && raw.accessId ? raw.accessId : id,
    email: normalizeEmail(typeof raw.email === 'string' ? raw.email : ''),
    displayName: typeof raw.displayName === 'string' && raw.displayName ? raw.displayName : 'Pengguna',
    role,
    status,
    hasExpiry,
    expiresAt,
    schoolLabel: typeof raw.schoolLabel === 'string' ? raw.schoolLabel : '',
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    createdByUid: typeof raw.createdByUid === 'string' ? raw.createdByUid : '',
    createdAt,
    updatedAt,
  };
}

export interface UpsertManagedUserInput {
  email: string;
  displayName: string;
  role: UserRole;
  status: UserAccessStatus;
  hasExpiry: boolean;
  expiresAtIso: string | null;
  schoolLabel?: string;
  notes?: string;
}

export async function ensureBootstrappedAdminDoc(
  uid: string,
  email: string,
  displayName?: string | null
): Promise<void> {
  const normEmail = normalizeEmail(email);
  if (normEmail !== BOOTSTRAP_ADMIN_EMAIL) return;
  const accessId = emailToAccessId(normEmail);
  const path = `managedUsers/${accessId}`;
  const ref = doc(db, 'managedUsers', accessId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        accessId,
        email: normEmail,
        displayName: (displayName?.trim() || 'Administrator Utama').slice(0, 120),
        role: 'admin',
        status: 'active',
        hasExpiry: false,
        expiresAt: null,
        schoolLabel: 'Administrator Sistem',
        notes: 'Akun admin utama',
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createManagedUserRecord(
  adminUid: string,
  input: UpsertManagedUserInput
): Promise<void> {
  const normEmail = normalizeEmail(input.email);
  if (!normEmail || normEmail.length < 3 || !normEmail.includes('@')) {
    throw new Error('Format email Google tidak valid.');
  }
  const accessId = emailToAccessId(normEmail);
  if (!accessId) {
    throw new Error('ID akses email tidak valid.');
  }

  const displayName = input.displayName.trim().slice(0, 120);
  if (!displayName) {
    throw new Error('Nama pengguna wajib diisi.');
  }

  let expiryTs: Timestamp | null = null;
  if (input.hasExpiry) {
    if (!input.expiresAtIso) {
      throw new Error('Tanggal kedaluwarsa wajib diisi jika masa berlaku dibatasi.');
    }
    const parsedDate = new Date(input.expiresAtIso);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new Error('Tanggal kedaluwarsa tidak valid.');
    }
    expiryTs = Timestamp.fromDate(parsedDate);
  }

  const path = `managedUsers/${accessId}`;
  const ref = doc(db, 'managedUsers', accessId);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      throw new Error('Email Google tersebut sudah terdaftar di daftar pengguna.');
    }
    await setDoc(ref, {
      accessId,
      email: normEmail,
      displayName,
      role: input.role === 'admin' ? 'admin' : 'guru',
      status: input.status === 'suspended' ? 'suspended' : 'active',
      hasExpiry: Boolean(input.hasExpiry),
      expiresAt: expiryTs,
      schoolLabel: (input.schoolLabel ?? '').trim().slice(0, 160),
      notes: (input.notes ?? '').trim().slice(0, 400),
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    // Mark matching pending/rejected access request as approved if it exists
    try {
      const reqRef = doc(db, 'accessRequests', accessId);
      const reqSnap = await getDoc(reqRef);
      if (reqSnap.exists()) {
        await updateDoc(reqRef, {
          status: 'approved',
          reviewedByUid: adminUid,
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-fatal cleanup
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('sudah terdaftar')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateManagedUserRecord(
  accessId: string,
  input: Omit<UpsertManagedUserInput, 'email'>
): Promise<void> {
  const displayName = input.displayName.trim().slice(0, 120);
  if (!displayName) {
    throw new Error('Nama pengguna wajib diisi.');
  }

  let expiryTs: Timestamp | null = null;
  if (input.hasExpiry) {
    if (!input.expiresAtIso) {
      throw new Error('Tanggal kedaluwarsa wajib diisi jika masa berlaku dibatasi.');
    }
    const parsedDate = new Date(input.expiresAtIso);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new Error('Tanggal kedaluwarsa tidak valid.');
    }
    expiryTs = Timestamp.fromDate(parsedDate);
  }

  const path = `managedUsers/${accessId}`;
  const ref = doc(db, 'managedUsers', accessId);

  try {
    await updateDoc(ref, {
      displayName,
      role: input.role === 'admin' ? 'admin' : 'guru',
      status: input.status === 'suspended' ? 'suspended' : 'active',
      hasExpiry: Boolean(input.hasExpiry),
      expiresAt: expiryTs,
      schoolLabel: (input.schoolLabel ?? '').trim().slice(0, 160),
      notes: (input.notes ?? '').trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteManagedUserRecord(accessId: string): Promise<void> {
  const path = `managedUsers/${accessId}`;
  try {
    await deleteDoc(doc(db, 'managedUsers', accessId));
    try {
      await deleteDoc(doc(db, 'accessRequests', accessId));
    } catch {
      // Best-effort cleanup so re-login creates a clean pending request
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const SESSION_STORAGE_KEY = 'e_rapor_device_session_id_v1';
export const SESSION_LEASE_MS = 90_000;
export const SESSION_HEARTBEAT_MS = 25_000;

function generateRandomSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sess-${crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')}`.slice(0, 64);
  }
  const rand = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  return `sess-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

export function getOrCreateClientSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,96}$/.test(existing)) {
      return existing;
    }
    const created = generateRandomSessionId();
    sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return generateRandomSessionId();
  }
}

function isRemoteSessionLockedByOther(
  data: Record<string, unknown>,
  mySessionId: string,
  nowMs = Date.now()
): boolean {
  const remoteSessionId = typeof data.sessionId === 'string' ? data.sessionId : '';
  const isActive = data.active === true;
  if (!isActive || !remoteSessionId || remoteSessionId === mySessionId) {
    return false;
  }
  if (data.expiresAt instanceof Timestamp) {
    return data.expiresAt.toMillis() > nowMs;
  }
  return false;
}

export async function claimActiveSession(
  uid: string,
  email: string
): Promise<'claimed' | 'conflict'> {
  const normEmail = normalizeEmail(email);
  const accessId = emailToAccessId(normEmail);
  const mySessionId = getOrCreateClientSessionId();
  const path = `activeSessions/${accessId}`;
  const ref = doc(db, 'activeSessions', accessId);
  const leaseUntil = Timestamp.fromDate(new Date(Date.now() + SESSION_LEASE_MS));

  try {
    const result = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          accessId,
          uid,
          email: normEmail,
          sessionId: mySessionId,
          active: true,
          expiresAt: leaseUntil,
          lastLoginAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return 'claimed' as const;
      }

      const data = snap.data() as Record<string, unknown>;
      if (isRemoteSessionLockedByOther(data, mySessionId)) {
        return 'conflict' as const;
      }

      const wasExpired =
        !(data.expiresAt instanceof Timestamp) || data.expiresAt.toMillis() <= Date.now();
      const isFreshLogin =
        data.active !== true ||
        data.sessionId !== mySessionId ||
        wasExpired ||
        !data.lastLoginAt;

      const patch: Record<string, unknown> = {
        uid,
        sessionId: mySessionId,
        active: true,
        expiresAt: leaseUntil,
        updatedAt: serverTimestamp(),
      };
      if (isFreshLogin) {
        patch.lastLoginAt = serverTimestamp();
      }

      tx.update(ref, patch);
      return 'claimed' as const;
    });
    return result;
  } catch (error) {
    // If another device won a race between read & commit, rules reject overwrite with permission-denied.
    // Re-read to confirm conflict cleanly without kicking existing session.
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: string }).code)
        : '';
    if (code === 'permission-denied') {
      try {
        const checkSnap = await getDoc(ref);
        if (
          checkSnap.exists() &&
          isRemoteSessionLockedByOther(checkSnap.data() as Record<string, unknown>, mySessionId)
        ) {
          return 'conflict';
        }
      } catch {
        // Fall through to structured error handler
      }
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function heartbeatActiveSession(uid: string, email: string): Promise<void> {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return;
  const accessId = emailToAccessId(normEmail);
  const mySessionId = getOrCreateClientSessionId();
  const ref = doc(db, 'activeSessions', accessId);
  const leaseUntil = Timestamp.fromDate(new Date(Date.now() + SESSION_LEASE_MS));

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          accessId,
          uid,
          email: normEmail,
          sessionId: mySessionId,
          active: true,
          expiresAt: leaseUntil,
          lastLoginAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      if (data.sessionId === mySessionId || !isRemoteSessionLockedByOther(data, mySessionId)) {
        const patch: Record<string, unknown> = {
          uid,
          sessionId: mySessionId,
          active: true,
          expiresAt: leaseUntil,
          updatedAt: serverTimestamp(),
        };
        if (!data.lastLoginAt || data.active !== true) {
          patch.lastLoginAt = serverTimestamp();
        }
        tx.update(ref, patch);
      }
    });
  } catch {
    // Heartbeat failures are non-fatal; next interval or explicit check will handle
  }
}

export async function releaseActiveSessionIfOwned(email: string | null | undefined): Promise<void> {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return;
  const accessId = emailToAccessId(normEmail);
  const mySessionId = getOrCreateClientSessionId();
  const ref = doc(db, 'activeSessions', accessId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const data = snap.data() as Record<string, unknown>;
      if (data.sessionId !== mySessionId) return;
      tx.update(ref, {
        active: false,
        expiresAt: Timestamp.fromDate(new Date(Date.now() - 1000)),
        lastLogoutAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch {
    // Best-effort cleanup on signOut/unload
  }
}

export async function adminResetActiveSession(accessId: string): Promise<void> {
  const path = `activeSessions/${accessId}`;
  const ref = doc(db, 'activeSessions', accessId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      active: false,
      expiresAt: Timestamp.fromDate(new Date(Date.now() - 1000)),
      lastLogoutAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function parseActiveSessionDoc(id: string, raw: Record<string, unknown>): ActiveSessionInfo {
  const toIso = (val: unknown): string | null => {
    if (val instanceof Timestamp) return val.toDate().toISOString();
    if (typeof val === 'string' && val) return val;
    return null;
  };

  return {
    accessId: typeof raw.accessId === 'string' && raw.accessId ? raw.accessId : id,
    uid: typeof raw.uid === 'string' ? raw.uid : '',
    email: normalizeEmail(typeof raw.email === 'string' ? raw.email : ''),
    active: raw.active === true,
    expiresAt: toIso(raw.expiresAt),
    lastLoginAt: toIso(raw.lastLoginAt),
    lastLogoutAt: toIso(raw.lastLogoutAt),
    updatedAt: toIso(raw.updatedAt),
  };
}

export function isSessionOnline(
  session: ActiveSessionInfo | undefined | null,
  nowMs = Date.now()
): boolean {
  if (!session || !session.active || !session.expiresAt) return false;
  const expMs = new Date(session.expiresAt).getTime();
  return !Number.isNaN(expMs) && expMs > nowMs;
}

export function parseAccessRequestDoc(id: string, raw: Record<string, unknown>): AccessRequest {
  const status: AccessRequestStatus =
    raw.status === 'approved' || raw.status === 'rejected' ? raw.status : 'pending';

  const toIso = (val: unknown): string | null => {
    if (val instanceof Timestamp) return val.toDate().toISOString();
    if (typeof val === 'string' && val) return val;
    return null;
  };

  const attemptCount =
    typeof raw.attemptCount === 'number' && Number.isFinite(raw.attemptCount) && raw.attemptCount >= 1
      ? Math.floor(raw.attemptCount)
      : 1;

  const email = normalizeEmail(typeof raw.email === 'string' ? raw.email : '');
  const fallbackName = email.split('@')[0] || 'Pengguna';

  return {
    accessId: typeof raw.accessId === 'string' && raw.accessId ? raw.accessId : id,
    uid: typeof raw.uid === 'string' ? raw.uid : '',
    email,
    displayName:
      typeof raw.displayName === 'string' && raw.displayName.trim()
        ? raw.displayName.trim()
        : fallbackName,
    photoURL: typeof raw.photoURL === 'string' && raw.photoURL ? raw.photoURL : undefined,
    status,
    attemptCount,
    lastAttemptAt: toIso(raw.lastAttemptAt),
    reviewedByUid: typeof raw.reviewedByUid === 'string' ? raw.reviewedByUid : undefined,
    reviewedAt: toIso(raw.reviewedAt),
    createdAt: toIso(raw.createdAt),
    updatedAt: toIso(raw.updatedAt),
  };
}

export async function recordUnregisteredAccessRequest(
  uid: string,
  email: string,
  displayName?: string | null,
  photoURL?: string | null
): Promise<void> {
  const normEmail = normalizeEmail(email);
  if (!normEmail || normEmail.length < 3 || isBootstrappedAdminEmail(normEmail)) return;
  const accessId = emailToAccessId(normEmail);
  if (!accessId || !uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) return;

  const safeName = (displayName?.trim() || normEmail.split('@')[0] || 'Pengguna').slice(0, 120);
  const safePhoto = photoURL?.trim() ? photoURL.trim().slice(0, 500) : '';
  const ref = doc(db, 'accessRequests', accessId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        accessId,
        uid,
        email: normEmail,
        displayName: safeName,
        status: 'pending',
        attemptCount: 1,
        lastAttemptAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safePhoto) {
        payload.photoURL = safePhoto;
      }
      await setDoc(ref, payload);
      return;
    }

    const existingData = snap.data() as Record<string, unknown>;
    if (existingData.status !== 'pending') {
      // Keep admin's approved/rejected decision untouched
      return;
    }

    const prevCount =
      typeof existingData.attemptCount === 'number' && Number.isFinite(existingData.attemptCount)
        ? Math.floor(existingData.attemptCount)
        : 1;

    const patch: Record<string, unknown> = {
      uid,
      displayName: safeName,
      attemptCount: Math.min(prevCount + 1, 100000),
      lastAttemptAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (safePhoto) {
      patch.photoURL = safePhoto;
    }
    await updateDoc(ref, patch);
  } catch (error) {
    // Best-effort logging so AccessDeniedPage alert stays unaffected
    console.warn('Gagal mencatat permintaan akses pengguna baru:', error);
  }
}

export async function approveAccessRequestRecord(
  adminUid: string,
  req: AccessRequest,
  options?: {
    hasExpiry?: boolean;
    expiresAtIso?: string | null;
    role?: UserRole;
    schoolLabel?: string;
    notes?: string;
  }
): Promise<void> {
  const normEmail = normalizeEmail(req.email);
  const accessId = emailToAccessId(normEmail);
  if (!normEmail || !accessId) {
    throw new Error('Email permintaan tidak valid.');
  }

  const hasExpiry = options?.hasExpiry ?? true;
  let expiryTs: Timestamp | null = null;
  if (hasExpiry) {
    let targetDate: Date;
    if (options?.expiresAtIso) {
      targetDate = new Date(options.expiresAtIso);
    } else {
      targetDate = new Date();
      targetDate.setFullYear(targetDate.getFullYear() + 1);
      targetDate.setHours(23, 59, 0, 0);
    }
    if (Number.isNaN(targetDate.getTime())) {
      throw new Error('Tanggal kedaluwarsa tidak valid.');
    }
    expiryTs = Timestamp.fromDate(targetDate);
  }

  const managedRef = doc(db, 'managedUsers', accessId);
  const requestRef = doc(db, 'accessRequests', accessId);
  const path = `managedUsers/${accessId}`;

  try {
    const existingManaged = await getDoc(managedRef);
    const batch = writeBatch(db);

    if (!existingManaged.exists()) {
      batch.set(managedRef, {
        accessId,
        email: normEmail,
        displayName: (req.displayName?.trim() || normEmail.split('@')[0] || 'Guru').slice(0, 120),
        role: options?.role === 'admin' ? 'admin' : 'guru',
        status: 'active',
        hasExpiry,
        expiresAt: expiryTs,
        schoolLabel: (options?.schoolLabel ?? '').trim().slice(0, 160),
        notes: (options?.notes ?? 'Disetujui dari permintaan masuk').trim().slice(0, 400),
        createdByUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(managedRef, {
        status: 'active',
        hasExpiry,
        expiresAt: expiryTs,
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(requestRef, {
      status: 'approved',
      reviewedByUid: adminUid,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function rejectAccessRequestRecord(
  adminUid: string,
  accessId: string
): Promise<void> {
  const path = `accessRequests/${accessId}`;
  try {
    await updateDoc(doc(db, 'accessRequests', accessId), {
      status: 'rejected',
      reviewedByUid: adminUid,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAccessRequestRecord(accessId: string): Promise<void> {
  const path = `accessRequests/${accessId}`;
  try {
    await deleteDoc(doc(db, 'accessRequests', accessId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface UsersBackupItem {
  email: string;
  displayName: string;
  role: UserRole;
  status: UserAccessStatus;
  hasExpiry: boolean;
  expiresAt: string | null;
  schoolLabel: string;
  notes: string;
}

export interface UsersBackupPayload {
  app: 'idRapor';
  schemaVersion: 1;
  exportedAt: string;
  exportedBy: string;
  totalUsers: number;
  users: UsersBackupItem[];
}

export function buildUsersBackupPayload(
  users: ManagedUser[],
  exportedByEmail: string
): UsersBackupPayload {
  const cleanUsers: UsersBackupItem[] = users.map((u) => ({
    email: normalizeEmail(u.email),
    displayName: u.displayName,
    role: u.role,
    status: u.status,
    hasExpiry: Boolean(u.hasExpiry),
    expiresAt: u.hasExpiry ? u.expiresAt : null,
    schoolLabel: u.schoolLabel || '',
    notes: u.notes || '',
  }));

  return {
    app: 'idRapor',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    exportedBy: normalizeEmail(exportedByEmail),
    totalUsers: cleanUsers.length,
    users: cleanUsers,
  };
}

export interface ParsedUsersBackupResult {
  validUsers: UpsertManagedUserInput[];
  invalidRows: Array<{ index: number; email: string; reason: string }>;
  skippedBootstrap: number;
}

export function parseManagedUsersBackupJson(rawText: string): ParsedUsersBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File bukan format JSON yang valid.');
  }

  let rawList: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    'users' in parsed &&
    Array.isArray((parsed as { users: unknown }).users)
  ) {
    rawList = (parsed as { users: unknown[] }).users;
  }

  if (!rawList) {
    throw new Error('Struktur JSON tidak sesuai. Pastikan berisi array atau properti "users".');
  }

  const deduped = new Map<string, UpsertManagedUserInput>();
  const invalidRows: Array<{ index: number; email: string; reason: string }> = [];
  let skippedBootstrap = 0;

  rawList.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') {
      invalidRows.push({ index: idx + 1, email: '-', reason: 'Baris bukan objek JSON.' });
      return;
    }

    const row = entry as Record<string, unknown>;
    const rawEmail = typeof row.email === 'string' ? row.email : '';
    const normEmail = normalizeEmail(rawEmail);

    if (!normEmail || normEmail.length < 3 || !normEmail.includes('@')) {
      invalidRows.push({
        index: idx + 1,
        email: rawEmail || '-',
        reason: 'Format email Google tidak valid.',
      });
      return;
    }

    if (normEmail === BOOTSTRAP_ADMIN_EMAIL) {
      skippedBootstrap++;
      return;
    }

    const accessId = emailToAccessId(normEmail);
    if (!accessId) {
      invalidRows.push({ index: idx + 1, email: normEmail, reason: 'ID email tidak valid.' });
      return;
    }

    const fallbackName = normEmail.split('@')[0] || 'Guru';
    const displayName = (
      typeof row.displayName === 'string' && row.displayName.trim()
        ? row.displayName.trim()
        : fallbackName
    ).slice(0, 120);

    const role: UserRole = row.role === 'admin' ? 'admin' : 'guru';
    const status: UserAccessStatus = row.status === 'suspended' ? 'suspended' : 'active';
    const hasExpiry = Boolean(row.hasExpiry);

    let expiresAtIso: string | null = null;
    if (hasExpiry) {
      const rawExp = typeof row.expiresAt === 'string' ? row.expiresAt.trim() : '';
      if (!rawExp) {
        invalidRows.push({
          index: idx + 1,
          email: normEmail,
          reason: 'hasExpiry aktif tetapi expiresAt kosong.',
        });
        return;
      }
      const d = new Date(rawExp);
      if (Number.isNaN(d.getTime())) {
        invalidRows.push({
          index: idx + 1,
          email: normEmail,
          reason: 'Format tanggal expiresAt tidak valid.',
        });
        return;
      }
      expiresAtIso = d.toISOString();
    }

    deduped.set(accessId, {
      email: normEmail,
      displayName,
      role,
      status,
      hasExpiry,
      expiresAtIso,
      schoolLabel: typeof row.schoolLabel === 'string' ? row.schoolLabel.trim().slice(0, 160) : '',
      notes: typeof row.notes === 'string' ? row.notes.trim().slice(0, 400) : '',
    });
  });

  return {
    validUsers: Array.from(deduped.values()),
    invalidRows,
    skippedBootstrap,
  };
}

export async function importManagedUsersBatch(
  adminUid: string,
  items: UpsertManagedUserInput[],
  mode: 'upsert' | 'skip-existing',
  existingAccessIds: Set<string>
): Promise<{ created: number; updated: number; skipped: number }> {
  let created = 0;
  let updated = 0;
  let skipped = 0;

  const CHUNK_SIZE = 350;
  for (let i = 0; i < items.length; i += CHUNK_SIZE) {
    const chunk = items.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    let opsInBatch = 0;

    for (const item of chunk) {
      const normEmail = normalizeEmail(item.email);
      const accessId = emailToAccessId(normEmail);
      if (!normEmail || !accessId || normEmail === BOOTSTRAP_ADMIN_EMAIL) {
        skipped++;
        continue;
      }

      const ref = doc(db, 'managedUsers', accessId);
      const expiryTs =
        item.hasExpiry && item.expiresAtIso
          ? Timestamp.fromDate(new Date(item.expiresAtIso))
          : null;

      if (existingAccessIds.has(accessId)) {
        if (mode === 'skip-existing') {
          skipped++;
          continue;
        }
        batch.update(ref, {
          displayName: item.displayName.trim().slice(0, 120),
          role: item.role === 'admin' ? 'admin' : 'guru',
          status: item.status === 'suspended' ? 'suspended' : 'active',
          hasExpiry: Boolean(item.hasExpiry),
          expiresAt: expiryTs,
          schoolLabel: (item.schoolLabel ?? '').trim().slice(0, 160),
          notes: (item.notes ?? '').trim().slice(0, 400),
          updatedAt: serverTimestamp(),
        });
        updated++;
        opsInBatch++;
      } else {
        batch.set(ref, {
          accessId,
          email: normEmail,
          displayName: item.displayName.trim().slice(0, 120),
          role: item.role === 'admin' ? 'admin' : 'guru',
          status: item.status === 'suspended' ? 'suspended' : 'active',
          hasExpiry: Boolean(item.hasExpiry),
          expiresAt: expiryTs,
          schoolLabel: (item.schoolLabel ?? '').trim().slice(0, 160),
          notes: (item.notes ?? '').trim().slice(0, 400),
          createdByUid: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        created++;
        opsInBatch++;
      }
    }

    if (opsInBatch > 0) {
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'managedUsers');
      }
    }
  }

  return { created, updated, skipped };
}

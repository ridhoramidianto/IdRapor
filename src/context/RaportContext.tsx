import {
  User,
  inMemoryPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { DEFAULT_SUBJECTS_BY_JENJANG, INITIAL_STATE } from '../data/defaultData';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';
import {
  AccessGateState,
  AccessRequest,
  ActiveSessionInfo,
  ExtracurricularMaster,
  FormativeCell,
  GradingWeights,
  Jenjang,
  KokurikulerConfig,
  ManagedUser,
  PrintPreferences,
  RaportState,
  SchoolData,
  Student,
  StudentExtraRecord,
  StudentKokurikulerEntry,
  StudentSummativeRecord,
  Subject,
  ThemeMode,
  UnitReportConfig,
  UserRole,
} from '../types/rapor';
import {
  SESSION_HEARTBEAT_MS,
  UpsertManagedUserInput,
  adminResetActiveSession,
  approveAccessRequestRecord,
  claimActiveSession,
  createManagedUserRecord,
  deleteAccessRequestRecord,
  deleteManagedUserRecord,
  emailToAccessId,
  ensureBootstrappedAdminDoc,
  heartbeatActiveSession,
  importManagedUsersBatch,
  isBootstrappedAdminEmail,
  isManagedUserExpired,
  parseAccessRequestDoc,
  parseActiveSessionDoc,
  parseManagedUserDoc,
  recordUnregisteredAccessRequest,
  rejectAccessRequestRecord,
  releaseActiveSessionIfOwned,
  updateManagedUserRecord,
} from '../utils/accessControl';
import { normalizeExtraPredikat, normalizeUnitReportConfig } from '../utils/calculations';
import {
  hydrateRaportStateFromD1,
  loadWorkspaceFromD1,
  saveWorkspaceToD1,
} from '../utils/d1Sync';
import {
  applyThemeToDocument,
  hasStoredThemeMode,
  isValidThemeMode,
  loadStoredThemeMode,
  saveStoredThemeMode,
} from '../utils/theme';

const STORAGE_KEY = 'e_rapor_merdeka_deep_learning_v1';

export type CloudSyncStatus = 'local' | 'connecting' | 'synced' | 'saving' | 'error';

interface RaportContextValue {
  state: RaportState;
  // Auth, Role & Access Control
  user: User | null;
  authReady: boolean;
  accessGate: AccessGateState;
  userRole: UserRole | null;
  currentManagedUser: ManagedUser | null;
  isBootstrappedAdmin: boolean;
  managedUsers: ManagedUser[];
  accessRequests: AccessRequest[];
  activeSessionsByAccessId: Record<string, ActiveSessionInfo>;
  cloudStatus: CloudSyncStatus;
  authError: string | null;
  signingIn: boolean;
  lastSyncedAt: Date | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
  refreshAccessStatus: () => Promise<void>;
  // Appearance & Settings
  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setThemeMode: (mode: ThemeMode) => void;
  createManagedUser: (input: UpsertManagedUserInput) => Promise<void>;
  updateManagedUser: (accessId: string, input: Omit<UpsertManagedUserInput, 'email'>) => Promise<void>;
  deleteManagedUser: (accessId: string) => Promise<void>;
  resetUserSession: (accessId: string) => Promise<void>;
  importManagedUsers: (
    items: UpsertManagedUserInput[],
    mode: 'upsert' | 'skip-existing'
  ) => Promise<{ created: number; updated: number; skipped: number }>;
  approveAccessRequest: (
    request: AccessRequest,
    options?: {
      hasExpiry?: boolean;
      expiresAtIso?: string | null;
      role?: UserRole;
      schoolLabel?: string;
      notes?: string;
    }
  ) => Promise<void>;
  rejectAccessRequest: (accessId: string) => Promise<void>;
  deleteAccessRequest: (accessId: string) => Promise<void>;
  // School & Presets
  updateSchool: (school: SchoolData) => void;
  applyJenjangPresetSubjects: (jenjang: Jenjang) => void;
  // Students
  addStudent: (student: Omit<Student, 'id'>) => void;
  updateStudent: (student: Student) => void;
  deleteStudent: (id: string) => void;
  // Subjects (Wajib)
  addSubject: (subject: Omit<Subject, 'id'>) => void;
  updateSubject: (subject: Subject) => void;
  deleteSubject: (id: string) => void;
  // Extracurriculars (Master)
  addExtracurricular: (extra: Omit<ExtracurricularMaster, 'id'>) => void;
  updateExtracurricular: (extra: ExtracurricularMaster) => void;
  deleteExtracurricular: (id: string) => void;
  // Summative
  updateWeights: (weights: GradingWeights) => void;
  updateSummativeUnitScore: (
    subjectId: string,
    studentId: string,
    unitId: string,
    field: 'uh' | 'tugas' | 'nilaiUnitManual',
    value: number | null,
    options?: { clearManual?: boolean; clearUhTugas?: boolean }
  ) => void;
  updateSummativeUnitBothScores: (
    subjectId: string,
    studentId: string,
    unitId: string,
    uh: number | null,
    tugas: number | null,
    options?: { clearManual?: boolean }
  ) => void;
  updateSummativeExamScore: (
    subjectId: string,
    studentId: string,
    field: 'uts' | 'uas',
    value: number | null
  ) => void;
  // Formative
  updateFormativeCell: (
    subjectId: string,
    studentId: string,
    tpId: string,
    patch: Partial<FormativeCell>
  ) => void;
  bulkSetFormativeColumn: (
    subjectId: string,
    tpId: string,
    field: 'kktp' | 'tampil',
    value: 0 | 1,
    studentIds?: string[]
  ) => void;
  // Student Extras
  upsertStudentExtra: (studentId: string, record: StudentExtraRecord) => void;
  removeStudentExtra: (studentId: string, extraId: string) => void;
  // Kokurikuler
  updateKokurikulerConfig: (config: KokurikulerConfig) => void;
  updateStudentKokurikuler: (
    studentId: string,
    dimensionId: string,
    entry: StudentKokurikulerEntry
  ) => void;
  // Print preferences
  updatePrintPreferences: (prefs: Partial<PrintPreferences>) => void;
  // Unit report periods & notes
  updateUnitReportConfig: (
    updater: UnitReportConfig | ((prev: UnitReportConfig) => UnitReportConfig)
  ) => void;
  // Backup & Reset
  importFullState: (nextState: RaportState) => void;
  resetToSample: () => void;
}

const RaportContext = createContext<RaportContextValue | null>(null);

function normalizeStudentExtrasMap(
  rawMap: Record<string, StudentExtraRecord[]> | undefined
): Record<string, StudentExtraRecord[]> {
  if (!rawMap) return {};
  const out: Record<string, StudentExtraRecord[]> = {};
  for (const [stuId, list] of Object.entries(rawMap)) {
    if (!Array.isArray(list)) continue;
    out[stuId] = list.map((rec) => ({
      ...rec,
      predikat: normalizeExtraPredikat(rec.predikat),
    }));
  }
  return out;
}

function mergeWithInitialState(parsed: Partial<RaportState>): RaportState {
  return {
    ...INITIAL_STATE,
    ...parsed,
    school: { ...INITIAL_STATE.school, ...(parsed.school ?? {}) },
    weights: { ...INITIAL_STATE.weights, ...(parsed.weights ?? {}) },
    studentExtras: parsed.studentExtras
      ? normalizeStudentExtrasMap(parsed.studentExtras)
      : INITIAL_STATE.studentExtras,
    printPreferences: {
      ...INITIAL_STATE.printPreferences,
      ...(parsed.printPreferences ?? {}),
      margins: {
        ...INITIAL_STATE.printPreferences.margins,
        ...(parsed.printPreferences?.margins ?? {}),
      },
    },
    kokurikulerConfig: {
      ...INITIAL_STATE.kokurikulerConfig,
      ...(parsed.kokurikulerConfig ?? {}),
    },
    unitReportConfig: normalizeUnitReportConfig(
      parsed.unitReportConfig,
      parsed.subjects ?? INITIAL_STATE.subjects
    ),
  };
}

function loadInitialState(): RaportState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<RaportState>;
    return mergeWithInitialState(parsed);
  } catch {
    return INITIAL_STATE;
  }
}

export function RaportProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<RaportState>(loadInitialState);
  const stateRef = useRef<RaportState>(state);
  stateRef.current = state;

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [accessGate, setAccessGate] = useState<AccessGateState>('loading');
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [currentManagedUser, setCurrentManagedUser] = useState<ManagedUser | null>(null);
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);
  const [activeSessionsByAccessId, setActiveSessionsByAccessId] = useState<
    Record<string, ActiveSessionInfo>
  >({});
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('local');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [themeMode, setThemeModeState] = useState<ThemeMode>(loadStoredThemeMode);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    applyThemeToDocument(loadStoredThemeMode())
  );
  const themeModeRef = useRef<ThemeMode>(themeMode);
  themeModeRef.current = themeMode;

  const signingInRef = useRef(false);
  const userRef = useRef<User | null>(null);
  userRef.current = user;
  const accessGateRef = useRef<AccessGateState>(accessGate);
  accessGateRef.current = accessGate;
  const recordedUnregisteredKeyRef = useRef<string | null>(null);

  const d1SaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const d1HydratingRef = useRef(false);

  if (fatalError) {
    throw fatalError;
  }

  const captureFirestoreFailure = useCallback(
    (error: unknown, operationType: OperationType, path: string | null) => {
      setCloudStatus('error');
      try {
        handleFirestoreError(error, operationType, path);
      } catch (wrapped) {
        setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
    []
  );

  const clearPendingD1Save = useCallback(() => {
    if (d1SaveTimerRef.current) {
      clearTimeout(d1SaveTimerRef.current);
      d1SaveTimerRef.current = null;
    }
  }, []);

  const updateStateAndRef = useCallback((updater: (prev: RaportState) => RaportState) => {
    setState((prev) => {
      const next = updater(prev);
      stateRef.current = next;
      return next;
    });
  }, []);

  const flushSaveToD1 = useCallback(async (uid: string, targetState: RaportState) => {
    setCloudStatus('saving');
    try {
      const res = await saveWorkspaceToD1(uid, targetState);
      if (res.ok) {
        setCloudStatus('synced');
        setLastSyncedAt(res.updatedAt ? new Date(res.updatedAt) : new Date());
      } else {
        setCloudStatus('error');
      }
    } catch {
      setCloudStatus('error');
    }
  }, []);

  // Persist local cache continuously
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [state]);

  // Apply theme mode & react live to OS color scheme changes when set to 'system'
  useEffect(() => {
    setResolvedTheme(applyThemeToDocument(themeMode));
    if (themeMode !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      setResolvedTheme(applyThemeToDocument('system'));
    };
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', handleChange);
      return () => media.removeEventListener('change', handleChange);
    }
    media.addListener(handleChange);
    return () => media.removeListener(handleChange);
  }, [themeMode]);

  const setThemeMode = useCallback((nextMode: ThemeMode) => {
    themeModeRef.current = nextMode;
    setThemeModeState(nextMode);
    saveStoredThemeMode(nextMode);
    setResolvedTheme(applyThemeToDocument(nextMode));

    const currentUser = userRef.current;
    if (currentUser && accessGateRef.current === 'granted') {
      const userDocRef = doc(db, 'users', currentUser.uid);
      void updateDoc(userDocRef, {
        themeMode: nextMode,
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Local preference is already persisted; ignore transient background sync error
      });
    }
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        clearPendingD1Save();
        setAccessGate('unauthenticated');
        setUserRole(null);
        setCurrentManagedUser(null);
        setManagedUsers([]);
        setAccessRequests([]);
        setActiveSessionsByAccessId({});
        recordedUnregisteredKeyRef.current = null;
        setCloudStatus('local');
        setLastSyncedAt(null);
      } else {
        setAccessGate('loading');
      }
    });
    return () => unsub();
  }, [clearPendingD1Save]);

  const evaluateAccessFromDoc = useCallback(
    async (
      uid: string,
      email: string,
      docData: ManagedUser | null,
      isCancelled?: () => boolean
    ) => {
      let resolvedRole: UserRole | null = null;
      let deniedGate: AccessGateState | null = null;

      if (isBootstrappedAdminEmail(email)) {
        setCurrentManagedUser(docData);
        resolvedRole = 'admin';
      } else if (!docData) {
        setCurrentManagedUser(null);
        deniedGate = 'unregistered';
      } else {
        setCurrentManagedUser(docData);
        if (docData.status === 'suspended') {
          deniedGate = 'suspended';
        } else if (isManagedUserExpired(docData)) {
          deniedGate = 'expired';
        } else {
          resolvedRole = docData.role;
        }
      }

      if (deniedGate || !resolvedRole) {
        clearPendingD1Save();
        setUserRole(null);
        setAccessGate(deniedGate ?? 'unregistered');
        return;
      }

      const accessId = emailToAccessId(email);
      try {
        const lockResult = await claimActiveSession(uid, email);
        if (isCancelled?.()) return;
        if (lockResult === 'conflict') {
          clearPendingD1Save();
          setUserRole(null);
          setAccessGate('session-conflict');
          return;
        }
        setUserRole(resolvedRole);
        setAccessGate('granted');
      } catch (error) {
        if (!isCancelled?.()) {
          captureFirestoreFailure(error, OperationType.WRITE, `activeSessions/${accessId}`);
        }
      }
    },
    [captureFirestoreFailure, clearPendingD1Save]
  );

  // Subscribe to caller's /managedUsers/{accessId} record in real-time
  useEffect(() => {
    if (!authReady || !user) return;
    if (!user.emailVerified || !user.email) {
      setAuthError('Email akun Google belum terverifikasi untuk akses cloud.');
      setAccessGate('unverified');
      setUserRole(null);
      setCloudStatus('error');
      return;
    }

    let cancelled = false;
    const email = user.email;
    const uid = user.uid;
    const accessId = emailToAccessId(email);
    const accessPath = `managedUsers/${accessId}`;
    const accessDocRef = doc(db, 'managedUsers', accessId);
    let unsubAccess: (() => void) | null = null;

    const initAccess = async () => {
      setAccessGate('loading');
      if (isBootstrappedAdminEmail(email)) {
        try {
          await ensureBootstrappedAdminDoc(uid, email, user.displayName);
        } catch (error) {
          if (!cancelled) captureFirestoreFailure(error, OperationType.WRITE, accessPath);
          return;
        }
      }

      if (cancelled) return;

      unsubAccess = onSnapshot(
        accessDocRef,
        (snap) => {
          if (cancelled) return;
          if (!snap.exists()) {
            void evaluateAccessFromDoc(uid, email, null, () => cancelled);
            return;
          }
          const parsed = parseManagedUserDoc(snap.id, snap.data() as Record<string, unknown>);
          void evaluateAccessFromDoc(uid, email, parsed, () => cancelled);
        },
        (error) => {
          if (!cancelled) captureFirestoreFailure(error, OperationType.GET, accessPath);
        }
      );
    };

    void initAccess();

    return () => {
      cancelled = true;
      if (unsubAccess) unsubAccess();
    };
  }, [authReady, user, captureFirestoreFailure, evaluateAccessFromDoc]);

  // Keep active device session lease alive with periodic heartbeat & release best-effort on page close
  useEffect(() => {
    if (!authReady || !user?.email || accessGate !== 'granted') return;
    const uid = user.uid;
    const email = user.email;

    const interval = setInterval(() => {
      void heartbeatActiveSession(uid, email);
    }, SESSION_HEARTBEAT_MS);

    const handlePageHide = () => {
      void releaseActiveSessionIfOwned(email);
    };
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      clearInterval(interval);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [authReady, user, accessGate]);

  // Real-time countdown enforcement: immediately revoke access if expiry passes mid-session
  useEffect(() => {
    if (
      accessGate !== 'granted' ||
      !currentManagedUser ||
      isBootstrappedAdminEmail(user?.email) ||
      !currentManagedUser.hasExpiry ||
      !currentManagedUser.expiresAt
    ) {
      return;
    }

    const expMs = new Date(currentManagedUser.expiresAt).getTime();
    const delay = expMs - Date.now();
    if (delay <= 0) {
      clearPendingD1Save();
      setUserRole(null);
      setAccessGate('expired');
      return;
    }

    const clampedDelay = Math.min(delay, 2147483640);
    const timer = setTimeout(() => {
      if (isManagedUserExpired(currentManagedUser)) {
        clearPendingD1Save();
        setUserRole(null);
        setAccessGate('expired');
      }
    }, clampedDelay);

    return () => clearTimeout(timer);
  }, [accessGate, currentManagedUser, user?.email, clearPendingD1Save]);

  // Automatically log unregistered verified Google login attempts so Admins can approve or reject them
  useEffect(() => {
    if (!authReady || !user?.email || !user.emailVerified) return;
    if (accessGate === 'granted') {
      recordedUnregisteredKeyRef.current = null;
      return;
    }
    if (accessGate !== 'unregistered') return;

    const attemptKey = `${user.uid}:${user.email.toLowerCase()}`;
    if (recordedUnregisteredKeyRef.current === attemptKey) return;
    recordedUnregisteredKeyRef.current = attemptKey;

    void recordUnregisteredAccessRequest(
      user.uid,
      user.email,
      user.displayName,
      user.photoURL
    );
  }, [authReady, user, accessGate]);

  // Subscribe to ALL /managedUsers, /accessRequests, and /activeSessions when current user is an active Admin
  useEffect(() => {
    if (!authReady || !user || accessGate !== 'granted' || userRole !== 'admin') {
      setManagedUsers([]);
      setAccessRequests([]);
      setActiveSessionsByAccessId({});
      return;
    }

    const usersPath = 'managedUsers';
    const unsubUsers = onSnapshot(
      collection(db, 'managedUsers'),
      (snap) => {
        const list: ManagedUser[] = [];
        snap.forEach((d) => {
          list.push(parseManagedUserDoc(d.id, d.data() as Record<string, unknown>));
        });
        list.sort((a, b) => {
          if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
          return a.displayName.localeCompare(b.displayName, 'id');
        });
        setManagedUsers(list);
      },
      (error) => {
        captureFirestoreFailure(error, OperationType.LIST, usersPath);
      }
    );

    const requestsPath = 'accessRequests';
    const unsubRequests = onSnapshot(
      collection(db, 'accessRequests'),
      (snap) => {
        const list: AccessRequest[] = [];
        snap.forEach((d) => {
          list.push(parseAccessRequestDoc(d.id, d.data() as Record<string, unknown>));
        });
        list.sort((a, b) => {
          const ta = a.lastAttemptAt ? new Date(a.lastAttemptAt).getTime() : 0;
          const tb = b.lastAttemptAt ? new Date(b.lastAttemptAt).getTime() : 0;
          return tb - ta;
        });
        setAccessRequests(list);
      },
      (error) => {
        captureFirestoreFailure(error, OperationType.LIST, requestsPath);
      }
    );

    const sessionsPath = 'activeSessions';
    const unsubSessions = onSnapshot(
      collection(db, 'activeSessions'),
      (snap) => {
        const nextMap: Record<string, ActiveSessionInfo> = {};
        snap.forEach((d) => {
          const parsed = parseActiveSessionDoc(d.id, d.data() as Record<string, unknown>);
          nextMap[parsed.accessId] = parsed;
        });
        setActiveSessionsByAccessId(nextMap);
      },
      (error) => {
        captureFirestoreFailure(error, OperationType.LIST, sessionsPath);
      }
    );

    return () => {
      unsubUsers();
      unsubRequests();
      unsubSessions();
    };
  }, [authReady, user, accessGate, userRole, captureFirestoreFailure]);

  // Bootstrap user profile on Firebase & load report workspace from Cloudflare D1 when accessGate === 'granted'
  useEffect(() => {
    if (!authReady || !user || accessGate !== 'granted') return;
    if (!user.emailVerified) {
      setAuthError('Email akun Google belum terverifikasi untuk akses cloud.');
      setCloudStatus('error');
      return;
    }

    let cancelled = false;
    const uid = user.uid;

    const bootstrapFromD1 = async () => {
      setCloudStatus('connecting');

      // 1. Ensure /users/{uid} profile exists/updated (Firebase)
      const userPath = `users/${uid}`;
      const userDocRef = doc(db, 'users', uid);
      try {
        const userSnap = await getDoc(userDocRef);
        const safeEmail = (user.email || '').slice(0, 160);
        const safeName = user.displayName ? user.displayName.slice(0, 120) : undefined;
        const safePhoto = user.photoURL ? user.photoURL.slice(0, 500) : undefined;

        if (!userSnap.exists()) {
          const profilePayload: Record<string, unknown> = {
            uid,
            email: safeEmail,
            themeMode: themeModeRef.current,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (safeName) profilePayload.displayName = safeName;
          if (safePhoto) profilePayload.photoURL = safePhoto;
          await setDoc(userDocRef, profilePayload);
        } else {
          const prevData = userSnap.data();
          const remoteTheme = isValidThemeMode(prevData.themeMode) ? prevData.themeMode : null;
          let targetTheme: ThemeMode | null = null;

          if (!hasStoredThemeMode() && remoteTheme) {
            themeModeRef.current = remoteTheme;
            setThemeModeState(remoteTheme);
            saveStoredThemeMode(remoteTheme);
            setResolvedTheme(applyThemeToDocument(remoteTheme));
          } else if (remoteTheme !== themeModeRef.current) {
            targetTheme = themeModeRef.current;
          }

          const changed =
            prevData.email !== safeEmail ||
            (safeName && prevData.displayName !== safeName) ||
            (safePhoto && prevData.photoURL !== safePhoto) ||
            targetTheme !== null;
          if (changed) {
            const patch: Record<string, unknown> = {
              email: safeEmail,
              updatedAt: serverTimestamp(),
            };
            if (safeName) patch.displayName = safeName;
            if (safePhoto) patch.photoURL = safePhoto;
            if (targetTheme) patch.themeMode = targetTheme;
            await updateDoc(userDocRef, patch);
          }
        }
      } catch (error) {
        if (!cancelled) captureFirestoreFailure(error, OperationType.WRITE, userPath);
        return;
      }

      if (cancelled) return;

      // 2. Load report workspace from Cloudflare D1
      try {
        const remote = await loadWorkspaceFromD1(uid);
        if (cancelled) return;

        if (remote.exists) {
          d1HydratingRef.current = true;
          updateStateAndRef((prev) => {
            const hydrated = hydrateRaportStateFromD1(remote, prev);
            return mergeWithInitialState(hydrated);
          });
          setTimeout(() => {
            d1HydratingRef.current = false;
          }, 0);
          setCloudStatus('synced');
          setLastSyncedAt(remote.updatedAt ? new Date(remote.updatedAt) : new Date());
        } else {
          await flushSaveToD1(uid, stateRef.current);
        }
      } catch {
        if (!cancelled) {
          setCloudStatus('error');
        }
      }
    };

    void bootstrapFromD1();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, accessGate, captureFirestoreFailure, updateStateAndRef, flushSaveToD1]);

  // Debounced auto-save to Cloudflare D1 whenever report state changes
  useEffect(() => {
    if (!authReady || !user || accessGate !== 'granted' || !user.emailVerified) return;
    if (d1HydratingRef.current) return;

    if (d1SaveTimerRef.current) {
      clearTimeout(d1SaveTimerRef.current);
    }

    setCloudStatus('saving');
    d1SaveTimerRef.current = setTimeout(() => {
      void flushSaveToD1(user.uid, stateRef.current);
    }, 800);

    return () => {
      if (d1SaveTimerRef.current) {
        clearTimeout(d1SaveTimerRef.current);
      }
    };
  }, [state, authReady, user, accessGate, flushSaveToD1]);

  const signInWithGoogle = async () => {
    if (signingInRef.current) return;
    signingInRef.current = true;
    setSigningIn(true);
    setAuthError(null);

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (firstError: unknown) {
      let error: unknown = firstError;
      let code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: string }).code)
          : '';

      if (
        code === 'auth/web-storage-unsupported' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await setPersistence(auth, inMemoryPersistence);
          await signInWithPopup(auth, googleProvider);
          return;
        } catch (retryError: unknown) {
          error = retryError;
          code =
            typeof error === 'object' && error !== null && 'code' in error
              ? String((error as { code: string }).code)
              : '';
        }
      }

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }

      console.error('Google Sign-In error:', error);

      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Popup login diblokir oleh browser. Izinkan jendela popup untuk situs ini lalu coba lagi.'
        );
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setAuthError(
          `Domain (${host || 'saat ini'}) belum diizinkan pada Firebase Authentication. Muat ulang halaman atau hubungi admin.`
        );
        return;
      }
      if (code === 'auth/operation-not-allowed') {
        setAuthError('Metode login Google belum diaktifkan pada proyek Firebase Authentication.');
        return;
      }
      if (code === 'auth/network-request-failed') {
        setAuthError(
          'Gagal terhubung ke server autentikasi Google. Periksa koneksi internet atau pemblokir iklan/tracker.'
        );
        return;
      }
      if (code === 'auth/user-disabled') {
        setAuthError('Akun Google ini sedang dinonaktifkan di Firebase Authentication.');
        return;
      }
      if (code === 'auth/too-many-requests') {
        setAuthError('Terlalu banyak percobaan masuk. Tunggu beberapa saat lalu coba lagi.');
        return;
      }
      if (
        code === 'auth/web-storage-unsupported' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        setAuthError(
          'Browser memblokir penyimpanan sesi atau cookie pihak ketiga di mode preview. Buka aplikasi di tab baru atau izinkan cookie pihak ketiga.'
        );
        return;
      }
      if (code === 'auth/internal-error') {
        setAuthError(
          'Kendala internal saat membuka jendela masuk Google (auth/internal-error). Pastikan popup & cookie pihak ketiga diizinkan, atau buka aplikasi di tab baru.'
        );
        return;
      }

      setAuthError(
        `Gagal masuk dengan akun Google${code ? ` (${code})` : ''}. Silakan coba lagi.`
      );
    } finally {
      signingInRef.current = false;
      setSigningIn(false);
    }
  };

  const signOutUser = async () => {
    clearPendingD1Save();
    try {
      if (accessGateRef.current === 'granted' && userRef.current?.email) {
        await releaseActiveSessionIfOwned(userRef.current.email);
      }
      await signOut(auth);
    } catch {
      setAuthError('Gagal keluar dari sesi Google.');
    }
  };

  const clearAuthError = () => setAuthError(null);

  const refreshAccessStatus = useCallback(async () => {
    const currentUser = userRef.current;
    if (!currentUser || !currentUser.email) return;
    const accessId = emailToAccessId(currentUser.email);
    const path = `managedUsers/${accessId}`;
    try {
      const snap = await getDoc(doc(db, 'managedUsers', accessId));
      if (!snap.exists()) {
        await evaluateAccessFromDoc(currentUser.uid, currentUser.email, null);
        return;
      }
      const parsed = parseManagedUserDoc(snap.id, snap.data() as Record<string, unknown>);
      await evaluateAccessFromDoc(currentUser.uid, currentUser.email, parsed);
    } catch (error) {
      captureFirestoreFailure(error, OperationType.GET, path);
    }
  }, [captureFirestoreFailure, evaluateAccessFromDoc]);

  const createManagedUser = async (input: UpsertManagedUserInput) => {
    const activeUid = userRef.current?.uid;
    if (!activeUid) throw new Error('Anda belum masuk.');
    await createManagedUserRecord(activeUid, input);
  };

  const updateManagedUser = async (
    accessId: string,
    input: Omit<UpsertManagedUserInput, 'email'>
  ) => {
    await updateManagedUserRecord(accessId, input);
  };

  const deleteManagedUser = async (accessId: string) => {
    await deleteManagedUserRecord(accessId);
  };

  const resetUserSession = async (accessId: string) => {
    await adminResetActiveSession(accessId);
  };

  const importManagedUsers = async (
    items: UpsertManagedUserInput[],
    mode: 'upsert' | 'skip-existing'
  ) => {
    const activeUid = userRef.current?.uid;
    if (!activeUid) throw new Error('Anda belum masuk.');
    const existingIds = new Set(managedUsers.map((u) => u.accessId));
    return importManagedUsersBatch(activeUid, items, mode, existingIds);
  };

  const approveAccessRequest = async (
    request: AccessRequest,
    options?: {
      hasExpiry?: boolean;
      expiresAtIso?: string | null;
      role?: UserRole;
      schoolLabel?: string;
      notes?: string;
    }
  ) => {
    const activeUid = userRef.current?.uid;
    if (!activeUid) throw new Error('Anda belum masuk.');
    await approveAccessRequestRecord(activeUid, request, options);
  };

  const rejectAccessRequest = async (accessId: string) => {
    const activeUid = userRef.current?.uid;
    if (!activeUid) throw new Error('Anda belum masuk.');
    await rejectAccessRequestRecord(activeUid, accessId);
  };

  const deleteAccessRequest = async (accessId: string) => {
    await deleteAccessRequestRecord(accessId);
  };

  const updateSchool = (school: SchoolData) => {
    updateStateAndRef((prev) => ({ ...prev, school }));
  };

  const applyJenjangPresetSubjects = (jenjang: Jenjang) => {
    const preset = DEFAULT_SUBJECTS_BY_JENJANG[jenjang].map((s) => ({
      ...s,
      units: s.units.map((u) => ({
        ...u,
        tps: u.tps.map((tp) => ({ ...tp })),
      })),
    }));
    updateStateAndRef((prev) => ({
      ...prev,
      subjects: preset,
    }));
  };

  const addStudent = (studentData: Omit<Student, 'id'>) => {
    const id = `stu-${Date.now()}`;
    const newStudent: Student = { ...studentData, id };
    updateStateAndRef((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
    }));
  };

  const updateStudent = (updated: Student) => {
    updateStateAndRef((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === updated.id ? updated : s)),
    }));
  };

  const deleteStudent = (id: string) => {
    updateStateAndRef((prev) => {
      const remainingStudents = prev.students
        .filter((s) => s.id !== id)
        .map((s, idx) => ({ ...s, no: idx + 1 }));
      return { ...prev, students: remainingStudents };
    });
  };

  const addSubject = (subjectData: Omit<Subject, 'id'>) => {
    const id = `subj-${Date.now()}`;
    const newSubj: Subject = { ...subjectData, id };
    updateStateAndRef((prev) => ({
      ...prev,
      subjects: [...prev.subjects, newSubj],
    }));
  };

  const updateSubject = (updated: Subject) => {
    updateStateAndRef((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === updated.id ? updated : s)),
    }));
  };

  const deleteSubject = (id: string) => {
    updateStateAndRef((prev) => {
      const remainingSubjects = prev.subjects
        .filter((s) => s.id !== id)
        .map((s, idx) => ({ ...s, urutan: idx + 1 }));
      return {
        ...prev,
        subjects: remainingSubjects,
      };
    });
  };

  const addExtracurricular = (extraData: Omit<ExtracurricularMaster, 'id'>) => {
    const id = `ext-${Date.now()}`;
    const newExtra: ExtracurricularMaster = { ...extraData, id };
    updateStateAndRef((prev) => ({
      ...prev,
      extracurriculars: [...prev.extracurriculars, newExtra],
    }));
  };

  const updateExtracurricular = (updated: ExtracurricularMaster) => {
    updateStateAndRef((prev) => ({
      ...prev,
      extracurriculars: prev.extracurriculars.map((e) => (e.id === updated.id ? updated : e)),
    }));
  };

  const deleteExtracurricular = (id: string) => {
    updateStateAndRef((prev) => {
      const nextStudentExtras: Record<string, StudentExtraRecord[]> = {};
      for (const [stuId, list] of Object.entries(prev.studentExtras)) {
        nextStudentExtras[stuId] = list.filter((r) => r.extraId !== id);
      }
      return {
        ...prev,
        extracurriculars: prev.extracurriculars.filter((e) => e.id !== id),
        studentExtras: nextStudentExtras,
      };
    });
  };

  const updateWeights = (weights: GradingWeights) => {
    updateStateAndRef((prev) => ({ ...prev, weights }));
  };

  const updateSummativeUnitScore = (
    subjectId: string,
    studentId: string,
    unitId: string,
    field: 'uh' | 'tugas' | 'nilaiUnitManual',
    value: number | null,
    options?: { clearManual?: boolean; clearUhTugas?: boolean }
  ) => {
    updateStateAndRef((prev) => {
      const subjectMap = prev.summative[subjectId] ?? {};
      const currentRec: StudentSummativeRecord = subjectMap[studentId] ?? {
        unitScores: {},
        uts: null,
        uas: null,
      };
      const currentUnit = currentRec.unitScores[unitId] ?? { uh: null, tugas: null };
      const nextUnit = {
        ...currentUnit,
        [field]: value,
      };
      if (options?.clearManual && field !== 'nilaiUnitManual') {
        nextUnit.nilaiUnitManual = null;
      }
      if (options?.clearUhTugas && field === 'nilaiUnitManual') {
        nextUnit.uh = null;
        nextUnit.tugas = null;
      }

      return {
        ...prev,
        summative: {
          ...prev.summative,
          [subjectId]: {
            ...subjectMap,
            [studentId]: {
              ...currentRec,
              unitScores: {
                ...currentRec.unitScores,
                [unitId]: nextUnit,
              },
            },
          },
        },
      };
    });
  };

  const updateSummativeUnitBothScores = (
    subjectId: string,
    studentId: string,
    unitId: string,
    uh: number | null,
    tugas: number | null,
    options?: { clearManual?: boolean }
  ) => {
    updateStateAndRef((prev) => {
      const subjectMap = prev.summative[subjectId] ?? {};
      const currentRec: StudentSummativeRecord = subjectMap[studentId] ?? {
        unitScores: {},
        uts: null,
        uas: null,
      };
      const currentUnit = currentRec.unitScores[unitId] ?? { uh: null, tugas: null };
      const nextUnit = {
        ...currentUnit,
        uh,
        tugas,
      };
      if (options?.clearManual) {
        nextUnit.nilaiUnitManual = null;
      }

      return {
        ...prev,
        summative: {
          ...prev.summative,
          [subjectId]: {
            ...subjectMap,
            [studentId]: {
              ...currentRec,
              unitScores: {
                ...currentRec.unitScores,
                [unitId]: nextUnit,
              },
            },
          },
        },
      };
    });
  };

  const updateSummativeExamScore = (
    subjectId: string,
    studentId: string,
    field: 'uts' | 'uas',
    value: number | null
  ) => {
    updateStateAndRef((prev) => {
      const subjectMap = prev.summative[subjectId] ?? {};
      const currentRec: StudentSummativeRecord = subjectMap[studentId] ?? {
        unitScores: {},
        uts: null,
        uas: null,
      };
      return {
        ...prev,
        summative: {
          ...prev.summative,
          [subjectId]: {
            ...subjectMap,
            [studentId]: {
              ...currentRec,
              [field]: value,
            },
          },
        },
      };
    });
  };

  const updateFormativeCell = (
    subjectId: string,
    studentId: string,
    tpId: string,
    patch: Partial<FormativeCell>
  ) => {
    updateStateAndRef((prev) => {
      const subjFormative = prev.formative[subjectId] ?? {};
      const stuFormative = subjFormative[studentId] ?? {};
      const currCell: FormativeCell = stuFormative[tpId] ?? { kktp: null, tampil: 1 };
      return {
        ...prev,
        formative: {
          ...prev.formative,
          [subjectId]: {
            ...subjFormative,
            [studentId]: {
              ...stuFormative,
              [tpId]: {
                ...currCell,
                ...patch,
              },
            },
          },
        },
      };
    });
  };

  const bulkSetFormativeColumn = (
    subjectId: string,
    tpId: string,
    field: 'kktp' | 'tampil',
    value: 0 | 1,
    studentIds?: string[]
  ) => {
    const allowedSet = studentIds ? new Set(studentIds) : null;
    updateStateAndRef((prev) => {
      const targetStudents = allowedSet
        ? prev.students.filter((stu) => allowedSet.has(stu.id))
        : prev.students;
      const subjFormative = { ...(prev.formative[subjectId] ?? {}) };
      for (const stu of targetStudents) {
        const stuFormative = { ...(subjFormative[stu.id] ?? {}) };
        const currCell: FormativeCell = stuFormative[tpId] ?? { kktp: null, tampil: 1 };
        stuFormative[tpId] = { ...currCell, [field]: value };
        subjFormative[stu.id] = stuFormative;
      }
      return {
        ...prev,
        formative: {
          ...prev.formative,
          [subjectId]: subjFormative,
        },
      };
    });
  };

  const upsertStudentExtra = (studentId: string, record: StudentExtraRecord) => {
    updateStateAndRef((prev) => {
      const existing = prev.studentExtras[studentId] ?? [];
      const found = existing.some((r) => r.extraId === record.extraId);
      const updatedList = found
        ? existing.map((r) => (r.extraId === record.extraId ? record : r))
        : [...existing, record];
      return {
        ...prev,
        studentExtras: {
          ...prev.studentExtras,
          [studentId]: updatedList,
        },
      };
    });
  };

  const removeStudentExtra = (studentId: string, extraId: string) => {
    updateStateAndRef((prev) => {
      const existing = prev.studentExtras[studentId] ?? [];
      return {
        ...prev,
        studentExtras: {
          ...prev.studentExtras,
          [studentId]: existing.filter((r) => r.extraId !== extraId),
        },
      };
    });
  };

  const updateKokurikulerConfig = (config: KokurikulerConfig) => {
    updateStateAndRef((prev) => ({ ...prev, kokurikulerConfig: config }));
  };

  const updateStudentKokurikuler = (
    studentId: string,
    dimensionId: string,
    entry: StudentKokurikulerEntry
  ) => {
    updateStateAndRef((prev) => {
      const stuMap = prev.studentKokurikuler[studentId] ?? {};
      return {
        ...prev,
        studentKokurikuler: {
          ...prev.studentKokurikuler,
          [studentId]: {
            ...stuMap,
            [dimensionId]: entry,
          },
        },
      };
    });
  };

  const updatePrintPreferences = (prefs: Partial<PrintPreferences>) => {
    updateStateAndRef((prev) => ({
      ...prev,
      printPreferences: {
        ...prev.printPreferences,
        ...prefs,
      },
    }));
  };

  const updateUnitReportConfig = (
    updater: UnitReportConfig | ((prev: UnitReportConfig) => UnitReportConfig)
  ) => {
    updateStateAndRef((prev) => {
      const current = normalizeUnitReportConfig(prev.unitReportConfig, prev.subjects);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return {
        ...prev,
        unitReportConfig: next,
      };
    });
  };

  const replaceAllCloudData = useCallback(
    async (nextState: RaportState) => {
      const currentUser = userRef.current;
      if (!currentUser) return;
      clearPendingD1Save();
      await flushSaveToD1(currentUser.uid, nextState);
    },
    [clearPendingD1Save, flushSaveToD1]
  );

  const importFullState = (nextState: RaportState) => {
    const merged = mergeWithInitialState(nextState);
    updateStateAndRef(() => merged);
    void replaceAllCloudData(merged);
  };

  const resetToSample = () => {
    updateStateAndRef(() => INITIAL_STATE);
    void replaceAllCloudData(INITIAL_STATE);
  };

  return (
    <RaportContext.Provider
      value={{
        state,
        user,
        authReady,
        accessGate,
        userRole,
        currentManagedUser,
        isBootstrappedAdmin: isBootstrappedAdminEmail(user?.email),
        managedUsers,
        accessRequests,
        activeSessionsByAccessId,
        cloudStatus,
        authError,
        signingIn,
        lastSyncedAt,
        signInWithGoogle,
        signOutUser,
        clearAuthError,
        refreshAccessStatus,
        themeMode,
        resolvedTheme,
        setThemeMode,
        createManagedUser,
        updateManagedUser,
        deleteManagedUser,
        resetUserSession,
        importManagedUsers,
        approveAccessRequest,
        rejectAccessRequest,
        deleteAccessRequest,
        updateSchool,
        applyJenjangPresetSubjects,
        addStudent,
        updateStudent,
        deleteStudent,
        addSubject,
        updateSubject,
        deleteSubject,
        addExtracurricular,
        updateExtracurricular,
        deleteExtracurricular,
        updateWeights,
        updateSummativeUnitScore,
        updateSummativeUnitBothScores,
        updateSummativeExamScore,
        updateFormativeCell,
        bulkSetFormativeColumn,
        upsertStudentExtra,
        removeStudentExtra,
        updateKokurikulerConfig,
        updateStudentKokurikuler,
        updatePrintPreferences,
        updateUnitReportConfig,
        importFullState,
        resetToSample,
      }}
    >
      {children}
    </RaportContext.Provider>
  );
}

export function useRaport(): RaportContextValue {
  const ctx = useContext(RaportContext);
  if (!ctx) throw new Error('useRaport must be used inside RaportProvider');
  return ctx;
}
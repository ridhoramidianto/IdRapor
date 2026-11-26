import {
  Ban,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileJson,
  LogIn,
  LogOut,
  MailWarning,
  MonitorOff,
  Plus,
  Search,
  Shield,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRaport } from '../context/RaportContext';
import { AccessRequest, AccessRequestStatus, ManagedUser, UserAccessStatus, UserRole } from '../types/rapor';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  ParsedUsersBackupResult,
  buildUsersBackupPayload,
  emailToAccessId,
  formatIndonesianDateTime,
  isManagedUserExpired,
  isSessionOnline,
  parseManagedUsersBackupJson,
} from '../utils/accessControl';

interface AdminDashboardPageProps {
  onSwitchToGuruWorkspace: () => void;
}

interface UserFormState {
  email: string;
  displayName: string;
  role: UserRole;
  status: UserAccessStatus;
  hasExpiry: boolean;
  expiryDate: string;
  expiryTime: string;
  schoolLabel: string;
  notes: string;
}

function toDateInputValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toTimeInputValue(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function addMonthsToDateStr(months: number): { date: string; time: string } {
  const target = new Date();
  target.setMonth(target.getMonth() + months);
  return { date: toDateInputValue(target), time: '23:59' };
}

function buildEmptyForm(): UserFormState {
  const oneYearLater = addMonthsToDateStr(12);
  return {
    email: '',
    displayName: '',
    role: 'guru',
    status: 'active',
    hasExpiry: true,
    expiryDate: oneYearLater.date,
    expiryTime: oneYearLater.time,
    schoolLabel: '',
    notes: '',
  };
}

export function AdminDashboardPage({ onSwitchToGuruWorkspace }: AdminDashboardPageProps) {
  const {
    user,
    managedUsers,
    accessRequests,
    activeSessionsByAccessId,
    createManagedUser,
    updateManagedUser,
    deleteManagedUser,
    resetUserSession,
    importManagedUsers,
    approveAccessRequest,
    rejectAccessRequest,
    deleteAccessRequest,
  } = useRaport();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'online' | 'offline' | 'expired' | 'suspended'
  >('all');
  const [requestTab, setRequestTab] = useState<AccessRequestStatus>('pending');
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const importFileRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<{
    fileName: string;
    parsed: ParsedUsersBackupResult;
  } | null>(null);
  const [importMode, setImportMode] = useState<'upsert' | 'skip-existing'>('upsert');
  const [importing, setImporting] = useState(false);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingAccessId, setEditingAccessId] = useState<string | null>(null);
  const [form, setForm] = useState<UserFormState>(buildEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 5000);
  };

  const existingAccessIdSet = useMemo(
    () => new Set(managedUsers.map((u) => u.accessId)),
    [managedUsers]
  );

  const stats = useMemo(() => {
    let activeGuru = 0;
    let expiredCount = 0;
    let suspendedCount = 0;
    let adminCount = 0;
    let onlineCount = 0;

    for (const u of managedUsers) {
      if (u.role === 'admin') adminCount++;
      if (u.status === 'suspended') {
        suspendedCount++;
      } else if (isManagedUserExpired(u, nowMs)) {
        expiredCount++;
      } else if (u.role === 'guru') {
        activeGuru++;
      }
      if (isSessionOnline(activeSessionsByAccessId[u.accessId], nowMs)) {
        onlineCount++;
      }
    }

    return {
      total: managedUsers.length,
      adminCount,
      activeGuru,
      expiredCount,
      suspendedCount,
      onlineCount,
    };
  }, [managedUsers, activeSessionsByAccessId, nowMs]);

  const requestCounts = useMemo(() => {
    let pending = 0;
    let rejected = 0;
    let approved = 0;
    for (const r of accessRequests) {
      if (r.status === 'approved') approved++;
      else if (r.status === 'rejected') rejected++;
      else pending++;
    }
    return { pending, rejected, approved, total: accessRequests.length };
  }, [accessRequests]);

  const visibleRequests = useMemo(
    () => accessRequests.filter((r) => r.status === requestTab),
    [accessRequests, requestTab]
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return managedUsers.filter((u) => {
      if (q) {
        const match =
          u.displayName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.schoolLabel.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (roleFilter !== 'all' && u.role !== roleFilter) return false;

      const expired = isManagedUserExpired(u, nowMs);
      const online = isSessionOnline(activeSessionsByAccessId[u.accessId], nowMs);
      if (statusFilter === 'active' && (u.status !== 'active' || expired)) return false;
      if (statusFilter === 'online' && !online) return false;
      if (statusFilter === 'offline' && online) return false;
      if (statusFilter === 'expired' && !(u.status === 'active' && expired)) return false;
      if (statusFilter === 'suspended' && u.status !== 'suspended') return false;

      return true;
    });
  }, [managedUsers, activeSessionsByAccessId, searchQuery, roleFilter, statusFilter, nowMs]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingAccessId(null);
    setForm(buildEmptyForm());
    setFormError(null);
  };

  const openEditModal = (u: ManagedUser) => {
    setModalMode('edit');
    setEditingAccessId(u.accessId);
    let expiryDate = addMonthsToDateStr(12).date;
    let expiryTime = '23:59';
    if (u.expiresAt) {
      const d = new Date(u.expiresAt);
      if (!Number.isNaN(d.getTime())) {
        expiryDate = toDateInputValue(d);
        expiryTime = toTimeInputValue(d);
      }
    }
    setForm({
      email: u.email,
      displayName: u.displayName,
      role: u.role,
      status: u.status,
      hasExpiry: u.hasExpiry,
      expiryDate,
      expiryTime,
      schoolLabel: u.schoolLabel,
      notes: u.notes,
    });
    setFormError(null);
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingAccessId(null);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    let expiresAtIso: string | null = null;
    if (form.hasExpiry) {
      if (!form.expiryDate) {
        setFormError('Pilih tanggal kedaluwarsa terlebih dahulu.');
        return;
      }
      const timeStr = form.expiryTime || '23:59';
      const localDateTime = new Date(`${form.expiryDate}T${timeStr}:00`);
      if (Number.isNaN(localDateTime.getTime())) {
        setFormError('Format tanggal atau jam kedaluwarsa tidak valid.');
        return;
      }
      expiresAtIso = localDateTime.toISOString();
    }

    setSubmitting(true);
    try {
      if (modalMode === 'create') {
        await createManagedUser({
          email: form.email,
          displayName: form.displayName,
          role: form.role,
          status: form.status,
          hasExpiry: form.hasExpiry,
          expiresAtIso,
          schoolLabel: form.schoolLabel,
          notes: form.notes,
        });
        showNotice(`Pengguna ${form.email.trim().toLowerCase()} berhasil ditambahkan ke Firebase.`);
      } else if (modalMode === 'edit' && editingAccessId) {
        await updateManagedUser(editingAccessId, {
          displayName: form.displayName,
          role: form.role,
          status: form.status,
          hasExpiry: form.hasExpiry,
          expiresAtIso,
          schoolLabel: form.schoolLabel,
          notes: form.notes,
        });
        showNotice(`Data akses ${form.displayName} berhasil diperbarui.`);
      }
      closeModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data pengguna.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (u: ManagedUser) => {
    if (u.email === BOOTSTRAP_ADMIN_EMAIL) return;
    const nextStatus: UserAccessStatus = u.status === 'active' ? 'suspended' : 'active';
    try {
      await updateManagedUser(u.accessId, {
        displayName: u.displayName,
        role: u.role,
        status: nextStatus,
        hasExpiry: u.hasExpiry,
        expiresAtIso: u.expiresAt,
        schoolLabel: u.schoolLabel,
        notes: u.notes,
      });
      showNotice(
        `Status ${u.displayName} diubah menjadi ${
          nextStatus === 'active' ? 'Aktif' : 'Dinonaktifkan'
        }.`
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal mengubah status pengguna.');
    }
  };

  const handleConfirmDelete = async (u: ManagedUser) => {
    if (u.email === BOOTSTRAP_ADMIN_EMAIL) return;
    try {
      await deleteManagedUser(u.accessId);
      setConfirmDeleteId(null);
      showNotice(`Pengguna ${u.email} berhasil dihapus.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal menghapus pengguna.');
    }
  };

  const handleResetSession = async (u: ManagedUser) => {
    try {
      await resetUserSession(u.accessId);
      showNotice(`Sesi perangkat untuk ${u.email} berhasil direset. Pengguna dapat masuk kembali dari perangkat baru.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal mereset sesi pengguna.');
    }
  };

  const handleApproveRequest = async (req: AccessRequest) => {
    setBusyRequestId(req.accessId);
    try {
      await approveAccessRequest(req);
      showNotice(
        `Akses untuk ${req.email} disetujui (Guru Aktif 1 tahun). Gunakan tombol Edit di tabel pengguna jika ingin mengubah masa berlaku.`
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal menyetujui permintaan akses.');
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleRejectRequest = async (req: AccessRequest) => {
    setBusyRequestId(req.accessId);
    try {
      await rejectAccessRequest(req.accessId);
      showNotice(`Permintaan akses dari ${req.email} ditolak.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal menolak permintaan akses.');
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleDeleteRequest = async (req: AccessRequest) => {
    setBusyRequestId(req.accessId);
    try {
      await deleteAccessRequest(req.accessId);
      showNotice(`Riwayat permintaan ${req.email} berhasil dihapus.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal menghapus riwayat permintaan.');
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleDownloadUsersJson = () => {
    const payload = buildUsersBackupPayload(managedUsers, user?.email ?? '');
    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const today = toDateInputValue(new Date());
    const a = document.createElement('a');
    a.href = url;
    a.download = `idrapor-users-backup-${today}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotice(`Berhasil mencadangkan ${payload.totalUsers} data pengguna ke file JSON.`);
  };

  const handleSelectImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseManagedUsersBackupJson(text);
      if (parsed.validUsers.length === 0 && parsed.invalidRows.length === 0) {
        showNotice('File JSON tidak berisi data pengguna yang dapat diimpor.');
        return;
      }
      setImportMode('upsert');
      setImportPreview({ fileName: file.name, parsed });
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal membaca file JSON pengguna.');
    }
  };

  const handleConfirmImportUsers = async () => {
    if (!importPreview || importPreview.parsed.validUsers.length === 0) return;
    setImporting(true);
    try {
      const result = await importManagedUsers(importPreview.parsed.validUsers, importMode);
      setImportPreview(null);
      showNotice(
        `Import JSON selesai: ${result.created} pengguna ditambahkan, ${result.updated} diperbarui, ${result.skipped} dilewati.`
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Gagal mengimpor data pengguna ke Firebase.');
    } finally {
      setImporting(false);
    }
  };

  const getExpiryBadge = (u: ManagedUser) => {
    if (u.status === 'suspended') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-[#E9EAEA] bg-[#E9EAEA]/45 px-2 py-0.5 text-xs font-medium text-[#3D4343]">
          <Ban className="h-3 w-3" />
          <span>Dinonaktifkan</span>
        </span>
      );
    }
    if (!u.hasExpiry || !u.expiresAt) {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-[#3B5FB1]/45 bg-[#CFDEFF] px-2 py-0.5 text-xs font-medium text-[#264790]">
          <CheckCircle2 className="h-3 w-3" />
          <span>Aktif Permanen</span>
        </span>
      );
    }
    const expired = isManagedUserExpired(u);
    if (expired) {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-[#e42d35]/35 bg-[#fce8e8] px-2 py-0.5 text-xs font-semibold text-[#D1000A]">
          <Clock className="h-3 w-3 text-[#e42d35]" />
          <span>Kedaluwarsa (Ditolak)</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[#3B5FB1]/45 bg-[#CFDEFF] px-2 py-0.5 text-xs font-medium text-[#264790]">
        <CheckCircle2 className="h-3 w-3" />
        <span>Aktif</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-lg border border-[#3B5FB1]/50 bg-[#CFDEFF] px-4 py-3 text-sm font-medium text-[#264790]">
          {notice}
        </div>
      )}

      {/* Admin Hero Header */}
      <div className="rounded-xl border border-[#E9EAEA] bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md border border-[#e42d35]/30 bg-[#fce8e8] px-2.5 py-0.5 text-xs font-semibold text-[#D1000A]">
              <Shield className="h-3.5 w-3.5 text-[#e42d35]" />
              <span>Dashboard Administrator · Firebase Access Control</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#141616]">
              Manajemen Akses & Masa Berlaku Pengguna
            </h1>
            <p className="mt-1 text-sm text-[#3D4343]">
              Kelola akun Admin & Guru, atur tanggal kedaluwarsa akses (expired), dan sinkronkan aturan akses langsung ke Cloud Firestore.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={importFileRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleSelectImportFile(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleDownloadUsersJson}
              title="Download semua data pengguna dalam format JSON"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E9EAEA] bg-white px-3.5 text-sm font-medium text-[#141616] hover:bg-[#E9EAEA]/45 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4 text-[#264790]" />
              <span>Cadangkan User</span>
            </button>
            <button
              type="button"
              onClick={() => importFileRef.current?.click()}
              title="Impor daftar pengguna dari file backup JSON"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E9EAEA] bg-white px-3.5 text-sm font-medium text-[#141616] hover:bg-[#E9EAEA]/45 whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4 text-[#264790]" />
              <span>Import Data User</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToGuruWorkspace}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E9EAEA] bg-white px-4 text-sm font-medium text-[#141616] hover:bg-[#E9EAEA]/45 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-4 w-4 text-[#3D4343]" />
              <span>Buka Dashboard Guru</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#264790] px-4 text-sm font-semibold text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Pengguna</span>
            </button>
          </div>
        </div>

        {/* 5 Summary Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E9EAEA] pt-5 sm:grid-cols-5">
          <div>
            <div className="text-xs text-[#3D4343]">Total Akun Terdaftar</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-[#141616]">
              {stats.total}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#3D4343]">Sedang Online</div>
            <div className="mt-1 flex items-center gap-2 font-mono-num text-2xl font-semibold text-[#15803D]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
              <span>{stats.onlineCount}</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-[#3D4343]">Guru Aktif</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-[#264790]">
              {stats.activeGuru}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#3D4343]">Kedaluwarsa / Nonaktif</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-[#e42d35]">
              {stats.expiredCount}
              <span className="text-sm font-normal text-[#3D4343]"> / {stats.suspendedCount} Nonaktif</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-[#3D4343]">Permintaan Masuk</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-[#264790]">
              {requestCounts.pending}
              <span className="ml-1.5 text-xs font-normal text-[#3D4343]">menunggu</span>
            </div>
          </div>
        </div>
      </div>

      {/* Incoming Unregistered Login Requests */}
      <div className="rounded-xl border border-[#E9EAEA] bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#E9EAEA] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3B5FB1]/30 bg-[#CFDEFF] text-[#264790]">
              <MailWarning className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-[#141616]">
                  Permintaan Akses Masuk (Belum Terdaftar)
                </h2>
                {requestCounts.pending > 0 && (
                  <span className="inline-flex items-center rounded-md border border-[#e42d35]/30 bg-[#fce8e8] px-2 py-0.5 font-mono-num text-xs font-semibold text-[#D1000A]">
                    {requestCounts.pending} Baru
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#3D4343]">
                Setiap akun Google yang belum terdaftar dan mencoba login akan otomatis tercatat di sini untuk Anda setujui atau tolak.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'pending', label: 'Menunggu', count: requestCounts.pending },
                { id: 'rejected', label: 'Ditolak', count: requestCounts.rejected },
                { id: 'approved', label: 'Disetujui', count: requestCounts.approved },
              ] as const
            ).map((tab) => {
              const active = requestTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRequestTab(tab.id)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#264790] bg-[#264790] text-white'
                      : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/45'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono-num text-[11px] ${
                      active ? 'text-white/90' : 'text-[#3D4343]/75'
                    }`}
                  >
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {visibleRequests.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-[#3D4343]">
            {requestTab === 'pending'
              ? 'Belum ada email belum terdaftar yang mencoba masuk saat ini.'
              : requestTab === 'rejected'
                ? 'Belum ada permintaan akses yang ditolak.'
                : 'Belum ada riwayat permintaan akses yang disetujui.'}
          </div>
        ) : (
          <div className="divide-y divide-[#E9EAEA]/70">
            {visibleRequests.map((req) => {
              const isBusy = busyRequestId === req.accessId;
              const initials = req.displayName
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() ?? '')
                .join('');

              return (
                <div
                  key={req.accessId}
                  className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-[#E9EAEA]/30"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {req.photoURL ? (
                      <img
                        src={req.photoURL}
                        alt={req.displayName}
                        referrerPolicy="no-referrer"
                        className="h-9 w-9 shrink-0 rounded-lg border border-[#E9EAEA] object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/50 text-xs font-bold text-[#264790]">
                        {initials || 'G'}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-[#141616] truncate">
                          {req.displayName}
                        </span>
                        {req.status === 'pending' && (
                          <span className="inline-flex items-center rounded-md border border-[#3B5FB1]/40 bg-[#CFDEFF] px-2 py-0.5 text-[11px] font-medium text-[#264790]">
                            Menunggu Persetujuan
                          </span>
                        )}
                        {req.status === 'rejected' && (
                          <span className="inline-flex items-center rounded-md border border-[#e42d35]/35 bg-[#fce8e8] px-2 py-0.5 text-[11px] font-semibold text-[#D1000A]">
                            Ditolak
                          </span>
                        )}
                        {req.status === 'approved' && (
                          <span className="inline-flex items-center rounded-md border border-[#3B5FB1]/40 bg-[#CFDEFF] px-2 py-0.5 text-[11px] font-medium text-[#264790]">
                            Disetujui
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#3D4343]">
                        <span className="font-mono-num font-medium text-[#141616]">{req.email}</span>
                        <span>Percobaan login: {req.attemptCount}x</span>
                        {req.lastAttemptAt && (
                          <span>Terakhir: {formatIndonesianDateTime(req.lastAttemptAt)}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 sm:justify-end">
                    {req.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleApproveRequest(req)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#264790] px-3 text-xs font-semibold text-white hover:bg-[#3B5FB1] disabled:opacity-60"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{isBusy ? 'Memproses...' : 'Setujui'}</span>
                      </button>
                    )}

                    {req.status === 'pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRejectRequest(req)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e42d35]/40 bg-white px-3 text-xs font-semibold text-[#D1000A] hover:bg-[#fce8e8] disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Tolak</span>
                      </button>
                    )}

                    {req.status !== 'pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeleteRequest(req)}
                        title="Hapus riwayat permintaan"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E9EAEA] bg-white text-[#3D4343]/75 hover:border-[#e42d35]/40 hover:bg-[#fce8e8] hover:text-[#e42d35] disabled:opacity-60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-[#E9EAEA] bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative min-w-[240px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3D4343]/60" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, email Google, atau sekolah..."
                className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white pl-9 pr-3 text-sm text-[#141616] placeholder:text-[#3D4343]/50 focus:border-[#264790] focus:outline-none"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
              aria-label="Filter peran pengguna"
              className="h-9 rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
            >
              <option value="all">Semua Peran</option>
              <option value="guru">Guru</option>
              <option value="admin">Admin</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as 'all' | 'active' | 'online' | 'offline' | 'expired' | 'suspended'
                )
              }
              aria-label="Filter status akses"
              className="h-9 rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="online">Sedang Online</option>
              <option value="offline">Offline</option>
              <option value="active">Akses Aktif</option>
              <option value="expired">Kedaluwarsa (Expired)</option>
              <option value="suspended">Dinonaktifkan</option>
            </select>
          </div>

          <div className="text-xs text-[#3D4343]">
            Admin login: <strong className="text-[#141616]">{user?.email}</strong>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-xl border border-[#E9EAEA] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E9EAEA] bg-[#E9EAEA]/45 text-xs font-semibold text-[#3D4343]">
                <th className="px-4 py-3">Pengguna & Status Online</th>
                <th className="px-4 py-3 w-24">Peran</th>
                <th className="px-4 py-3">Sekolah / Keterangan</th>
                <th className="px-4 py-3 w-64">Terakhir Login & Logout</th>
                <th className="px-4 py-3 w-56">Masa Berlaku & Akses</th>
                <th className="px-4 py-3 text-right w-48">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9EAEA]/70">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#3D4343]">
                    Belum ada pengguna yang cocok dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isMainAdmin = u.email === BOOTSTRAP_ADMIN_EMAIL;
                  const expired = isManagedUserExpired(u, nowMs);
                  const session = activeSessionsByAccessId[u.accessId];
                  const online = isSessionOnline(session, nowMs);
                  return (
                    <tr key={u.accessId} className="hover:bg-[#E9EAEA]/45">
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#141616]">{u.displayName}</span>
                          {online ? (
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#16A34A]/35 bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                              <span>Online</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E9EAEA] bg-[#E9EAEA]/55 px-2 py-0.5 text-[11px] font-medium text-[#3D4343]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#3D4343]/45" />
                              <span>Offline</span>
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 font-mono-num text-xs text-[#3D4343]">{u.email}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        {u.role === 'admin' ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#e42d35]/30 bg-[#fce8e8] px-2 py-0.5 text-xs font-semibold text-[#D1000A]">
                            <Shield className="h-3 w-3 text-[#e42d35]" />
                            <span>Admin</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#3B5FB1]/40 bg-[#CFDEFF] px-2 py-0.5 text-xs font-medium text-[#264790]">
                            <Users className="h-3 w-3" />
                            <span>Guru</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#3D4343]">
                        <div className="font-medium text-[#141616]">{u.schoolLabel || '-'}</div>
                        {u.notes && <div className="mt-0.5 text-[#3D4343]/80 line-clamp-1">{u.notes}</div>}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-[#141616]">
                            <LogIn className="h-3.5 w-3.5 shrink-0 text-[#264790]" />
                            <span className="text-[#3D4343]">Login:</span>
                            <span className="font-medium">
                              {session?.lastLoginAt
                                ? formatIndonesianDateTime(session.lastLoginAt)
                                : 'Belum ada'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[#3D4343]">
                            <LogOut className="h-3.5 w-3.5 shrink-0 text-[#3D4343]/70" />
                            <span>Logout:</span>
                            <span className={online ? 'font-medium text-[#15803D]' : 'text-[#141616]'}>
                              {online
                                ? 'Sedang aktif'
                                : session?.lastLogoutAt
                                  ? formatIndonesianDateTime(session.lastLogoutAt)
                                  : session?.expiresAt
                                    ? `Sesi berakhir (${formatIndonesianDateTime(session.expiresAt)})`
                                    : 'Belum ada'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="space-y-1.5">
                          <div>{getExpiryBadge(u)}</div>
                          <div className="flex items-center gap-1.5 text-xs">
                            <CalendarClock
                              className={`h-3.5 w-3.5 shrink-0 ${
                                expired ? 'text-[#e42d35]' : 'text-[#3D4343]/60'
                              }`}
                            />
                            <span
                              className={
                                expired ? 'font-semibold text-[#D1000A]' : 'text-[#141616]'
                              }
                            >
                              {u.hasExpiry ? formatIndonesianDateTime(u.expiresAt) : 'Tanpa Batas Waktu'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            title="Edit & atur masa berlaku"
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E9EAEA] bg-white px-2.5 text-xs font-medium text-[#141616] hover:bg-[#E9EAEA]/45"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleResetSession(u)}
                            title="Reset kunci sesi perangkat aktif"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E9EAEA] bg-white text-[#3D4343] hover:border-[#3B5FB1]/50 hover:bg-[#CFDEFF] hover:text-[#264790]"
                          >
                            <MonitorOff className="h-3.5 w-3.5" />
                          </button>

                          {!isMainAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleToggleStatus(u)}
                                title={
                                  u.status === 'active'
                                    ? 'Nonaktifkan akses'
                                    : 'Aktifkan akses kembali'
                                }
                                className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-xs ${
                                  u.status === 'active'
                                    ? 'border-[#E9EAEA] bg-white text-[#3D4343] hover:border-[#e42d35]/40 hover:bg-[#fce8e8] hover:text-[#D1000A]'
                                    : 'border-[#3B5FB1]/50 bg-[#CFDEFF] text-[#264790] hover:bg-[#3B5FB1]/20'
                                }`}
                              >
                                {u.status === 'active' ? (
                                  <Ban className="h-3.5 w-3.5" />
                                ) : (
                                  <UserCheck className="h-3.5 w-3.5" />
                                )}
                              </button>

                              {confirmDeleteId === u.accessId ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => void handleConfirmDelete(u)}
                                    className="h-8 rounded-md bg-[#e42d35] px-2 text-xs font-semibold text-white hover:bg-[#D1000A]"
                                  >
                                    Hapus
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="h-8 rounded-md border border-[#E9EAEA] bg-white px-2 text-xs text-[#3D4343] hover:bg-[#E9EAEA]/45"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(u.accessId)}
                                  title="Hapus pengguna"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E9EAEA] bg-white text-[#3D4343]/70 hover:border-[#e42d35]/40 hover:bg-[#fce8e8] hover:text-[#e42d35]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141616]/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E9EAEA] bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E9EAEA] px-6 py-4">
              <h2 className="font-display text-lg font-bold text-[#141616]">
                {modalMode === 'create' ? 'Tambah Pengguna Baru' : 'Edit Akses Pengguna'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Tutup"
                className="rounded-lg p-1.5 text-[#3D4343]/70 hover:bg-[#E9EAEA]/45 hover:text-[#141616]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="rounded-lg border border-[#e42d35]/35 bg-[#fce8e8] px-3.5 py-2.5 text-xs text-[#D1000A]">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#3D4343] mb-1">
                  Email Akun Google <span className="text-[#e42d35]">*</span>
                </label>
                <input
                  type="email"
                  required
                  disabled={modalMode === 'edit'}
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="guru.sd@gmail.com"
                  className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] disabled:bg-[#E9EAEA]/45 disabled:text-[#3D4343] focus:border-[#264790] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#3D4343]">
                  Pengguna harus masuk menggunakan email Google ini agar aturan akses & masa berlaku diterapkan.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3D4343] mb-1">
                    Nama Lengkap <span className="text-[#e42d35]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.displayName}
                    onChange={(e) => setForm((prev) => ({ ...prev, displayName: e.target.value }))}
                    placeholder="Budi Santoso, S.Pd."
                    className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3D4343] mb-1">
                    Peran (Role)
                  </label>
                  <select
                    value={form.role}
                    disabled={form.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL}
                    onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value as UserRole }))}
                    className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] disabled:bg-[#E9EAEA]/45 focus:border-[#264790] focus:outline-none"
                  >
                    <option value="guru">Guru (Dashboard idRapor)</option>
                    <option value="admin">Admin (Manajemen User)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3D4343] mb-1">
                    Sekolah / Kelas
                  </label>
                  <input
                    type="text"
                    value={form.schoolLabel}
                    onChange={(e) => setForm((prev) => ({ ...prev, schoolLabel: e.target.value }))}
                    placeholder="SDN Lenteng Timur I · Kelas V"
                    className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3D4343] mb-1">
                    Status Akses
                  </label>
                  <select
                    value={form.status}
                    disabled={form.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, status: e.target.value as UserAccessStatus }))
                    }
                    className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-white px-3 text-sm text-[#141616] disabled:bg-[#E9EAEA]/45 focus:border-[#264790] focus:outline-none"
                  >
                    <option value="active">Aktif</option>
                    <option value="suspended">Dinonaktifkan (Ditolak)</option>
                  </select>
                </div>
              </div>

              {/* Expiration Settings */}
              <div className="rounded-xl border border-[#E9EAEA] bg-[#E9EAEA]/45 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#141616]">
                    Jangka Waktu Akses (Expired)
                  </span>
                  <label className="inline-flex items-center gap-2 text-xs text-[#141616] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.hasExpiry}
                      disabled={form.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, hasExpiry: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-[#E9EAEA] accent-[#264790]"
                    />
                    <span>Batasi tanggal kedaluwarsa</span>
                  </label>
                </div>

                {form.hasExpiry ? (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#3D4343] mb-1">
                          Berlaku Sampai Tanggal
                        </label>
                        <input
                          type="date"
                          required
                          value={form.expiryDate}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, expiryDate: e.target.value }))
                          }
                          className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#3D4343] mb-1">
                          Jam Kedaluwarsa
                        </label>
                        <input
                          type="time"
                          required
                          value={form.expiryTime}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, expiryTime: e.target.value }))
                          }
                          className="h-9 w-full rounded-lg border border-[#E9EAEA] bg-white px-2.5 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: '+1 Bulan', months: 1 },
                        { label: '+6 Bulan', months: 6 },
                        { label: '+1 Tahun', months: 12 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            const next = addMonthsToDateStr(preset.months);
                            setForm((prev) => ({
                              ...prev,
                              expiryDate: next.date,
                              expiryTime: next.time,
                            }));
                          }}
                          className="rounded-md border border-[#E9EAEA] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3D4343] hover:bg-[#E9EAEA]/50"
                        >
                          {preset.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            expiryDate: '2027-12-01',
                            expiryTime: '23:59',
                          }))
                        }
                        className="rounded-md border border-[#3B5FB1]/45 bg-[#CFDEFF] px-2.5 py-1 text-[11px] font-medium text-[#264790] hover:bg-[#3B5FB1]/20"
                      >
                        1 Des 2027
                      </button>
                    </div>

                    <p className="text-[11px] text-[#3D4343]">
                      Setelah melewati tanggal dan jam tersebut, akun guru otomatis ditolak oleh aplikasi dan aturan keamanan Firestore.
                    </p>
                  </>
                ) : (
                  <p className="text-xs font-medium text-[#264790]">
                    Akun aktif permanen tanpa batas waktu kedaluwarsa.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3D4343] mb-1">
                  Catatan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Contoh: Wali Kelas V SDN Lenteng Timur I TA 2026/2027"
                  className="w-full rounded-lg border border-[#E9EAEA] bg-white p-2.5 text-sm text-[#141616] focus:border-[#264790] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E9EAEA] pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="h-9 rounded-lg border border-[#E9EAEA] bg-white px-4 text-sm font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 rounded-lg bg-[#264790] px-4 text-sm font-semibold text-white hover:bg-[#3B5FB1] disabled:opacity-60"
                >
                  {submitting
                    ? 'Menyimpan...'
                    : modalMode === 'create'
                      ? 'Simpan Pengguna'
                      : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Import JSON Users Modal */}
      {importPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141616]/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[#E9EAEA] bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E9EAEA] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#3B5FB1]/30 bg-[#CFDEFF] text-[#264790]">
                  <FileJson className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#141616]">
                    Import Data User (JSON)
                  </h2>
                  <p className="text-xs text-[#3D4343]">{importPreview.fileName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                aria-label="Tutup"
                className="rounded-lg p-1.5 text-[#3D4343]/70 hover:bg-[#E9EAEA]/45 hover:text-[#141616]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#E9EAEA] bg-[#E9EAEA]/40 p-3.5 text-center">
                <div>
                  <div className="text-[11px] text-[#3D4343]">Siap Diimpor</div>
                  <div className="mt-0.5 font-mono-num text-lg font-bold text-[#264790]">
                    {importPreview.parsed.validUsers.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#3D4343]">Sudah Terdaftar</div>
                  <div className="mt-0.5 font-mono-num text-lg font-bold text-[#141616]">
                    {
                      importPreview.parsed.validUsers.filter((item) =>
                        existingAccessIdSet.has(emailToAccessId(item.email))
                      ).length
                    }
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#3D4343]">Baris Tidak Valid</div>
                  <div className="mt-0.5 font-mono-num text-lg font-bold text-[#e42d35]">
                    {importPreview.parsed.invalidRows.length}
                  </div>
                </div>
              </div>

              {importPreview.parsed.skippedBootstrap > 0 && (
                <div className="rounded-lg border border-[#3B5FB1]/35 bg-[#CFDEFF]/60 px-3.5 py-2.5 text-xs text-[#264790]">
                  Akun Administrator Utama ({BOOTSTRAP_ADMIN_EMAIL}) dilewati otomatis agar hak akses utama tetap aman.
                </div>
              )}

              {importPreview.parsed.invalidRows.length > 0 && (
                <div className="rounded-lg border border-[#e42d35]/35 bg-[#fce8e8] p-3 text-xs text-[#D1000A] space-y-1">
                  <div className="font-semibold">
                    {importPreview.parsed.invalidRows.length} baris dilewati karena tidak valid:
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {importPreview.parsed.invalidRows.slice(0, 5).map((err) => (
                      <li key={`${err.index}-${err.email}`}>
                        Baris {err.index} ({err.email}): {err.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {importPreview.parsed.validUsers.length > 0 && (
                <>
                  <div className="rounded-xl border border-[#E9EAEA] bg-white p-3.5 space-y-2">
                    <div className="text-xs font-semibold text-[#141616]">
                      Jika Email Sudah Ada di Daftar Pengguna:
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <label className="flex-1 flex items-center gap-2 rounded-lg border border-[#E9EAEA] p-2.5 text-xs cursor-pointer hover:bg-[#E9EAEA]/30">
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === 'upsert'}
                          onChange={() => setImportMode('upsert')}
                          className="accent-[#264790]"
                        />
                        <div>
                          <div className="font-semibold text-[#141616]">Perbarui & Tambah Baru</div>
                          <div className="text-[#3D4343]">Timpa masa berlaku & detail sesuai JSON</div>
                        </div>
                      </label>
                      <label className="flex-1 flex items-center gap-2 rounded-lg border border-[#E9EAEA] p-2.5 text-xs cursor-pointer hover:bg-[#E9EAEA]/30">
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === 'skip-existing'}
                          onChange={() => setImportMode('skip-existing')}
                          className="accent-[#264790]"
                        />
                        <div>
                          <div className="font-semibold text-[#141616]">Hanya Tambah Baru</div>
                          <div className="text-[#3D4343]">Lewati email yang sudah terdaftar</div>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E9EAEA] overflow-hidden">
                    <div className="max-h-56 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="sticky top-0 border-b border-[#E9EAEA] bg-[#E9EAEA]/75 text-[#3D4343]">
                          <tr>
                            <th className="px-3 py-2">Nama & Email</th>
                            <th className="px-3 py-2">Peran</th>
                            <th className="px-3 py-2">Masa Berlaku</th>
                            <th className="px-3 py-2 text-right">Aksi Impor</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E9EAEA]/70">
                          {importPreview.parsed.validUsers.map((item) => {
                            const exists = existingAccessIdSet.has(emailToAccessId(item.email));
                            return (
                              <tr key={item.email}>
                                <td className="px-3 py-2">
                                  <div className="font-semibold text-[#141616]">{item.displayName}</div>
                                  <div className="font-mono-num text-[#3D4343]">{item.email}</div>
                                </td>
                                <td className="px-3 py-2 uppercase font-medium text-[#141616]">
                                  {item.role}
                                </td>
                                <td className="px-3 py-2 text-[#3D4343]">
                                  {item.hasExpiry
                                    ? formatIndonesianDateTime(item.expiresAtIso)
                                    : 'Tanpa Batas'}
                                </td>
                                <td className="px-3 py-2 text-right">
                                  {!exists ? (
                                    <span className="inline-flex rounded border border-[#3B5FB1]/40 bg-[#CFDEFF] px-2 py-0.5 text-[11px] font-medium text-[#264790]">
                                      Baru
                                    </span>
                                  ) : importMode === 'upsert' ? (
                                    <span className="inline-flex rounded border border-[#3B5FB1]/40 bg-white px-2 py-0.5 text-[11px] font-medium text-[#264790]">
                                      Perbarui
                                    </span>
                                  ) : (
                                    <span className="inline-flex rounded border border-[#E9EAEA] bg-[#E9EAEA]/55 px-2 py-0.5 text-[11px] text-[#3D4343]">
                                      Lewati
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E9EAEA] pt-4">
                <button
                  type="button"
                  onClick={() => setImportPreview(null)}
                  className="h-9 rounded-lg border border-[#E9EAEA] bg-white px-4 text-sm font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={importing || importPreview.parsed.validUsers.length === 0}
                  onClick={() => void handleConfirmImportUsers()}
                  className="h-9 rounded-lg bg-[#264790] px-4 text-sm font-semibold text-white hover:bg-[#3B5FB1] disabled:opacity-60"
                >
                  {importing ? 'Mengimpor...' : 'Import Sekarang'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

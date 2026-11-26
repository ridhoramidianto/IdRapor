import { Ban, CalendarX2, Check, Copy, LogOut, MonitorOff, RefreshCw, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useRaport } from '../context/RaportContext';
import { formatIndonesianDateTime } from '../utils/accessControl';

export function AccessDeniedPage() {
  const {
    user,
    accessGate,
    currentManagedUser,
    signOutUser,
    refreshAccessStatus,
  } = useRaport();

  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleRefresh = async () => {
    setChecking(true);
    try {
      await refreshAccessStatus();
    } finally {
      setChecking(false);
    }
  };

  const handleCopyEmail = async () => {
    if (!user?.email) return;
    try {
      await navigator.clipboard.writeText(user.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  let icon = <ShieldAlert className="h-7 w-7 text-[#e42d35]" />;
  let badgeLabel = 'Akses Ditolak';
  let title = 'Anda Tidak Memiliki Akses ke Sistem';
  let description =
    'Akun Google Anda belum terdaftar di daftar pengguna aktif oleh Administrator.';

  if (accessGate === 'expired') {
    icon = <CalendarX2 className="h-7 w-7 text-[#e42d35]" />;
    badgeLabel = 'Masa Berlaku Berakhir';
    title = 'Akses Guru Telah Kedaluwarsa';
    description = `Masa berlaku akun Anda berakhir pada ${formatIndonesianDateTime(
      currentManagedUser?.expiresAt
    )}. Sistem menolak akses setelah batas tanggal yang ditetapkan Admin.`;
  } else if (accessGate === 'suspended') {
    icon = <Ban className="h-7 w-7 text-[#e42d35]" />;
    badgeLabel = 'Akun Dinonaktifkan';
    title = 'Akses Akun Sedang Dinonaktifkan';
    description =
      'Administrator telah menonaktifkan akses akun ini sementara waktu. Hubungi Admin sekolah untuk mengaktifkan kembali.';
  } else if (accessGate === 'unverified') {
    icon = <ShieldAlert className="h-7 w-7 text-[#e42d35]" />;
    badgeLabel = 'Email Belum Terverifikasi';
    title = 'Verifikasi Email Google Diperlukan';
    description =
      'Pastikan akun Google Anda memiliki status email terverifikasi untuk mengakses basis data cloud.';
  } else if (accessGate === 'session-conflict') {
    icon = <MonitorOff className="h-7 w-7 text-[#e42d35]" />;
    badgeLabel = 'Sesi Aktif di Perangkat Lain';
    title = 'Anda sedang login di device lain';
    description =
      'Akun dengan email ini sedang aktif digunakan di perangkat atau tab lain. Sesi yang sudah berjalan tetap dipertahankan agar tidak terputus. Silakan keluar dari perangkat sebelumnya terlebih dahulu atau masuk dengan akun Google lain.';
  } else if (accessGate === 'unregistered') {
    icon = <ShieldAlert className="h-7 w-7 text-[#e42d35]" />;
    badgeLabel = 'Belum Terdaftar';
    title = 'Akun Belum Didaftarkan Admin';
    description =
      'Email Google Anda belum ditambahkan ke Manajemen Pengguna oleh Admin. Minta Admin mendaftarkan email di bawah ini beserta masa berlaku aksesnya.';
  }

  return (
    <div className="min-h-screen bg-[#E9EAEA]/60 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg rounded-2xl border border-[#E9EAEA] bg-white p-7 sm:p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e42d35]/20 bg-[#fce8e8]">
            {icon}
          </div>
          <span className="mt-4 inline-flex items-center rounded-md border border-[#e42d35]/25 bg-[#fce8e8] px-2.5 py-0.5 text-xs font-semibold text-[#D1000A]">
            {badgeLabel}
          </span>
          <h1 className="mt-3 font-display text-xl font-bold text-[#141616]">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#3D4343]">{description}</p>
        </div>

        <div className="mt-6 rounded-xl border border-[#E9EAEA] bg-[#E9EAEA]/45 p-4 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#3D4343]">Email Google Aktif</span>
            <div className="flex items-center gap-1.5 font-mono-num font-semibold text-[#141616]">
              <span className="truncate max-w-[230px]">{user?.email || '-'}</span>
              {user?.email && (
                <button
                  type="button"
                  onClick={() => void handleCopyEmail()}
                  title="Salin email"
                  className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#E9EAEA] bg-white text-[#3D4343] hover:text-[#141616]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#264790]" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
          </div>

          {currentManagedUser && (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#3D4343]">Nama Terdaftar</span>
                <span className="font-medium text-[#141616]">{currentManagedUser.displayName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#3D4343]">Peran</span>
                <span className="font-medium uppercase text-[#141616]">{currentManagedUser.role}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#3D4343]">Batas Masa Berlaku</span>
                <span className="font-semibold text-[#D1000A]">
                  {currentManagedUser.hasExpiry
                    ? formatIndonesianDateTime(currentManagedUser.expiresAt)
                    : 'Tanpa Batas'}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            disabled={checking}
            onClick={() => void handleRefresh()}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-[#E9EAEA] bg-white px-4 text-sm font-medium text-[#3D4343] hover:bg-[#E9EAEA]/45 hover:text-[#141616] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Memeriksa...' : 'Cek Ulang Status'}</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#141616] px-4 text-sm font-semibold text-white hover:bg-[#3D4343]"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar / Ganti Akun</span>
          </button>
        </div>
      </div>
    </div>
  );
}

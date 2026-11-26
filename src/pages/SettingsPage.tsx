import { Check, LogOut, Monitor, Moon, Sun } from 'lucide-react';
import { useRaport } from '../context/RaportContext';
import { ThemeMode } from '../types/rapor';

interface ThemeOption {
  id: ThemeMode;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'light',
    title: 'Light Mode',
    description: 'Tampilan terang yang bersih dan nyaman di ruangan bercahaya.',
    icon: Sun,
  },
  {
    id: 'dark',
    title: 'Dark Mode',
    description: 'Tampilan gelap yang lembut di mata untuk bekerja lebih lama.',
    icon: Moon,
  },
  {
    id: 'system',
    title: 'Ikuti Sistem',
    description: 'Menyesuaikan otomatis dengan pengaturan tema perangkat Anda.',
    icon: Monitor,
  },
];

export function SettingsPage() {
  const {
    themeMode,
    resolvedTheme,
    setThemeMode,
    user,
    userRole,
    currentManagedUser,
    signOutUser,
  } = useRaport();

  const displayName =
    currentManagedUser?.displayName || user?.displayName || user?.email || 'Pengguna idRapor';

  return (
    <div className="mx-auto max-w-3xl space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-[#E9EAEA] bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#141616]">
              Pengaturan
            </h1>
            <p className="mt-1 text-sm text-[#3D4343]">
              Pilih mode tampilan aplikasi dan kelola sesi akun Anda.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#DCFCE7] px-3 py-1.5 text-xs font-semibold text-[#15803D] sm:self-auto shrink-0">
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span>Tersimpan otomatis</span>
          </span>
        </div>
      </div>

      {/* Theme Selector */}
      <section className="rounded-xl border border-[#E9EAEA] bg-white p-4 sm:p-6">
        <div className="mb-4">
          <h2 className="font-display text-base font-bold text-[#141616]">Mode Tampilan</h2>
          <p className="mt-1 text-xs text-[#3D4343]">
            Perubahan langsung diterapkan dan tersimpan otomatis untuk akun Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isSelected = themeMode === option.id;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setThemeMode(option.id)}
                aria-pressed={isSelected}
                className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-[#264790] bg-[#CFDEFF]/40 ring-1 ring-[#264790]'
                    : 'border-[#E9EAEA] bg-[#E9EAEA]/30 hover:bg-[#E9EAEA]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-lg shrink-0 ${
                      isSelected
                        ? 'bg-[#264790] text-white'
                        : 'border border-[#E9EAEA] bg-white text-[#3D4343]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>

                  {isSelected && (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#264790] text-white shrink-0">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <div className="font-display text-sm font-bold text-[#141616]">
                    {option.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#3D4343]">
                    {option.description}
                  </p>
                  {option.id === 'system' && (
                    <p className="mt-2 text-[11px] font-medium text-[#264790]">
                      Sistem saat ini: {resolvedTheme === 'dark' ? 'Mode Gelap' : 'Mode Terang'}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Account & Log Out */}
      <section className="rounded-xl border border-[#E9EAEA] bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-full object-cover ring-1 ring-[#E9EAEA] shrink-0"
              />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#CFDEFF] font-display text-sm font-bold text-[#264790] shrink-0">
                {displayName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate font-display text-sm font-bold text-[#141616]">
                  {displayName}
                </span>
                <span
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    userRole === 'admin'
                      ? 'bg-[#fce8e8] text-[#D1000A]'
                      : 'bg-[#CFDEFF] text-[#264790]'
                  }`}
                >
                  {userRole === 'admin' ? 'Admin' : 'Guru'}
                </span>
              </div>
              {user?.email && (
                <div className="mt-0.5 truncate text-xs text-[#3D4343]">{user.email}</div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-[#e42d35]/40 bg-[#fce8e8] px-4 text-sm font-semibold text-[#D1000A] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Log Out</span>
          </button>
        </div>
      </section>
    </div>
  );
}

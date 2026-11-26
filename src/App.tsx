import { CalendarClock, Cloud, CloudOff, Loader2, LogOut, Menu, Settings, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { RaportProvider, useRaport } from './context/RaportContext';
import { AccessDeniedPage } from './pages/AccessDeniedPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CoverPrintPage } from './pages/CoverPrintPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExtracurricularPage } from './pages/ExtracurricularPage';
import { FaqPage } from './pages/FaqPage';
import { FormativePage } from './pages/FormativePage';
import { KokurikulerPage } from './pages/KokurikulerPage';
import { LoginGatePage } from './pages/LoginGatePage';
import { MutasiPrintPage } from './pages/MutasiPrintPage';
import { RekapNilaiPage } from './pages/RekapNilaiPage';
import { ReportPrintPage } from './pages/ReportPrintPage';
import { SchoolDataPage } from './pages/SchoolDataPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentsPage } from './pages/StudentsPage';
import { SubjectsAndTPPage } from './pages/SubjectsAndTPPage';
import { SummativePage } from './pages/SummativePage';
import { TutorialPage } from './pages/TutorialPage';
import { UnitReportPage } from './pages/UnitReportPage';
import { NavSection } from './types/rapor';

const SECTION_LABELS: Record<NavSection, string> = {
  'admin-users': 'Dashboard Admin · Manajemen User',
  dashboard: 'Ringkasan',
  school: 'Data Sekolah',
  students: 'Data Siswa',
  subjects: 'Mata Pelajaran & TP',
  summative: 'Asesmen Sumatif',
  formative: 'Asesmen Formatif',
  kokurikuler: 'Kokurikuler (Deep Learning)',
  extracurricular: 'Ekstrakurikuler',
  rekap: 'Rekap Nilai Akhir (Leger)',
  'unit-report': 'Laporan Perkembangan Unit',
  'cover-print': 'Sampul Rapor',
  'report-print': 'Nilai Rapor',
  'mutation-print': 'Cetak Mutasi',
  faq: 'FAQ',
  tutorial: 'Tutorial',
  settings: 'Pengaturan',
};

function RaportWorkspace() {
  const {
    state,
    user,
    authReady,
    accessGate,
    userRole,
    currentManagedUser,
    cloudStatus,
    signOutUser,
  } = useRaport();
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Route Admin to Admin Dashboard by default, Guru to Guru Dashboard
  useEffect(() => {
    if (accessGate !== 'granted') return;
    if (userRole === 'admin') {
      setActiveSection('admin-users');
    } else if (userRole === 'guru') {
      setActiveSection((prev) => (prev === 'admin-users' ? 'dashboard' : prev));
    }
  }, [accessGate, userRole]);

  if (!authReady || (user && accessGate === 'loading')) {
    return (
      <div className="min-h-screen bg-[#E9EAEA]/60 flex flex-col items-center justify-center p-6 text-[#3D4343]">
        <Loader2 className="h-8 w-8 animate-spin text-[#264790]" />
        <p className="mt-3 text-sm font-medium">Memverifikasi sesi & hak akses pengguna...</p>
      </div>
    );
  }

  if (!user || accessGate === 'unauthenticated') {
    return <LoginGatePage />;
  }

  if (accessGate !== 'granted' || !userRole) {
    return <AccessDeniedPage />;
  }

  const effectiveSection: NavSection =
    userRole !== 'admin' && activeSection === 'admin-users' ? 'dashboard' : activeSection;

  const expiryBadgeText = (() => {
    if (userRole === 'admin') return 'Admin';
    if (!currentManagedUser?.hasExpiry || !currentManagedUser.expiresAt) return 'Guru · Aktif Permanen';
    const d = new Date(currentManagedUser.expiresAt);
    if (Number.isNaN(d.getTime())) return 'Guru';
    return `Guru · s/d ${d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}`;
  })();

  return (
    <div className="app-shell flex min-h-screen bg-[#E9EAEA]/60 text-[#141616]">
      <Sidebar
        activeSection={effectiveSection}
        onSelectSection={setActiveSection}
        userRole={userRole}
        schoolName={state.school.namaSekolah}
        jenjang={state.school.jenjang}
        kelas={state.school.kelas}
        semester={state.school.semester}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="app-content-col flex min-w-0 flex-1 flex-col overflow-x-clip">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-2 sm:gap-3 border-b border-[#E9EAEA] bg-white px-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka navigasi"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E9EAEA] text-[#3D4343] hover:bg-[#E9EAEA]/50 lg:hidden shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm truncate">
              <span className="text-[#3D4343]/75 hidden sm:inline shrink-0">
                {userRole === 'admin' ? (
                  'Admin Panel'
                ) : (
                  <>
                    idRapor
                    <span className="ml-1 text-[11px] font-medium text-[#3D4343]/60">v.1.0</span>
                  </>
                )}
              </span>
              <span className="text-[#E9EAEA] hidden sm:inline shrink-0" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#141616] truncate">
                {SECTION_LABELS[effectiveSection]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div
              className={`hidden xl:inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                userRole === 'admin'
                  ? 'border-[#e42d35]/25 bg-[#fce8e8] text-[#D1000A]'
                  : 'border-[#3B5FB1]/30 bg-[#CFDEFF] text-[#264790]'
              }`}
            >
              {userRole === 'admin' ? (
                <Shield className="h-3.5 w-3.5 shrink-0 text-[#e42d35]" />
              ) : (
                <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#264790]" />
              )}
              <span>{expiryBadgeText}</span>
            </div>

            <div
              className="hidden md:flex items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 px-2.5 py-1.5 text-xs text-[#3D4343] whitespace-nowrap"
              title={user.email ?? undefined}
            >
              {cloudStatus === 'error' ? (
                <CloudOff className="h-3.5 w-3.5 text-[#e42d35] shrink-0" />
              ) : (
                <Cloud className="h-3.5 w-3.5 text-[#264790] shrink-0" />
              )}
              <span className="max-w-[120px] xl:max-w-[140px] truncate">
                {cloudStatus === 'saving'
                  ? 'Menyimpan...'
                  : cloudStatus === 'connecting'
                    ? 'Menghubungkan...'
                    : user.displayName || user.email || 'Cloud Aktif'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setActiveSection('settings')}
              title="Pengaturan tampilan & akun"
              aria-label="Pengaturan"
              className={`inline-flex h-9 w-9 xl:w-auto items-center justify-center gap-1.5 rounded-lg border xl:px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                effectiveSection === 'settings'
                  ? 'border-[#3B5FB1]/40 bg-[#CFDEFF] text-[#264790]'
                  : 'border-[#E9EAEA] bg-white text-[#3D4343] hover:bg-[#E9EAEA]/50 hover:text-[#141616]'
              }`}
            >
              <Settings className="h-4 w-4 xl:h-3.5 xl:w-3.5 shrink-0" />
              <span className="hidden xl:inline">Pengaturan</span>
            </button>

            <button
              type="button"
              onClick={() => void signOutUser()}
              title="Keluar dari akun Google"
              aria-label="Keluar dari akun Google"
              className="inline-flex h-9 w-9 sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white sm:px-3 text-xs font-medium text-[#3D4343] hover:bg-[#E9EAEA]/50 hover:text-[#141616] whitespace-nowrap shrink-0 transition-colors"
            >
              <LogOut className="h-4 w-4 sm:h-3.5 sm:w-3.5 shrink-0" />
              <span className="hidden sm:inline">Keluar</span>
            </button>

            {userRole === 'admin' && effectiveSection !== 'admin-users' && (
              <button
                type="button"
                onClick={() => setActiveSection('admin-users')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#141616] px-2.5 sm:px-3 text-xs font-semibold text-white hover:bg-[#3D4343] whitespace-nowrap shrink-0 transition-colors"
              >
                <Shield className="h-3.5 w-3.5 text-[#CFDEFF] shrink-0" />
                <span className="hidden sm:inline">Admin Dashboard</span>
                <span className="sm:hidden">Admin</span>
              </button>
            )}

            {effectiveSection !== 'report-print' && effectiveSection !== 'admin-users' && (
              <button
                type="button"
                onClick={() => setActiveSection('report-print')}
                className="inline-flex h-9 items-center rounded-lg bg-[#264790] px-2.5 sm:px-3.5 text-xs font-semibold text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0 transition-colors"
              >
                <span className="hidden sm:inline">Pratinjau Rapor</span>
                <span className="sm:hidden">Rapor</span>
              </button>
            )}
          </div>
        </header>

        <main className="app-main flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {effectiveSection === 'admin-users' && userRole === 'admin' && (
            <AdminDashboardPage onSwitchToGuruWorkspace={() => setActiveSection('dashboard')} />
          )}
          {effectiveSection === 'dashboard' && <DashboardPage onNavigate={setActiveSection} />}
          {effectiveSection === 'school' && <SchoolDataPage />}
          {effectiveSection === 'students' && <StudentsPage />}
          {effectiveSection === 'subjects' && <SubjectsAndTPPage />}
          {effectiveSection === 'summative' && <SummativePage />}
          {effectiveSection === 'formative' && <FormativePage />}
          {effectiveSection === 'kokurikuler' && <KokurikulerPage />}
          {effectiveSection === 'extracurricular' && <ExtracurricularPage />}
          {effectiveSection === 'rekap' && <RekapNilaiPage />}
          {effectiveSection === 'unit-report' && <UnitReportPage />}
          {effectiveSection === 'cover-print' && <CoverPrintPage />}
          {effectiveSection === 'report-print' && <ReportPrintPage />}
          {effectiveSection === 'mutation-print' && <MutasiPrintPage />}
          {effectiveSection === 'faq' && <FaqPage />}
          {effectiveSection === 'tutorial' && <TutorialPage onNavigate={setActiveSection} />}
          {effectiveSection === 'settings' && <SettingsPage />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RaportProvider>
        <RaportWorkspace />
      </RaportProvider>
    </ErrorBoundary>
  );
}

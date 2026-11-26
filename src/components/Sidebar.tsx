import {
  ArrowRightLeft,
  Award,
  BookOpen,
  Building2,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Compass,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Printer,
  Settings,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { NavSection, UserRole } from '../types/rapor';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  userRole: UserRole;
  schoolName: string;
  jenjang: string;
  kelas: string;
  semester: string;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

interface NavGroup {
  label: string;
  items: Array<{
    id: NavSection;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Administrator',
    items: [
      { id: 'admin-users', title: 'Manajemen User', icon: Shield },
    ],
  },
  {
    label: 'Mode Guru (idRapor)',
    items: [
      { id: 'dashboard', title: 'Ringkasan Guru', icon: LayoutDashboard },
      { id: 'school', title: 'Data Sekolah', icon: Building2 },
      { id: 'students', title: 'Data Siswa', icon: Users },
      { id: 'subjects', title: 'Mata Pelajaran & TP', icon: BookOpen },
      { id: 'summative', title: 'Asesmen Sumatif', icon: ClipboardList },
      { id: 'formative', title: 'Asesmen Formatif', icon: CheckSquare },
      { id: 'kokurikuler', title: 'Kokurikuler', icon: Sparkles },
      { id: 'extracurricular', title: 'Ekstrakurikuler', icon: Award },
      { id: 'rekap', title: 'Rekap Nilai (Leger)', icon: FileSpreadsheet },
      { id: 'unit-report', title: 'Laporan Perkembangan Unit', icon: ClipboardCheck },
      { id: 'cover-print', title: 'Sampul Rapor', icon: FileText },
      { id: 'report-print', title: 'Nilai Rapor', icon: Printer },
      { id: 'mutation-print', title: 'Cetak Mutasi', icon: ArrowRightLeft },
    ],
  },
  {
    label: 'Informasi',
    items: [
      { id: 'faq', title: 'FAQ', icon: HelpCircle },
      { id: 'tutorial', title: 'Tutorial', icon: Compass },
    ],
  },
  {
    label: 'Aplikasi',
    items: [{ id: 'settings', title: 'Pengaturan', icon: Settings }],
  },
];

const GURU_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Umum',
    items: [
      { id: 'dashboard', title: 'Ringkasan', icon: LayoutDashboard },
      { id: 'school', title: 'Data Sekolah', icon: Building2 },
      { id: 'students', title: 'Data Siswa', icon: Users },
    ],
  },
  {
    label: 'Kurikulum & Penilaian',
    items: [
      { id: 'subjects', title: 'Mata Pelajaran & TP', icon: BookOpen },
      { id: 'summative', title: 'Asesmen Sumatif', icon: ClipboardList },
      { id: 'formative', title: 'Asesmen Formatif', icon: CheckSquare },
      { id: 'kokurikuler', title: 'Kokurikuler', icon: Sparkles },
      { id: 'extracurricular', title: 'Ekstrakurikuler', icon: Award },
    ],
  },
  {
    label: 'Laporan & Cetak',
    items: [
      { id: 'rekap', title: 'Rekap Nilai (Leger)', icon: FileSpreadsheet },
      { id: 'unit-report', title: 'Laporan Perkembangan Unit', icon: ClipboardCheck },
      { id: 'cover-print', title: 'Sampul Rapor', icon: FileText },
      { id: 'report-print', title: 'Nilai Rapor', icon: Printer },
      { id: 'mutation-print', title: 'Cetak Mutasi', icon: ArrowRightLeft },
    ],
  },
  {
    label: 'Informasi',
    items: [
      { id: 'faq', title: 'FAQ', icon: HelpCircle },
      { id: 'tutorial', title: 'Tutorial', icon: Compass },
    ],
  },
  {
    label: 'Aplikasi',
    items: [{ id: 'settings', title: 'Pengaturan', icon: Settings }],
  },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  userRole,
  schoolName,
  jenjang,
  kelas,
  semester,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const navGroups = userRole === 'admin' ? ADMIN_NAV_GROUPS : GURU_NAV_GROUPS;

  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-[#141616]/45 lg:hidden no-print"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#E9EAEA] bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#E9EAEA] px-4 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/idrapor_logo_fix_9b8612f9.png"
              alt="Logo idRapor"
              className="h-9 w-9 rounded-lg object-cover shrink-0 ring-1 ring-[#E9EAEA]"
            />
            <div className="min-w-0">
              <div className="font-display text-base font-bold tracking-tight text-[#141616] truncate">
                {userRole === 'admin' ? 'Admin idRapor' : 'idRapor'}
                <span className="ml-1 text-[11px] font-medium text-[#3D4343]/65">v.1.0</span>
              </div>
              <div className="mt-0.5 truncate text-xs text-[#3D4343]">
                {userRole === 'admin' && activeSection === 'admin-users'
                  ? 'Panel Kontrol Akses & User'
                  : `${jenjang} · Kelas ${kelas} · Smt ${semester}`}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="rounded-lg p-1.5 text-[#3D4343] hover:bg-[#E9EAEA]/60 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Menu Utama">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="px-3 pb-1.5 text-xs font-semibold text-[#3D4343]/70">
                {group.label}
              </div>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSection(item.id);
                          onCloseMobile();
                        }}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#CFDEFF] text-[#264790] font-semibold'
                            : 'text-[#3D4343] hover:bg-[#E9EAEA]/50 hover:text-[#141616]'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-[#264790]' : 'text-[#3D4343]/70'
                          }`}
                        />
                        <span className="truncate">{item.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-[#E9EAEA] bg-[#E9EAEA]/45 px-5 py-3.5">
          <div className="truncate text-xs font-semibold text-[#141616]">
            {userRole === 'admin' ? 'Administrator Sistem' : schoolName}
          </div>
          <div className="mt-0.5 text-xs text-[#3D4343]">Kurikulum Merdeka · Deep Learning</div>
        </div>
      </aside>
    </>
  );
}

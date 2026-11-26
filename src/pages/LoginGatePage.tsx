import { BookOpenCheck, CalendarClock, Contact, Loader2, LockKeyhole } from 'lucide-react';
import { useRef } from 'react';
import { LoginBlueScene3D } from '../components/LoginBlueScene3D';
import { useRaport } from '../context/RaportContext';

function GoogleMark() {
  return (
    <span className="google-mark-bg inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shrink-0">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
    </span>
  );
}

export function LoginGatePage() {
  const { signInWithGoogle, authError, clearAuthError, signingIn } = useRaport();
  const bluePanelRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#E9EAEA] flex items-center justify-center p-4 sm:p-8 lg:p-12">
      {/* Main Split Login Card */}
      <div className="relative z-10 w-full max-w-[960px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white shadow-[0_24px_64px_-24px_rgba(20,22,22,0.16)]">
          {/* Left Panel: Clean White Google Sign-In */}
          <div className="lg:col-span-5 relative flex flex-col justify-between bg-white px-7 py-8 sm:px-10 sm:py-11 lg:min-h-[540px]">
            {/* Brand Header */}
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/idrapor_logo_fix_9b8612f9.png"
                alt="Logo idRapor"
                className="h-9 w-9 rounded-lg object-cover shrink-0 shadow-xs"
              />
              <span className="font-display text-xl font-extrabold tracking-tight text-[#141616] whitespace-nowrap">
                idRapor
                <span className="ml-1.5 text-xs font-medium text-[#3D4343]/65">v.1.0</span>
              </span>
            </div>

            {/* Auth Form Area */}
            <div className="my-10 lg:my-0">
              <div className="flex items-baseline gap-3">
                <h1 className="font-display text-2xl font-bold tracking-tight text-[#141616]">
                  Masuk
                </h1>
                <span className="text-sm font-medium text-[#3D4343]/75">Akun Google</span>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[#3D4343]">
                Masuk menggunakan akun Google yang telah didaftarkan Admin untuk mengakses ruang kerja rapor.
              </p>

              {authError && (
                <div className="mt-5 flex items-start justify-between gap-3 rounded-md border border-[#e42d35]/40 bg-[#fce8e8] px-3.5 py-2.5 text-xs leading-relaxed text-[#D1000A]">
                  <span>{authError}</span>
                  <button
                    type="button"
                    onClick={clearAuthError}
                    className="font-semibold text-[#D1000A] hover:underline shrink-0"
                  >
                    Tutup
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogle()}
                className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-md bg-[#264790] px-5 text-sm font-semibold text-white shadow-xs hover:bg-[#3B5FB1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#264790] disabled:cursor-not-allowed disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    <span>Membuka Jendela Google...</span>
                  </>
                ) : (
                  <>
                    <GoogleMark />
                    <span>Masuk dengan Google</span>
                  </>
                )}
              </button>
            </div>

            {/* Quiet Feature Summary Lines */}
            <div className="space-y-2.5 text-xs text-[#3D4343]">
              <div className="flex items-center gap-2.5">
                <CalendarClock className="h-4 w-4 shrink-0 text-[#3B5FB1]" />
                <span>Masa aktif akun guru dikelola terpusat oleh Admin</span>
              </div>
              <div className="flex items-center gap-2.5">
                <BookOpenCheck className="h-4 w-4 shrink-0 text-[#3B5FB1]" />
                <span>Input TP, sumatif, formatif, kokurikuler &amp; cetak rapor</span>
              </div>
              <div className="flex items-center gap-2.5">
                <LockKeyhole className="h-4 w-4 shrink-0 text-[#3B5FB1]" />
                <span>Perlindungan satu sesi aktif &amp; sinkronisasi cloud Firebase</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Contact className="mt-0.5 h-4 w-4 shrink-0 text-[#3B5FB1]" />
                <span className="leading-relaxed">
                  Untuk akses dan informasi, hubungi{' '}
                  <span className="font-medium text-[#141616]">ramidiantoridho@gmail.com</span>{' '}
                  atau{' '}
                  <a
                    href="http://wa.me/628136411846"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#264790] underline decoration-[#3B5FB1]/50 underline-offset-2 hover:text-[#3B5FB1] whitespace-nowrap"
                  >
                    0813 6411 846
                  </a>
                </span>
              </div>
            </div>
          </div>

          {/* Right Panel: Gradient #264790 -> #3B5FB1 + Interactive 3D Scene */}
          <div
            ref={bluePanelRef}
            className="lg:col-span-7 relative overflow-hidden bg-gradient-to-br from-[#264790] via-[#264790] to-[#3B5FB1] px-8 py-12 sm:px-14 sm:py-16 lg:px-16 flex flex-col justify-center"
          >
            {/* Interactive Three.js 3D Background */}
            <LoginBlueScene3D containerRef={bluePanelRef} />

            {/* Subtle readability scrim on the left behind hero text */}
            <div
              className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#264790]/75 via-[#264790]/25 to-transparent"
              aria-hidden="true"
            />

            {/* Hero Text */}
            <div className="relative z-10 max-w-md lg:pl-4">
              <h2 className="font-display text-3xl sm:text-[2.5rem] font-extrabold leading-[1.12] tracking-tight text-white [text-wrap:balance]">
                Kelola Nilai
                <br />
                Rapor Merdeka
                <br />
                Lebih Mudah
                <br />
                &amp; Terstruktur
              </h2>
              <p className="mt-5 text-sm sm:text-[15px] leading-relaxed text-[#CFDEFF] max-w-sm">
                Kelola nilai siswa lebih mudah dengan idRapor. Aplikasi rapor Kurikulum Merdeka SD, SMP, SMA berbasis Deep Learning lengkap dengan asesmen &amp; cetak rapor.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

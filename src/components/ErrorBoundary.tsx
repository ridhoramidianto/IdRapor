import { AlertTriangle, RotateCcw } from 'lucide-react';
import React from 'react';
import { FirestoreErrorInfo, firebaseConfig } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  parsedInfo: FirestoreErrorInfo | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      parsedInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let parsedInfo: FirestoreErrorInfo | null = null;
    try {
      const candidate = JSON.parse(error.message) as FirestoreErrorInfo;
      if (candidate && typeof candidate.error === 'string' && 'operationType' in candidate) {
        parsedInfo = candidate;
      }
    } catch {
      // Not a serialized FirestoreErrorInfo JSON string
    }

    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kesalahan tak terduga pada aplikasi.',
      parsedInfo,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const rawErr = this.state.parsedInfo?.error ?? this.state.errorMessage;
    const isQuotaError =
      rawErr.includes('Quota exceeded') ||
      rawErr.includes("Free daily read units per project (free tier database)");

    const upgradeUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E9EAEA]/60 p-6">
        <div className="w-full max-w-lg rounded-xl border border-[#E9EAEA] bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#fce8e8] text-[#e42d35]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-lg font-bold text-[#141616]">
                Terjadi Gangguan Sinkronisasi Data
              </h1>
              <p className="mt-1 text-sm text-[#3D4343]">
                {isQuotaError
                  ? 'Kuota harian gratis Firebase Firestore telah tercapai. Kuota akan direset pada hari berikutnya, atau Anda dapat meninjau paket Spark/Blaze di konsol Firebase.'
                  : 'Aplikasi mengalami kendala saat memproses data atau memeriksa izin akses Firestore.'}
              </p>

              {isQuotaError && (
                <div className="mt-3 rounded-lg border border-[#e42d35]/25 bg-[#fce8e8] p-3 text-xs text-[#D1000A]">
                  <p>
                    Buka konsol database untuk detail kuota:{' '}
                    <a
                      href={upgradeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline"
                    >
                      Firebase Console Firestore
                    </a>
                  </p>
                </div>
              )}

              <div className="mt-4 rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 p-3 text-xs text-[#3D4343]">
                <div className="font-medium text-[#141616]">Detail Teknis:</div>
                <div className="mt-1 break-words font-mono text-[11px] text-[#3D4343]">
                  {this.state.parsedInfo
                    ? `[${this.state.parsedInfo.operationType}] ${this.state.parsedInfo.path ?? '-'} — ${this.state.parsedInfo.error}`
                    : this.state.errorMessage}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => this.setState({ hasError: false, errorMessage: '', parsedInfo: null })}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white px-3.5 text-xs font-medium text-[#3D4343] hover:bg-[#E9EAEA]/50"
                >
                  Coba Lanjutkan
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#264790] px-3.5 text-xs font-medium text-white hover:bg-[#3B5FB1]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Muat Ulang Halaman</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

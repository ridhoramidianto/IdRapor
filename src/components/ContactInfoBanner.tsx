import { Contact, MessageCircle } from 'lucide-react';

export function ContactInfoBanner() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[#3B5FB1]/25 bg-[#CFDEFF]/45 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#264790] text-white">
          <Contact className="h-5 w-5" />
        </div>
        <div className="text-sm text-[#141616]">
          <div className="font-display font-bold text-[#141616]">Kontak &amp; Bantuan</div>
          <p className="mt-0.5 text-xs sm:text-sm leading-relaxed text-[#3D4343]">
            Untuk akses dan informasi, hubungi{' '}
            <span className="font-semibold text-[#141616]">ramidiantoridho@gmail.com</span> atau{' '}
            <a
              href="http://wa.me/628136411846"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#264790] underline decoration-[#3B5FB1]/50 underline-offset-2 hover:text-[#3B5FB1] whitespace-nowrap"
            >
              0813 6411 846
            </a>
          </p>
        </div>
      </div>

      <a
        href="http://wa.me/628136411846"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#264790] px-4 text-xs font-semibold text-white hover:bg-[#3B5FB1] whitespace-nowrap shrink-0 transition-colors"
      >
        <MessageCircle className="h-4 w-4" />
        <span>Chat WhatsApp</span>
      </a>
    </div>
  );
}

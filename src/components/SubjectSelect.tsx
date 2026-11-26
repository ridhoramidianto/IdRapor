import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Subject } from '../types/rapor';

interface SubjectSelectProps {
  id?: string;
  subjects: Subject[];
  value: string;
  onChange: (subjectId: string) => void;
}

export function SubjectSelect({ id, subjects, value, onChange }: SubjectSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = subjects.find((s) => s.id === value) ?? subjects[0];

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative w-full min-w-0 sm:w-[320px] sm:max-w-[360px]"
    >
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        disabled={subjects.length === 0}
        className="flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-[#E9EAEA] bg-white px-3 text-left text-sm font-medium text-[#141616] hover:border-[#3B5FB1]/60 focus:border-[#264790] focus:outline-none disabled:opacity-50"
      >
        <span className="min-w-0 flex-1 truncate">
          {selected ? `${selected.urutan}. ${selected.nama}` : 'Pilih Mata Pelajaran'}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#3D4343]/70 transition-transform ${
            open ? 'rotate-180 text-[#264790]' : ''
          }`}
        />
      </button>

      {open && subjects.length > 0 && (
        <div
          role="listbox"
          aria-labelledby={id}
          className="absolute left-0 right-0 z-30 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-[#E9EAEA] bg-white p-1.5 shadow-lg"
        >
          {subjects.map((s) => {
            const isSelected = s.id === value;
            return (
              <button
                key={s.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(s.id);
                  setOpen(false);
                }}
                className={`flex w-full items-start justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm leading-snug whitespace-normal break-words transition-colors ${
                  isSelected
                    ? 'bg-[#CFDEFF] font-semibold text-[#264790]'
                    : 'text-[#141616] hover:bg-[#E9EAEA]/55'
                }`}
              >
                <span className="min-w-0 flex-1">
                  {s.urutan}. {s.nama}
                </span>
                {isSelected && <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#264790]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Student } from '../types/rapor';

interface StudentNavigatorProps {
  students: Student[];
  selectedStudentId: string;
  onSelectStudent: (id: string) => void;
}

export function StudentNavigator({
  students,
  selectedStudentId,
  onSelectStudent,
}: StudentNavigatorProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentIndex = useMemo(
    () => students.findIndex((s) => s.id === selectedStudentId),
    [students, selectedStudentId]
  );

  const currentStudent = currentIndex >= 0 ? students[currentIndex] : students[0];

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.namaSiswa.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.noInduk.toLowerCase().includes(q)
    );
  }, [students, query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePrev = () => {
    if (students.length === 0) return;
    const prevIdx = currentIndex <= 0 ? students.length - 1 : currentIndex - 1;
    onSelectStudent(students[prevIdx].id);
  };

  const handleNext = () => {
    if (students.length === 0) return;
    const nextIdx = currentIndex >= students.length - 1 ? 0 : currentIndex + 1;
    onSelectStudent(students[nextIdx].id);
  };

  if (students.length === 0) {
    return (
      <div className="rounded-lg border border-[#E9EAEA] bg-white px-4 py-3 text-sm text-[#3D4343]">
        Belum ada data siswa. Silakan tambahkan siswa pada menu Data Siswa terlebih dahulu.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[#E9EAEA] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      {/* Autocomplete Search */}
      <div className="relative flex-1 max-w-md" ref={containerRef}>
        <label htmlFor="student-autocomplete" className="sr-only">
          Cari Nama Siswa atau NISN
        </label>
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#3D4343]/60" />
          <input
            id="student-autocomplete"
            type="text"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && suggestions.length > 0) {
                onSelectStudent(suggestions[0].id);
                setQuery('');
                setIsOpen(false);
              }
            }}
            placeholder="Cari Nama Siswa atau NISN..."
            className="h-10 w-full rounded-lg border border-[#E9EAEA] bg-[#E9EAEA]/45 pl-9 pr-9 text-sm text-[#141616] placeholder:text-[#3D4343]/60 focus:border-[#264790] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B5FB1]/25"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setIsOpen(false);
              }}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 rounded p-1 text-[#3D4343]/60 hover:text-[#141616]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {isOpen && (
          <div className="absolute left-0 right-0 top-11 z-30 max-h-64 overflow-y-auto rounded-lg border border-[#E9EAEA] bg-white shadow-lg">
            {suggestions.length === 0 ? (
              <div className="px-4 py-3 text-sm text-[#3D4343]">
                Tidak ditemukan siswa dengan kata kunci "{query}".
              </div>
            ) : (
              <ul role="listbox" className="divide-y divide-[#E9EAEA]">
                {suggestions.map((stu) => {
                  const isActive = stu.id === currentStudent?.id;
                  return (
                    <li key={stu.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectStudent(stu.id);
                          setQuery('');
                          setIsOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors ${
                          isActive
                            ? 'bg-[#CFDEFF] font-semibold text-[#264790]'
                            : 'text-[#3D4343] hover:bg-[#E9EAEA]/45 hover:text-[#141616]'
                        }`}
                      >
                        <span className="truncate pr-3">
                          {stu.no}. {stu.namaSiswa}
                        </span>
                        <span className="font-mono-num shrink-0 text-xs text-[#3D4343]/75">
                          NISN {stu.nisn}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Active Student Info & Prev/Next Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
        {currentStudent && (
          <div className="text-sm text-[#3D4343]">
            <span className="font-semibold text-[#141616]">{currentStudent.namaSiswa}</span>
            <span className="mx-2 text-[#E9EAEA]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-num text-xs text-[#3D4343]">
              {currentIndex + 1} dari {students.length}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white px-3.5 text-sm font-medium text-[#3D4343] transition-colors hover:bg-[#E9EAEA]/45 hover:text-[#141616] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B5FB1] whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Sebelumnya</span>
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E9EAEA] bg-white px-3.5 text-sm font-medium text-[#3D4343] transition-colors hover:bg-[#E9EAEA]/45 hover:text-[#141616] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B5FB1] whitespace-nowrap shrink-0"
          >
            <span>Berikutnya</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

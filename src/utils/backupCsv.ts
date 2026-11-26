import { INITIAL_STATE } from '../data/defaultData';
import {
  ExtracurricularMaster,
  ExtraPredikat,
  FormativeCell,
  Gender,
  Jenjang,
  KeputusanStatus,
  KokurikulerDimension,
  KokurikulerPredikat,
  RaportState,
  Student,
  StudentExtraRecord,
  StudentKokurikulerEntry,
  StudentSummativeRecord,
  Subject,
} from '../types/rapor';
import { normalizeExtraPredikat } from './calculations';

function csvEscape(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsvRow(cells: unknown[]): string {
  return cells.map(csvEscape).join(',');
}

export function parseCsvRows(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

export function exportRaportToCsv(state: RaportState): string {
  const lines: string[] = [];

  // 1. Sekolah & Pengaturan Umum
  lines.push(toCsvRow(['# SECTION: SEKOLAH']));
  lines.push(toCsvRow(['key', 'value']));
  const schoolEntries = Object.entries(state.school) as Array<[string, string]>;
  for (const [k, v] of schoolEntries) {
    lines.push(toCsvRow([`school.${k}`, v]));
  }
  lines.push(toCsvRow(['weights.lingkupWeight', state.weights.lingkupWeight]));
  lines.push(toCsvRow(['weights.utsWeight', state.weights.utsWeight]));
  lines.push(toCsvRow(['weights.uasWeight', state.weights.uasWeight]));
  lines.push(toCsvRow(['kokurikuler.jenisKokurikuler', state.kokurikulerConfig.jenisKokurikuler]));
  lines.push(toCsvRow(['kokurikuler.tema', state.kokurikulerConfig.tema]));

  // 2. Siswa
  lines.push('');
  lines.push(toCsvRow(['# SECTION: SISWA']));
  lines.push(
    toCsvRow([
      'id',
      'no',
      'nisn',
      'noInduk',
      'namaSiswa',
      'tempatLahir',
      'tanggalLahir',
      'jenisKelamin',
      'agama',
      'pendidikanSebelumnya',
      'alamatSiswa',
      'namaAyah',
      'namaIbu',
      'pekerjaanAyah',
      'pekerjaanIbu',
      'alamatJalan',
      'alamatDesa',
      'alamatKecamatan',
      'alamatKabupaten',
      'alamatProvinsi',
      'alamatNegara',
      'namaWali',
      'pekerjaanWali',
      'alamatWali',
      'sakit',
      'izin',
      'tanpaKeterangan',
      'catatanWaliKelas',
      'keputusan',
      'kelasTujuan',
    ])
  );
  for (const s of state.students) {
    lines.push(
      toCsvRow([
        s.id,
        s.no,
        s.nisn,
        s.noInduk,
        s.namaSiswa,
        s.tempatLahir,
        s.tanggalLahir,
        s.jenisKelamin,
        s.agama,
        s.pendidikanSebelumnya,
        s.alamatSiswa,
        s.orangTua.namaAyah,
        s.orangTua.namaIbu,
        s.orangTua.pekerjaanAyah,
        s.orangTua.pekerjaanIbu,
        s.orangTua.alamatJalan,
        s.orangTua.alamatDesa,
        s.orangTua.alamatKecamatan,
        s.orangTua.alamatKabupaten,
        s.orangTua.alamatProvinsi,
        s.orangTua.alamatNegara,
        s.wali.nama,
        s.wali.pekerjaan,
        s.wali.alamat,
        s.absensi.sakit,
        s.absensi.izin,
        s.absensi.tanpaKeterangan,
        s.catatanWaliKelas,
        s.keputusan,
        s.kelasTujuan ?? '',
      ])
    );
  }

  // 3. Mata Pelajaran, Unit & TP
  lines.push('');
  lines.push(toCsvRow(['# SECTION: MAPEL_DAN_TP']));
  lines.push(
    toCsvRow([
      'subjectId',
      'urutan',
      'kodeMapel',
      'namaMapel',
      'unitId',
      'unitLabel',
      'ruangLingkup',
      'capaianKompetensi',
      'kb',
      'tpId',
      'tpKode',
      'tpDeskripsi',
    ])
  );
  for (const subj of state.subjects) {
    if (subj.units.length === 0) {
      lines.push(toCsvRow([subj.id, subj.urutan, subj.kode, subj.nama, '', '', '', '', '', '', '', '']));
      continue;
    }
    for (const u of subj.units) {
      if (u.tps.length === 0) {
        lines.push(
          toCsvRow([
            subj.id,
            subj.urutan,
            subj.kode,
            subj.nama,
            u.id,
            u.unitLabel,
            u.ruangLingkup,
            u.capaianKompetensi,
            u.kb,
            '',
            '',
            '',
          ])
        );
        continue;
      }
      for (const tp of u.tps) {
        lines.push(
          toCsvRow([
            subj.id,
            subj.urutan,
            subj.kode,
            subj.nama,
            u.id,
            u.unitLabel,
            u.ruangLingkup,
            u.capaianKompetensi,
            u.kb,
            tp.id,
            tp.kode,
            tp.deskripsi,
          ])
        );
      }
    }
  }

  // 4. Nilai Sumatif Unit
  lines.push('');
  lines.push(toCsvRow(['# SECTION: NILAI_SUMATIF_UNIT']));
  lines.push(toCsvRow(['subjectId', 'studentId', 'unitId', 'uh', 'tugas']));
  for (const [subjId, stuMap] of Object.entries(state.summative)) {
    for (const [stuId, rec] of Object.entries(stuMap)) {
      for (const [unitId, unitScore] of Object.entries(rec.unitScores ?? {})) {
        lines.push(
          toCsvRow([subjId, stuId, unitId, unitScore.uh ?? '', unitScore.tugas ?? ''])
        );
      }
    }
  }

  // 5. Nilai Sumatif Ujian (UTS & UAS)
  lines.push('');
  lines.push(toCsvRow(['# SECTION: NILAI_SUMATIF_UJIAN']));
  lines.push(toCsvRow(['subjectId', 'studentId', 'uts', 'uas']));
  for (const [subjId, stuMap] of Object.entries(state.summative)) {
    for (const [stuId, rec] of Object.entries(stuMap)) {
      lines.push(toCsvRow([subjId, stuId, rec.uts ?? '', rec.uas ?? '']));
    }
  }

  // 6. Nilai Formatif
  lines.push('');
  lines.push(toCsvRow(['# SECTION: NILAI_FORMATIF']));
  lines.push(toCsvRow(['subjectId', 'studentId', 'tpId', 'kktp', 'tampil']));
  for (const [subjId, stuMap] of Object.entries(state.formative)) {
    for (const [stuId, tpMap] of Object.entries(stuMap)) {
      for (const [tpId, cell] of Object.entries(tpMap)) {
        lines.push(toCsvRow([subjId, stuId, tpId, cell.kktp ?? '', cell.tampil]));
      }
    }
  }

  // 7. Ekstrakurikuler Master
  lines.push('');
  lines.push(toCsvRow(['# SECTION: EKSTRAKURIKULER_MASTER']));
  lines.push(toCsvRow(['id', 'nama', 'pembina', 'keteranganDefault']));
  for (const ext of state.extracurriculars) {
    lines.push(toCsvRow([ext.id, ext.nama, ext.pembina, ext.keteranganDefault]));
  }

  // 8. Ekstrakurikuler Siswa
  lines.push('');
  lines.push(toCsvRow(['# SECTION: EKSTRAKURIKULER_SISWA']));
  lines.push(toCsvRow(['studentId', 'extraId', 'predikat', 'keterangan']));
  for (const [stuId, list] of Object.entries(state.studentExtras)) {
    for (const rec of list) {
      lines.push(toCsvRow([stuId, rec.extraId, rec.predikat, rec.keterangan]));
    }
  }

  // 9. Kokurikuler Dimensi
  lines.push('');
  lines.push(toCsvRow(['# SECTION: KOKURIKULER_DIMENSI']));
  lines.push(toCsvRow(['id', 'dimensi', 'templateBerkembang', 'templateCakap', 'templateMahir']));
  for (const dim of state.kokurikulerConfig.dimensions) {
    lines.push(
      toCsvRow([dim.id, dim.dimensi, dim.templateBerkembang, dim.templateCakap, dim.templateMahir])
    );
  }

  // 10. Kokurikuler Siswa
  lines.push('');
  lines.push(toCsvRow(['# SECTION: KOKURIKULER_SISWA']));
  lines.push(toCsvRow(['studentId', 'dimensionId', 'predikat', 'catatan']));
  for (const [stuId, dimMap] of Object.entries(state.studentKokurikuler)) {
    for (const [dimId, entry] of Object.entries(dimMap)) {
      lines.push(toCsvRow([stuId, dimId, entry.predikat, entry.catatan]));
    }
  }

  return `\uFEFF${lines.join('\r\n')}`;
}

function parseOptionalScore(raw: string | undefined): number | null {
  const s = (raw ?? '').trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isNaN(n) ? null : Math.min(100, Math.max(0, Math.round(n)));
}

function toRecordMap(headers: string[], values: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < headers.length; i++) {
    out[headers[i].trim()] = values[i] ?? '';
  }
  return out;
}

export function importRaportFromCsv(csvText: string, currentState: RaportState): RaportState {
  const rows = parseCsvRows(csvText).filter((r) => r.some((cell) => cell.trim() !== ''));
  if (rows.length < 2) {
    throw new Error('File CSV kosong atau tidak memiliki baris data.');
  }

  const hasSections = rows.some((r) => (r[0] ?? '').trim().startsWith('# SECTION:'));

  // Support flat student CSV tables if someone exports/edits only student rows in Excel
  if (!hasSections) {
    const rawHeaders = rows[0].map((h) => h.trim().toLowerCase());
    const namaIdx = rawHeaders.findIndex((h) => h.includes('nama'));
    if (namaIdx === -1) {
      throw new Error(
        'Format CSV tidak dikenali. Gunakan file hasil Ekspor CSV idRapor atau CSV daftar siswa yang memiliki kolom Nama.'
      );
    }

    const students: Student[] = rows.slice(1).map((cols, idx) => {
      const getBy = (keys: string[]) => {
        const i = rawHeaders.findIndex((h) => keys.some((k) => h === k || h.includes(k)));
        return i >= 0 ? (cols[i] ?? '').trim() : '';
      };
      const jkRaw = getBy(['jeniskelamin', 'jenis kelamin', 'l/p']).toUpperCase();
      const jenisKelamin: Gender = jkRaw.startsWith('P') ? 'P' : 'L';
      return {
        id: getBy(['id']) || `stu-${Date.now()}-${idx + 1}`,
        no: Number(getBy(['no'])) || idx + 1,
        nisn: getBy(['nisn']),
        noInduk: getBy(['noinduk', 'no induk', 'nis']),
        namaSiswa: getBy(['namasiswa', 'nama siswa', 'nama']) || `Siswa ${idx + 1}`,
        tempatLahir: getBy(['tempatlahir', 'tempat lahir']),
        tanggalLahir: getBy(['tanggallahir', 'tanggal lahir']),
        jenisKelamin,
        agama: getBy(['agama']) || 'Islam',
        pendidikanSebelumnya: getBy(['pendidikan']),
        alamatSiswa: getBy(['alamatsiswa', 'alamat siswa', 'alamat']),
        orangTua: {
          namaAyah: getBy(['namaayah', 'ayah']),
          namaIbu: getBy(['namaibu', 'ibu']),
          pekerjaanAyah: getBy(['pekerjaanayah', 'pekerjaan ayah']),
          pekerjaanIbu: getBy(['pekerjaanibu', 'pekerjaan ibu']),
          alamatJalan: getBy(['jalan']),
          alamatDesa: getBy(['desa', 'kelurahan']),
          alamatKecamatan: getBy(['kecamatan']),
          alamatKabupaten: getBy(['kabupaten', 'kota']),
          alamatProvinsi: getBy(['provinsi']),
          alamatNegara: getBy(['negara']) || 'Indonesia',
        },
        wali: {
          nama: getBy(['namawali', 'wali']),
          pekerjaan: getBy(['pekerjaanwali']),
          alamat: getBy(['alamatwali']),
        },
        absensi: {
          sakit: Math.max(0, Number(getBy(['sakit'])) || 0),
          izin: Math.max(0, Number(getBy(['izin'])) || 0),
          tanpaKeterangan: Math.max(0, Number(getBy(['tanpaketerangan', 'alpha', 'alfa'])) || 0),
        },
        catatanWaliKelas:
          getBy(['catatan']) ||
          'Tingkatkan terus semangat belajar dan pertahankan sikap baik di sekolah.',
        keputusan: 'NAIK',
        kelasTujuan: getBy(['kelastujuan']),
      };
    });

    if (students.length === 0) {
      throw new Error('Tidak ada baris siswa valid di dalam CSV.');
    }

    return {
      ...currentState,
      students,
    };
  }

  // Full structured multi-section CSV backup restore
  const nextSchool = { ...currentState.school };
  const nextWeights = { ...currentState.weights };
  const nextKokuConfig = {
    ...currentState.kokurikulerConfig,
    dimensions: [] as KokurikulerDimension[],
  };

  const students: Student[] = [];
  const subjectsMap = new Map<string, Subject>();
  const summative: Record<string, Record<string, StudentSummativeRecord>> = {};
  const formative: Record<string, Record<string, Record<string, FormativeCell>>> = {};
  const extracurriculars: ExtracurricularMaster[] = [];
  const studentExtras: Record<string, StudentExtraRecord[]> = {};
  const studentKokurikuler: Record<string, Record<string, StudentKokurikulerEntry>> = {};

  let activeSection = '';
  let headers: string[] | null = null;

  const existingPhotoById = new Map(currentState.students.map((s) => [s.id, s.fotoBase64]));
  let sawStudents = false;
  let sawSubjects = false;
  let sawExtrasMaster = false;
  let sawKokuDims = false;

  for (const row of rows) {
    const first = (row[0] ?? '').trim();
    if (first.startsWith('# SECTION:')) {
      activeSection = first.replace('# SECTION:', '').trim();
      headers = null;
      continue;
    }

    if (!headers) {
      headers = row.map((h) => h.trim());
      continue;
    }

    const rec = toRecordMap(headers, row);

    if (activeSection === 'SEKOLAH') {
      const k = rec.key ?? '';
      const v = rec.value ?? '';
      if (k.startsWith('school.')) {
        const field = k.slice('school.'.length) as keyof typeof nextSchool;
        if (field === 'jenjang') {
          nextSchool.jenjang = v === 'SMP' || v === 'SMA' ? (v as Jenjang) : 'SD';
        } else if (field === 'semester') {
          nextSchool.semester = v === '2' ? '2' : '1';
        } else if (field in nextSchool) {
          (nextSchool as Record<string, string>)[field] = v;
        }
      } else if (k === 'weights.lingkupWeight') {
        nextWeights.lingkupWeight = Math.max(0, Number(v) || 0);
      } else if (k === 'weights.utsWeight') {
        nextWeights.utsWeight = Math.max(0, Number(v) || 0);
      } else if (k === 'weights.uasWeight') {
        nextWeights.uasWeight = Math.max(0, Number(v) || 0);
      } else if (k === 'kokurikuler.jenisKokurikuler') {
        nextKokuConfig.jenisKokurikuler = v;
      } else if (k === 'kokurikuler.tema') {
        nextKokuConfig.tema = v;
      }
    } else if (activeSection === 'SISWA') {
      sawStudents = true;
      const id = rec.id || `stu-${Date.now()}-${students.length + 1}`;
      const jk: Gender = rec.jenisKelamin === 'P' ? 'P' : 'L';
      const kep: KeputusanStatus =
        rec.keputusan === 'TIDAK_NAIK' ||
        rec.keputusan === 'LULUS' ||
        rec.keputusan === 'TIDAK_LULUS'
          ? rec.keputusan
          : 'NAIK';

      students.push({
        id,
        no: Math.max(1, Number(rec.no) || students.length + 1),
        nisn: rec.nisn ?? '',
        noInduk: rec.noInduk ?? '',
        namaSiswa: rec.namaSiswa || `Siswa ${students.length + 1}`,
        tempatLahir: rec.tempatLahir ?? '',
        tanggalLahir: rec.tanggalLahir ?? '',
        jenisKelamin: jk,
        agama: rec.agama ?? '',
        pendidikanSebelumnya: rec.pendidikanSebelumnya ?? '',
        alamatSiswa: rec.alamatSiswa ?? '',
        fotoBase64: existingPhotoById.get(id),
        orangTua: {
          namaAyah: rec.namaAyah ?? '',
          namaIbu: rec.namaIbu ?? '',
          pekerjaanAyah: rec.pekerjaanAyah ?? '',
          pekerjaanIbu: rec.pekerjaanIbu ?? '',
          alamatJalan: rec.alamatJalan ?? '',
          alamatDesa: rec.alamatDesa ?? '',
          alamatKecamatan: rec.alamatKecamatan ?? '',
          alamatKabupaten: rec.alamatKabupaten ?? '',
          alamatProvinsi: rec.alamatProvinsi ?? '',
          alamatNegara: rec.alamatNegara ?? 'Indonesia',
        },
        wali: {
          nama: rec.namaWali ?? '',
          pekerjaan: rec.pekerjaanWali ?? '',
          alamat: rec.alamatWali ?? '',
        },
        absensi: {
          sakit: Math.max(0, Number(rec.sakit) || 0),
          izin: Math.max(0, Number(rec.izin) || 0),
          tanpaKeterangan: Math.max(0, Number(rec.tanpaKeterangan) || 0),
        },
        catatanWaliKelas: rec.catatanWaliKelas ?? '',
        keputusan: kep,
        kelasTujuan: rec.kelasTujuan ?? '',
      });
    } else if (activeSection === 'MAPEL_DAN_TP') {
      sawSubjects = true;
      const subjId = rec.subjectId;
      if (!subjId) continue;
      let subj = subjectsMap.get(subjId);
      if (!subj) {
        subj = {
          id: subjId,
          urutan: Math.max(1, Number(rec.urutan) || subjectsMap.size + 1),
          kode: rec.kodeMapel || 'MP',
          nama: rec.namaMapel || 'Mata Pelajaran',
          units: [],
        };
        subjectsMap.set(subjId, subj);
      }

      if (rec.unitId) {
        let unit = subj.units.find((u) => u.id === rec.unitId);
        if (!unit) {
          unit = {
            id: rec.unitId,
            unitLabel: rec.unitLabel || `Unit ${subj.units.length + 1}`,
            ruangLingkup: rec.ruangLingkup ?? '',
            capaianKompetensi: rec.capaianKompetensi ?? '',
            kb: Number(rec.kb) || 75,
            tps: [],
          };
          subj.units.push(unit);
        }
        if (rec.tpId) {
          unit.tps.push({
            id: rec.tpId,
            kode: rec.tpKode || `TP ${unit.tps.length + 1}`,
            deskripsi: rec.tpDeskripsi ?? '',
          });
        }
      }
    } else if (activeSection === 'NILAI_SUMATIF_UNIT') {
      const { subjectId, studentId, unitId } = rec;
      if (!subjectId || !studentId || !unitId) continue;
      summative[subjectId] = summative[subjectId] ?? {};
      summative[subjectId][studentId] = summative[subjectId][studentId] ?? {
        unitScores: {},
        uts: null,
        uas: null,
      };
      summative[subjectId][studentId].unitScores[unitId] = {
        uh: parseOptionalScore(rec.uh),
        tugas: parseOptionalScore(rec.tugas),
      };
    } else if (activeSection === 'NILAI_SUMATIF_UJIAN') {
      const { subjectId, studentId } = rec;
      if (!subjectId || !studentId) continue;
      summative[subjectId] = summative[subjectId] ?? {};
      summative[subjectId][studentId] = summative[subjectId][studentId] ?? {
        unitScores: {},
        uts: null,
        uas: null,
      };
      summative[subjectId][studentId].uts = parseOptionalScore(rec.uts);
      summative[subjectId][studentId].uas = parseOptionalScore(rec.uas);
    } else if (activeSection === 'NILAI_FORMATIF') {
      const { subjectId, studentId, tpId } = rec;
      if (!subjectId || !studentId || !tpId) continue;
      formative[subjectId] = formative[subjectId] ?? {};
      formative[subjectId][studentId] = formative[subjectId][studentId] ?? {};
      const kktpVal = rec.kktp === '1' ? 1 : rec.kktp === '0' ? 0 : null;
      const tampilVal = rec.tampil === '0' ? 0 : 1;
      formative[subjectId][studentId][tpId] = { kktp: kktpVal, tampil: tampilVal };
    } else if (activeSection === 'EKSTRAKURIKULER_MASTER') {
      sawExtrasMaster = true;
      if (!rec.id) continue;
      extracurriculars.push({
        id: rec.id,
        nama: rec.nama || 'Ekstrakurikuler',
        pembina: rec.pembina ?? '',
        keteranganDefault: rec.keteranganDefault ?? '',
      });
    } else if (activeSection === 'EKSTRAKURIKULER_SISWA') {
      const { studentId, extraId } = rec;
      if (!studentId || !extraId) continue;
      const validPredikat: ExtraPredikat = normalizeExtraPredikat(rec.predikat);
      studentExtras[studentId] = studentExtras[studentId] ?? [];
      studentExtras[studentId].push({
        extraId,
        predikat: validPredikat,
        keterangan: rec.keterangan ?? '',
      });
    } else if (activeSection === 'KOKURIKULER_DIMENSI') {
      sawKokuDims = true;
      if (!rec.id) continue;
      nextKokuConfig.dimensions.push({
        id: rec.id,
        dimensi: rec.dimensi ?? '',
        templateBerkembang: rec.templateBerkembang ?? '',
        templateCakap: rec.templateCakap ?? '',
        templateMahir: rec.templateMahir ?? '',
      });
    } else if (activeSection === 'KOKURIKULER_SISWA') {
      const { studentId, dimensionId } = rec;
      if (!studentId || !dimensionId) continue;
      const validPredikat: KokurikulerPredikat =
        rec.predikat === 'Mulai Berkembang' ||
        rec.predikat === 'Berkembang' ||
        rec.predikat === 'Mahir'
          ? rec.predikat
          : 'Cakap';
      studentKokurikuler[studentId] = studentKokurikuler[studentId] ?? {};
      studentKokurikuler[studentId][dimensionId] = {
        predikat: validPredikat,
        catatan: rec.catatan ?? '',
      };
    }
  }

  return {
    ...INITIAL_STATE,
    school: nextSchool,
    weights: nextWeights,
    students: sawStudents ? students : currentState.students,
    subjects: sawSubjects
      ? Array.from(subjectsMap.values()).sort((a, b) => a.urutan - b.urutan)
      : currentState.subjects,
    extracurriculars: sawExtrasMaster ? extracurriculars : currentState.extracurriculars,
    summative: Object.keys(summative).length > 0 ? summative : currentState.summative,
    formative: Object.keys(formative).length > 0 ? formative : currentState.formative,
    studentExtras:
      Object.keys(studentExtras).length > 0 ? studentExtras : currentState.studentExtras,
    kokurikulerConfig: sawKokuDims ? nextKokuConfig : currentState.kokurikulerConfig,
    studentKokurikuler:
      Object.keys(studentKokurikuler).length > 0
        ? studentKokurikuler
        : currentState.studentKokurikuler,
    printPreferences: currentState.printPreferences,
  };
}

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS workspaces (
  owner_id TEXT PRIMARY KEY,
  data_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS students (
  id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  no INTEGER NOT NULL DEFAULT 1,
  nama_siswa TEXT NOT NULL,
  data_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, id)
);

CREATE INDEX IF NOT EXISTS idx_students_owner_no
  ON students (owner_id, no);

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  urutan INTEGER NOT NULL DEFAULT 1,
  data_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, id)
);

CREATE INDEX IF NOT EXISTS idx_subjects_owner_urutan
  ON subjects (owner_id, urutan);

CREATE TABLE IF NOT EXISTS extracurriculars (
  id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  data_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, id)
);

CREATE TABLE IF NOT EXISTS assessments (
  student_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  data_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, student_id)
);
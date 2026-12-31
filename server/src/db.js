import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { applicationMatchesIdentity, hydrateApplication } from '../../shared/domain.js';

/**
 * @param {import('node:sqlite').DatabaseSync} db
 * @param {string} name
 * @param {string} ddl
 */
function ensureColumn(db, name, ddl) {
  const columns = db.prepare('PRAGMA table_info(applications)').all();
  if (columns.some((column) => column.name === name)) return;
  db.exec(ddl);
}

/**
 * @param {string} file
 */
export function openDatabase(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      name TEXT NOT NULL,
      grade TEXT NOT NULL,
      department TEXT NOT NULL,
      weekly_hours REAL NOT NULL,
      payload TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_applications_created ON applications(created_at);
  `);
  // Safe on the live DB: ADD COLUMN with a default leaves existing rows untouched.
  ensureColumn(db, 'student_phone', `ALTER TABLE applications ADD COLUMN student_phone TEXT NOT NULL DEFAULT ''`);
  ensureColumn(db, 'guardian_phone', `ALTER TABLE applications ADD COLUMN guardian_phone TEXT NOT NULL DEFAULT ''`);
  try {
    db.exec('PRAGMA journal_mode = WAL');
  } catch {
    // WAL is optional. The default journal still stores submissions safely.
  }
  return db;
}

/**
 * @param {Record<string, any>} parsed
 * @param {{ id: unknown, created_at: unknown, student_phone?: unknown, guardian_phone?: unknown }} row
 */
function fromRow(parsed, row) {
  const studentPhone =
    (typeof parsed.studentPhone === 'string' && parsed.studentPhone) ||
    (typeof row.student_phone === 'string' && row.student_phone) ||
    '';
  const guardianPhone =
    (typeof parsed.guardianPhone === 'string' && parsed.guardianPhone) ||
    (typeof row.guardian_phone === 'string' && row.guardian_phone) ||
    '';
  return hydrateApplication({
    ...parsed,
    id: row.id,
    createdAt: row.created_at,
    studentPhone,
    guardianPhone,
  });
}

/**
 * @param {import('node:sqlite').DatabaseSync} db
 * @param {Record<string, any>} record
 */
export function insertApplication(db, record) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const row = db.prepare('SELECT COUNT(*) AS c FROM applications').get();
    const id = `EBS-${String(Number(row.c) + 1).padStart(4, '0')}`;
    const createdAt = new Date().toISOString();
    db.prepare(
      `INSERT INTO applications (id, created_at, name, grade, department, weekly_hours, payload, student_phone, guardian_phone)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      createdAt,
      record.name,
      record.grade,
      record.department,
      record.selectedHours,
      JSON.stringify(record),
      record.studentPhone || '',
      record.guardianPhone || '',
    );
    db.exec('COMMIT');
    return { id, createdAt };
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore a rollback failure and surface the original error.
    }
    throw error;
  }
}

/**
 * @param {import('node:sqlite').DatabaseSync} db
 */
export function listApplications(db) {
  const rows = db
    .prepare(
      'SELECT id, created_at, payload, student_phone, guardian_phone FROM applications ORDER BY created_at DESC, id DESC',
    )
    .all();
  /** @type {Record<string, any>[]} */
  const applications = [];
  for (const row of rows) {
    try {
      applications.push(fromRow(JSON.parse(String(row.payload)), row));
    } catch (error) {
      console.error(`Skipping unreadable application ${row.id}`, error);
    }
  }
  return applications;
}

/**
 * Find applications that match the identity typed on the public contact page.
 * Returns ids only so callers never send applicant details back to the browser.
 * @param {import('node:sqlite').DatabaseSync} db
 * @param {{ name: string, applicantType: string, grade: string, department: string, schoolName: string }} identity
 * @returns {string[]}
 */
export function findApplicationIdsByIdentity(db, identity) {
  return listApplications(db)
    .filter((record) => applicationMatchesIdentity(record, identity))
    .map((record) => String(record.id));
}

/**
 * Write contacts onto one existing row. Other payload fields stay as they were.
 * @param {import('node:sqlite').DatabaseSync} db
 * @param {string} id
 * @param {string} studentPhone
 * @param {string} guardianPhone
 * @returns {boolean}
 */
export function updateApplicationContacts(db, id, studentPhone, guardianPhone) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const row = db.prepare('SELECT payload FROM applications WHERE id = ?').get(id);
    if (!row) {
      db.exec('ROLLBACK');
      return false;
    }
    const payload = JSON.parse(String(row.payload));
    payload.studentPhone = studentPhone;
    payload.guardianPhone = guardianPhone;
    db.prepare(
      'UPDATE applications SET payload = ?, student_phone = ?, guardian_phone = ? WHERE id = ?',
    ).run(JSON.stringify(payload), studentPhone, guardianPhone, id);
    db.exec('COMMIT');
    return true;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore a rollback failure and surface the original error.
    }
    throw error;
  }
}

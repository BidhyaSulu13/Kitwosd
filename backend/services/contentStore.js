import { randomBytes } from 'node:crypto';
import pool from '../config/database.js';
import { DEFAULT_CONTENT, CONTENT_COLLECTIONS } from '../data/defaults.js';

const PRIVATE_COLLECTIONS = new Set(['inbox', 'admissions']);
const SITE_CONTENT_COLLECTIONS = [...CONTENT_COLLECTIONS].filter((name) => !PRIVATE_COLLECTIONS.has(name));
const clone = (value) => structuredClone(value);
const withoutEyebrows = (value) => {
  if (Array.isArray(value)) return value.map(withoutEyebrows);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !key.toLowerCase().includes('eyebrow'))
    .map(([key, entry]) => [key, withoutEyebrows(entry)]));
};

function parseJson(value, fallback) {
  if (value === null || value === undefined) return fallback;
  if (typeof value !== 'string' && !Buffer.isBuffer(value)) return value;
  try {
    return JSON.parse(Buffer.isBuffer(value) ? value.toString('utf8') : value);
  } catch {
    return fallback;
  }
}

function sqlDate(value, fallback = new Date()) {
  const raw = value ? String(value) : '';
  const normalized = raw && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/.test(raw)
    ? `${raw.replace(' ', 'T')}Z`
    : raw;
  const date = value ? new Date(normalized) : fallback;
  if (Number.isNaN(date.getTime())) throw new Error('A valid date is required for this record.');
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function apiDate(value) {
  if (!value) return null;
  const raw = String(value);
  const normalized = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/.test(raw)
    ? `${raw.replace(' ', 'T')}Z`
    : raw;
  const date = value instanceof Date ? value : new Date(normalized);
  return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
}

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${randomBytes(5).toString('hex')}`;
}

function mapInboxRow(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    service: row.service || '',
    message: row.message,
    attachmentName: row.attachment_name || '',
    createdAt: apiDate(row.created_at),
    status: row.status,
  };
}

function mapAdmissionRow(row) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email || '',
    courses: parseJson(row.courses, []),
    shift: row.shift,
    mode: row.mode,
    receiptFormat: row.receipt_format || '',
    receiptFileName: row.receipt_file_name || '',
    receiptFileSize: Number(row.receipt_file_size || 0),
    submittedAt: apiDate(row.submitted_at),
    status: row.status,
  };
}

async function readInbox(executor = pool) {
  const [rows] = await executor.query('SELECT id, name, email, phone, service, message, attachment_name, created_at, status FROM inbox ORDER BY created_at DESC, id DESC');
  return rows.map(mapInboxRow);
}

async function readAdmissions(executor = pool) {
  const [rows] = await executor.query('SELECT id, name, phone, email, courses, shift, mode, receipt_format, receipt_file_name, receipt_file_size, submitted_at, status FROM admissions ORDER BY submitted_at DESC, id DESC');
  return rows.map(mapAdmissionRow);
}

async function insertInbox(executor, item) {
  await executor.execute(
    `INSERT INTO inbox (id, name, email, phone, service, message, attachment_name, created_at, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), email=VALUES(email), phone=VALUES(phone), service=VALUES(service), message=VALUES(message), attachment_name=VALUES(attachment_name), created_at=VALUES(created_at), status=VALUES(status)`,
    [String(item.id), item.name || '', item.email || '', item.phone || null, item.service || null, item.message || '', item.attachmentName || null, sqlDate(item.createdAt), item.status || 'new'],
  );
}

async function insertAdmission(executor, item) {
  await executor.execute(
    `INSERT INTO admissions (id, name, phone, email, courses, shift, mode, receipt_format, receipt_file_name, receipt_file_size, submitted_at, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), phone=VALUES(phone), email=VALUES(email), courses=VALUES(courses), shift=VALUES(shift), mode=VALUES(mode), receipt_format=VALUES(receipt_format), receipt_file_name=VALUES(receipt_file_name), receipt_file_size=VALUES(receipt_file_size), submitted_at=VALUES(submitted_at), status=VALUES(status)`,
    [String(item.id), item.name || '', item.phone || '', item.email || null, JSON.stringify(Array.isArray(item.courses) ? item.courses : []), item.shift || '', item.mode || '', item.receiptFormat || null, item.receiptFileName || null, Number(item.receiptFileSize || 0), sqlDate(item.submittedAt), item.status || 'pending'],
  );
}

async function replacePrivateCollection(collection, items) {
  if (!Array.isArray(items)) throw new TypeError(`${collection} must be a list.`);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (collection === 'inbox') {
      for (const item of items) await insertInbox(connection, item);
    } else {
      for (const item of items) await insertAdmission(connection, item);
    }

    const ids = items.map((item) => String(item.id));
    const table = collection;
    if (ids.length) {
      await connection.execute(`DELETE FROM ${table} WHERE id NOT IN (${ids.map(() => '?').join(', ')})`, ids);
    } else {
      await connection.execute(`DELETE FROM ${table}`);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return items;
}

export async function initializeContentStore() {
  const [rows] = await pool.query('SELECT DATABASE() AS databaseName');
  const databaseName = rows[0]?.databaseName;
  if (!databaseName) throw new Error('MySQL connection did not select a database. Check DB_NAME.');

  // Seed only missing public content keys. Existing admin edits are never overwritten.
  for (const collection of SITE_CONTENT_COLLECTIONS) {
    await pool.execute(
      'INSERT IGNORE INTO site_content (collection_key, content) VALUES (?, ?)',
      [collection, JSON.stringify(DEFAULT_CONTENT[collection])],
    );
  }
  const aboutPage = await readCollection('aboutPage');
  const cleanAboutPage = withoutEyebrows(aboutPage);
  if (JSON.stringify(aboutPage) !== JSON.stringify(cleanAboutPage)) {
    await saveCollection('aboutPage', cleanAboutPage);
  }
  return { type: 'mysql', databaseName };
}

export async function readAllContent() {
  const [[siteRows], inbox, admissions] = await Promise.all([
    pool.query('SELECT collection_key, content FROM site_content'),
    readInbox(),
    readAdmissions(),
  ]);
  const publicContent = Object.fromEntries(siteRows.map(({ collection_key, content }) => [
    collection_key,
    parseJson(content, clone(DEFAULT_CONTENT[collection_key])),
  ]));
  return { ...clone(DEFAULT_CONTENT), ...publicContent, inbox, admissions };
}

export async function readCollection(collection) {
  if (!CONTENT_COLLECTIONS.has(collection)) return undefined;
  if (collection === 'inbox') return readInbox();
  if (collection === 'admissions') return readAdmissions();
  const [rows] = await pool.execute('SELECT content FROM site_content WHERE collection_key = ? LIMIT 1', [collection]);
  return rows.length ? parseJson(rows[0].content, clone(DEFAULT_CONTENT[collection])) : clone(DEFAULT_CONTENT[collection]);
}

export async function writeContent(content) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (const collection of SITE_CONTENT_COLLECTIONS) {
      if (!(collection in content)) continue;
      await connection.execute(
        `INSERT INTO site_content (collection_key, content) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE content=VALUES(content), updated_at=CURRENT_TIMESTAMP`,
        [collection, JSON.stringify(content[collection])],
      );
    }
    for (const collection of PRIVATE_COLLECTIONS) {
      if (collection in content) {
        const rows = content[collection];
        if (!Array.isArray(rows)) throw new TypeError(`${collection} must be a list.`);
        for (const item of rows) {
          if (collection === 'inbox') await insertInbox(connection, item);
          else await insertAdmission(connection, item);
        }
        const ids = rows.map((item) => String(item.id));
        if (ids.length) await connection.execute(`DELETE FROM ${collection} WHERE id NOT IN (${ids.map(() => '?').join(', ')})`, ids);
        else await connection.execute(`DELETE FROM ${collection}`);
      }
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return content;
}

export async function saveCollection(collection, value) {
  if (!CONTENT_COLLECTIONS.has(collection)) return undefined;
  if (PRIVATE_COLLECTIONS.has(collection)) return replacePrivateCollection(collection, value);
  await pool.execute(
    `INSERT INTO site_content (collection_key, content) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE content=VALUES(content), updated_at=CURRENT_TIMESTAMP`,
    [collection, JSON.stringify(value)],
  );
  return value;
}

export async function appendInboxItem(inquiry) {
  const item = {
    ...inquiry,
    id: inquiry.id || makeId('inquiry'),
    createdAt: inquiry.createdAt || new Date().toISOString(),
    status: inquiry.status || 'new',
  };
  await insertInbox(pool, item);
  return item;
}

export async function appendAdmission(application) {
  const item = {
    ...application,
    id: application.id || makeId('admission'),
    submittedAt: application.submittedAt || new Date().toISOString(),
    status: application.status || 'pending',
  };
  await insertAdmission(pool, item);
  return item;
}

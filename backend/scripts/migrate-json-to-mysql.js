import { copyFile, readFile } from 'node:fs/promises';
import { COPYFILE_EXCL } from 'node:constants';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../config/database.js';
import { DEFAULT_CONTENT, CONTENT_COLLECTIONS } from '../data/defaults.js';

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = resolve(here, '../data/content.json');
const PRIVATE_COLLECTIONS = new Set(['inbox', 'admissions']);
const SITE_COLLECTIONS = [...CONTENT_COLLECTIONS].filter((key) => !PRIVATE_COLLECTIONS.has(key));

function validateRecordList(data, key) {
  if (!Array.isArray(data[key])) throw new TypeError(`content.json field "${key}" must be an array.`);
  for (const [index, record] of data[key].entries()) {
    if (!record || typeof record !== 'object' || Array.isArray(record) || !String(record.id || '').trim()) {
      throw new TypeError(`content.json field "${key}" contains an invalid record at index ${index}; every record must be an object with an id.`);
    }
  }
}

function validateSource(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new TypeError('content.json must contain a JSON object at its root.');
  }
  for (const key of SITE_COLLECTIONS) {
    if (!(key in data)) continue;
    const expected = DEFAULT_CONTENT[key];
    const valid = Array.isArray(expected)
      ? Array.isArray(data[key])
      : data[key] && typeof data[key] === 'object' && !Array.isArray(data[key]);
    if (!valid) throw new TypeError(`content.json field "${key}" has an unexpected structure.`);
  }
  validateRecordList(data, 'inbox');
  validateRecordList(data, 'admissions');
}

function sqlDate(value, fallback = new Date()) {
  const date = value ? new Date(value) : fallback;
  if (Number.isNaN(date.getTime())) throw new TypeError('A content record contains an invalid date.');
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function inboxValues(item) {
  if (!item.name || !item.email || !item.message) {
    throw new TypeError(`Inbox record "${item.id}" is missing a required name, email, or message.`);
  }
  return [item.id, item.name, item.email, item.phone || null, item.service || null, item.message, item.attachmentName || null, sqlDate(item.createdAt), item.status || 'new'];
}

function admissionValues(item) {
  if (!item.name || !item.phone || !Array.isArray(item.courses) || !item.courses.length || !item.shift || !item.mode) {
    throw new TypeError(`Admission record "${item.id}" is missing required application data.`);
  }
  return [item.id, item.name, item.phone, item.email || null, JSON.stringify(item.courses), item.shift, item.mode, item.receiptFormat || null, item.receiptFileName || null, Number(item.receiptFileSize || 0), sqlDate(item.submittedAt), item.status || 'pending'];
}

async function migrate() {
  const sourceText = await readFile(sourcePath, 'utf8');
  let source;
  try {
    source = JSON.parse(sourceText);
  } catch {
    throw new SyntaxError('backend/data/content.json is not valid JSON; no database changes were made.');
  }
  validateSource(source);

  const backupStamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = `${sourcePath}.backup-${backupStamp}`;
  await copyFile(sourcePath, backupPath, COPYFILE_EXCL);

  const content = { ...structuredClone(DEFAULT_CONTENT), ...source };
  const summary = { backup: backupPath, siteContent: { imported: 0, skipped: 0 }, inbox: { imported: 0, skipped: 0 }, admissions: { imported: 0, skipped: 0 } };
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    for (const collectionKey of SITE_COLLECTIONS) {
      const [result] = await connection.execute(
        'INSERT IGNORE INTO site_content (collection_key, content) VALUES (?, ?)',
        [collectionKey, JSON.stringify(content[collectionKey])],
      );
      if (result.affectedRows) summary.siteContent.imported += 1;
      else summary.siteContent.skipped += 1;
    }

    for (const item of content.inbox) {
      const [result] = await connection.execute(
        'INSERT IGNORE INTO inbox (id, name, email, phone, service, message, attachment_name, created_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        inboxValues(item),
      );
      if (result.affectedRows) summary.inbox.imported += 1;
      else summary.inbox.skipped += 1;
    }

    for (const item of content.admissions) {
      const [result] = await connection.execute(
        'INSERT IGNORE INTO admissions (id, name, phone, email, courses, shift, mode, receipt_format, receipt_file_name, receipt_file_size, submitted_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        admissionValues(item),
      );
      if (result.affectedRows) summary.admissions.imported += 1;
      else summary.admissions.skipped += 1;
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  console.log('JSON to MySQL migration completed.');
  console.log(JSON.stringify(summary, null, 2));
}

try {
  await migrate();
} catch (error) {
  console.error(`Migration failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}

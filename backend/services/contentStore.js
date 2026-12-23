import { randomBytes } from 'node:crypto';
import pool from '../config/database.js';
import { DEFAULT_CONTENT, CONTENT_COLLECTIONS } from '../data/defaults.js';
import { persistUploadedImages } from './imageStorage.js';

const PRIVATE_COLLECTIONS = new Set(['inbox', 'admissions', 'subscribers', 'eventParticipants']);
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
    receiptImage: row.receipt_image || '',
    submittedAt: apiDate(row.submitted_at),
    status: row.status,
  };
}

function mapSubscriberRow(row) {
  return {
    id: row.id,
    email: row.email,
    subscribedAt: apiDate(row.subscribed_at),
    active: Boolean(row.active),
    source: row.source || 'website',
  };
}

function mapEventParticipantRow(row) {
  return { id: row.id, name: row.name, email: row.email, phone: row.phone || '', eventId: row.event_id, eventTitle: row.event_title, eventDate: row.event_date || '', eventTime: row.event_time || '', participantCount: Number(row.participant_count), message: row.message || '', submittedAt: apiDate(row.submitted_at), status: row.status };
}

async function readInbox(executor = pool) {
  const [rows] = await executor.query('SELECT id, name, email, phone, service, message, attachment_name, created_at, status FROM inbox ORDER BY created_at DESC, id DESC');
  return rows.map(mapInboxRow);
}

async function readAdmissions(executor = pool) {
  const [rows] = await executor.query('SELECT id, name, phone, email, courses, shift, mode, receipt_format, receipt_file_name, receipt_file_size, receipt_image, submitted_at, status FROM admissions ORDER BY submitted_at DESC, id DESC');
  return rows.map(mapAdmissionRow);
}

async function readSubscribers(executor = pool, activeOnly = false) {
  const [rows] = await executor.query(
    `SELECT id, email, subscribed_at, active, source FROM newsletter_subscribers ${activeOnly ? 'WHERE active = 1' : ''} ORDER BY subscribed_at DESC, id DESC`,
  );
  return rows.map(mapSubscriberRow);
}

async function readEventParticipants(executor = pool) {
  const [rows] = await executor.query('SELECT id, name, email, phone, event_id, event_title, event_date, event_time, participant_count, message, submitted_at, status FROM event_participants ORDER BY submitted_at DESC, id DESC');
  return rows.map(mapEventParticipantRow);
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
    `INSERT INTO admissions (id, name, phone, email, courses, shift, mode, receipt_format, receipt_file_name, receipt_file_size, receipt_image, submitted_at, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), phone=VALUES(phone), email=VALUES(email), courses=VALUES(courses), shift=VALUES(shift), mode=VALUES(mode), receipt_format=VALUES(receipt_format), receipt_file_name=VALUES(receipt_file_name), receipt_file_size=VALUES(receipt_file_size), receipt_image=VALUES(receipt_image), submitted_at=VALUES(submitted_at), status=VALUES(status)`,
    [String(item.id), item.name || '', item.phone || '', item.email || null, JSON.stringify(Array.isArray(item.courses) ? item.courses : []), item.shift || '', item.mode || '', item.receiptFormat || null, item.receiptFileName || null, Number(item.receiptFileSize || 0), item.receiptImage || null, sqlDate(item.submittedAt), item.status || 'pending'],
  );
}

async function insertEventParticipant(executor, item) {
  await executor.execute(
    `INSERT INTO event_participants (id, name, email, phone, event_id, event_title, event_date, event_time, participant_count, message, submitted_at, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), email=VALUES(email), phone=VALUES(phone), event_id=VALUES(event_id), event_title=VALUES(event_title), event_date=VALUES(event_date), event_time=VALUES(event_time), participant_count=VALUES(participant_count), message=VALUES(message), submitted_at=VALUES(submitted_at), status=VALUES(status)`,
    [String(item.id), item.name || '', item.email || '', item.phone || null, item.eventId || '', item.eventTitle || '', item.eventDate || null, item.eventTime || null, Number(item.participantCount || 1), item.message || null, sqlDate(item.submittedAt), item.status || 'pending'],
  );
}

async function insertSubscriber(executor, item) {
  const email = String(item.email || '').trim().toLowerCase();
  if (!email) throw new TypeError('Subscriber email is required.');
  await executor.execute(
    `INSERT INTO newsletter_subscribers (id, email, subscribed_at, active, source, unsubscribe_token)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE email=VALUES(email), subscribed_at=VALUES(subscribed_at), active=VALUES(active), source=VALUES(source)`,
    [String(item.id || makeId('subscriber')), email, sqlDate(item.subscribedAt), item.active === false ? 0 : 1, item.source || 'website', item.unsubscribeToken || randomBytes(32).toString('hex')],
  );
}

async function replacePrivateCollection(collection, items) {
  if (!Array.isArray(items)) throw new TypeError(`${collection} must be a list.`);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (collection === 'inbox') {
      for (const item of items) await insertInbox(connection, item);
    } else if (collection === 'subscribers') {
      for (const item of items) await insertSubscriber(connection, item);
    } else if (collection === 'eventParticipants') {
      for (const item of items) await insertEventParticipant(connection, item);
    } else {
      for (const item of items) await insertAdmission(connection, item);
    }

    const ids = items.map((item) => String(item.id));
    const table = collection === 'subscribers' ? 'newsletter_subscribers' : collection === 'eventParticipants' ? 'event_participants' : collection;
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

  await pool.query(`CREATE TABLE IF NOT EXISTS site_content (
    collection_key VARCHAR(64) NOT NULL PRIMARY KEY,
    content LONGTEXT NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS inbox (
    id VARCHAR(96) NOT NULL PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    email VARCHAR(320) NOT NULL,
    phone VARCHAR(64) NULL,
    service VARCHAR(160) NULL,
    message TEXT NOT NULL,
    attachment_name VARCHAR(255) NULL,
    created_at DATETIME NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'new',
    INDEX idx_inbox_created_at (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS admissions (
    id VARCHAR(96) NOT NULL PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    phone VARCHAR(64) NOT NULL,
    email VARCHAR(320) NULL,
    courses TEXT NOT NULL,
    shift VARCHAR(64) NOT NULL,
    mode VARCHAR(64) NOT NULL,
    receipt_format VARCHAR(64) NULL,
    receipt_file_name VARCHAR(255) NULL,
    receipt_file_size INT UNSIGNED NOT NULL DEFAULT 0,
    receipt_image TEXT NULL,
    submitted_at DATETIME NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'pending',
    INDEX idx_admissions_submitted_at (submitted_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  try {
    await pool.query('ALTER TABLE admissions ADD COLUMN receipt_image TEXT NULL AFTER receipt_file_size');
  } catch (error) {
    if (error?.errno !== 1060 && error?.code !== 'ER_DUP_FIELDNAME') throw error;
  }

  await pool.query(`CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id VARCHAR(96) NOT NULL PRIMARY KEY,
    email VARCHAR(320) NOT NULL UNIQUE,
    subscribed_at DATETIME NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1,
    source VARCHAR(64) NOT NULL DEFAULT 'website',
    unsubscribe_token CHAR(64) NOT NULL UNIQUE,
    INDEX idx_newsletter_active_subscribed (active, subscribed_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS newsletter_notification_log (
    subscriber_id VARCHAR(96) NOT NULL,
    event_id VARCHAR(128) NOT NULL,
    notification_type VARCHAR(32) NOT NULL,
    sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (subscriber_id, event_id, notification_type)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS event_participants (
    id VARCHAR(96) NOT NULL PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    email VARCHAR(320) NOT NULL,
    phone VARCHAR(64) NULL,
    event_id VARCHAR(128) NOT NULL,
    event_title VARCHAR(255) NOT NULL,
    event_date VARCHAR(128) NULL,
    event_time VARCHAR(128) NULL,
    participant_count INT UNSIGNED NOT NULL DEFAULT 1,
    message TEXT NULL,
    submitted_at DATETIME NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'pending',
    INDEX idx_event_participants_status_date (status, submitted_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  for (const column of [
    ['event_date', 'VARCHAR(128) NULL'],
    ['event_time', 'VARCHAR(128) NULL'],
  ]) {
    try {
      await pool.query(`ALTER TABLE event_participants ADD COLUMN ${column[0]} ${column[1]}`);
    } catch (error) {
      if (error?.errno !== 1060 && error?.code !== 'ER_DUP_FIELDNAME') throw error;
    }
  }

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
  if (collection === 'subscribers') return readSubscribers();
  if (collection === 'eventParticipants') return readEventParticipants();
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
          else if (collection === 'admissions') await insertAdmission(connection, item);
          else if (collection === 'subscribers') await insertSubscriber(connection, item);
          else await insertEventParticipant(connection, item);
        }
        const ids = rows.map((item) => String(item.id));
        const table = collection === 'subscribers' ? 'newsletter_subscribers' : collection === 'eventParticipants' ? 'event_participants' : collection;
        if (ids.length) await connection.execute(`DELETE FROM ${table} WHERE id NOT IN (${ids.map(() => '?').join(', ')})`, ids);
        else await connection.execute(`DELETE FROM ${table}`);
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
  const normalizedValue = await persistUploadedImages(value);
  const serializedValue = JSON.stringify(normalizedValue);
  if (Buffer.byteLength(serializedValue, 'utf8') > 3 * 1024 * 1024) {
    throw Object.assign(new Error('This content is too large to save. Please reduce its text or image size.'), { status: 413 });
  }
  await pool.execute(
    `INSERT INTO site_content (collection_key, content) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE content=VALUES(content), updated_at=CURRENT_TIMESTAMP`,
    [collection, serializedValue],
  );
  return normalizedValue;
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
  const persisted = await persistUploadedImages(application);
  const item = {
    ...persisted,
    id: persisted.id || makeId('admission'),
    submittedAt: persisted.submittedAt || new Date().toISOString(),
    status: persisted.status || 'pending',
  };
  await insertAdmission(pool, item);
  return item;
}

export async function appendEventParticipant(participant) {
  const item = { ...participant, id: participant.id || makeId('event-participant'), submittedAt: participant.submittedAt || new Date().toISOString(), status: 'pending' };
  await insertEventParticipant(pool, item);
  return item;
}

export async function appendNewsletterSubscriber(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const subscriber = {
    id: makeId('subscriber'),
    email: normalizedEmail,
    subscribedAt: new Date().toISOString(),
    active: true,
    source: 'website',
    unsubscribeToken: randomBytes(32).toString('hex'),
  };
  await insertSubscriber(pool, subscriber);
  const [rows] = await pool.execute(
    'SELECT id, email, subscribed_at, active, source FROM newsletter_subscribers WHERE email = ? LIMIT 1',
    [normalizedEmail],
  );
  return rows.length ? mapSubscriberRow(rows[0]) : null;
}

export async function readActiveNewsletterSubscribers() {
  const [rows] = await pool.query(
    'SELECT id, email, subscribed_at, active, source, unsubscribe_token FROM newsletter_subscribers WHERE active = 1 ORDER BY subscribed_at DESC, id DESC',
  );
  return rows.map((row) => ({ ...mapSubscriberRow(row), unsubscribeToken: row.unsubscribe_token }));
}

export async function hasNewsletterNotification(subscriberId, eventId, notificationType) {
  const [rows] = await pool.execute(
    'SELECT 1 FROM newsletter_notification_log WHERE subscriber_id = ? AND event_id = ? AND notification_type = ? LIMIT 1',
    [subscriberId, eventId, notificationType],
  );
  return rows.length > 0;
}

export async function recordNewsletterNotification(subscriberId, eventId, notificationType) {
  await pool.execute(
    'INSERT IGNORE INTO newsletter_notification_log (subscriber_id, event_id, notification_type) VALUES (?, ?, ?)',
    [subscriberId, eventId, notificationType],
  );
}

export async function unsubscribeNewsletterSubscriber(token) {
  const [result] = await pool.execute(
    'UPDATE newsletter_subscribers SET active = 0 WHERE unsubscribe_token = ?',
    [String(token || '')],
  );
  return result.affectedRows > 0;
}

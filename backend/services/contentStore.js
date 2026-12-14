import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_CONTENT, CONTENT_COLLECTIONS } from '../data/defaults.js';

const directory = dirname(fileURLToPath(import.meta.url));
const storePath = resolve(directory, '../data/content.json');
let writeQueue = Promise.resolve();

export async function initializeContentStore() {
  await mkdir(dirname(storePath), { recursive: true });
  try {
    await readFile(storePath, 'utf8');
  } catch {
    await persist(DEFAULT_CONTENT);
  }
}

export async function readAllContent() {
  const contents = await readFile(storePath, 'utf8');
  const parsed = JSON.parse(contents);
  return { ...structuredClone(DEFAULT_CONTENT), ...parsed };
}

export async function readCollection(collection) {
  if (!CONTENT_COLLECTIONS.has(collection)) return undefined;
  const content = await readAllContent();
  return content[collection];
}

async function persist(content) {
  const next = `${JSON.stringify(content, null, 2)}\n`;
  const tempPath = `${storePath}.tmp`;
  await writeFile(tempPath, next, 'utf8');
  await rename(tempPath, storePath);
}

export function writeContent(content) {
  writeQueue = writeQueue.then(() => persist(content));
  return writeQueue;
}

export async function saveCollection(collection, value) {
  if (!CONTENT_COLLECTIONS.has(collection)) return undefined;
  const content = await readAllContent();
  content[collection] = value;
  await writeContent(content);
  return value;
}

export async function appendInboxItem(inquiry) {
  const content = await readAllContent();
  const item = { ...inquiry, id: `inquiry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, createdAt: new Date().toISOString() };
  content.inbox = [item, ...(content.inbox || [])];
  await writeContent(content);
  return item;
}

export async function appendAdmission(application) {
  const content = await readAllContent();
  const item = { ...application, id: `admission-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` };
  content.admissions = [item, ...(content.admissions || [])];
  await writeContent(content);
  return item;
}

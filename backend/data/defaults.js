import { readFileSync } from 'node:fs';

const defaultsPath = new URL('./defaults.json', import.meta.url);

export const DEFAULT_CONTENT = JSON.parse(readFileSync(defaultsPath, 'utf8'));

export const CONTENT_COLLECTIONS = new Set(Object.keys(DEFAULT_CONTENT));

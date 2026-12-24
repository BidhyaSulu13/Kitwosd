import { useSyncExternalStore } from 'react';
import {
  ABOUT_SUMMARIES,
  ABOUT_PAGE_CONTENT,
  ARTICLES,
  CLIENTS,
  COURSES,
  MEDIA,
  MILESTONES,
  NAV_ITEMS,
  PROJECTS,
  SERVICES,
  SITE_INFO,
  TEAM_MEMBERS,
  WHY_KITWOSD,
} from '../data/kitwosd';
import { COURSE_DETAILS } from '../data/courseDetails';
import { EVENTS, EVENT_GALLERIES, EVENT_PHOTOS } from '../data/events';
import { RIBBON_CARDS } from '../data/homepage';
import { ADMISSION_CONTENT } from '../data/admission';
import { api, API_BASE, API_ORIGIN } from './api';

const initial = {
  settings: SITE_INFO,
  navigation: NAV_ITEMS,
  services: SERVICES,
  courses: COURSES,
  courseDetails: Object.entries(COURSE_DETAILS).map(([id, details]) => ({ id, ...details })),
  blog: ARTICLES,
  events: EVENTS,
  eventPhotos: EVENT_PHOTOS,
  eventGalleries: EVENT_GALLERIES,
  projects: PROJECTS,
  clients: CLIENTS,
  team: TEAM_MEMBERS,
  about: { summaries: ABOUT_SUMMARIES, reasons: WHY_KITWOSD, milestones: MILESTONES },
  aboutPage: ABOUT_PAGE_CONTENT,
  media: MEDIA,
  homeRibbon: RIBBON_CARDS,
  admission: ADMISSION_CONTENT,

  inbox: [],
  admissions: [],
  subscribers: [],
  eventParticipants: [],
};

const CONTENT_CACHE_KEY = 'kitwosd:public-content:v1';

function readCachedContent() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONTENT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const resolved = resolveUploadUrls(parsed);
    return {
      ...initial,
      ...resolved,
      aboutPage: withoutEyebrows(resolved.aboutPage || resolved.about?.page || initial.aboutPage),
    };
  } catch {
    return null;
  }
}

function writeCachedContent(content) {
  if (typeof window === 'undefined' || !content) return;
  try {
    window.localStorage.setItem(CONTENT_CACHE_KEY, JSON.stringify(content));
  } catch {
    // Ignore storage quota errors
  }
}

const cachedInitial = readCachedContent();
let snapshot = cachedInitial || initial;
if (cachedInitial) applyContent(cachedInitial);
let loading = false;
let loadError = '';
const listeners = new Set();
const clone = (value) => JSON.parse(JSON.stringify(value));
const resolveUploadUrls = (value) => {
  if (!API_ORIGIN) return value;
  if (typeof value === 'string') {
    return value.startsWith('/api/uploads/') ? `${API_ORIGIN}${value}` : value;
  }
  if (Array.isArray(value)) return value.map(resolveUploadUrls);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, resolveUploadUrls(entry)]));
};
const withoutEyebrows = (value) => {
  if (Array.isArray(value)) return value.map(withoutEyebrows);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !key.toLowerCase().includes('eyebrow'))
    .map(([key, entry]) => [key, withoutEyebrows(entry)]));
};

function replaceArray(target, value) {
  if (Array.isArray(value)) target.splice(0, target.length, ...clone(value));
}

function replaceObject(target, value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  Object.keys(target).forEach((key) => delete target[key]);
  Object.assign(target, clone(value));
}

function applyContent(content) {
  if (!content) return;
  if (content.settings) replaceObject(SITE_INFO, content.settings);
  if (content.navigation) replaceArray(NAV_ITEMS, content.navigation);
  if (content.services) replaceArray(SERVICES, content.services);
  if (content.courses) replaceArray(COURSES, content.courses);
  if (content.blog) replaceArray(ARTICLES, content.blog);
  if (content.events) replaceArray(EVENTS, content.events);
  if (content.eventPhotos) replaceArray(EVENT_PHOTOS, content.eventPhotos);
  if (content.eventGalleries) replaceObject(EVENT_GALLERIES, content.eventGalleries);
  if (content.projects) replaceArray(PROJECTS, content.projects);
  if (content.clients) replaceArray(CLIENTS, content.clients);
  if (content.team) replaceArray(TEAM_MEMBERS, content.team);
  if (content.media) replaceObject(MEDIA, content.media);
  if (content.homeRibbon) replaceArray(RIBBON_CARDS, content.homeRibbon);
  if (content.admission) replaceObject(ADMISSION_CONTENT, content.admission);
  if (content.about) {
    if (content.about.summaries) replaceObject(ABOUT_SUMMARIES, content.about.summaries);
    if (content.about.reasons) replaceArray(WHY_KITWOSD, content.about.reasons);
    if (content.about.milestones) replaceArray(MILESTONES, content.about.milestones);
  }
  if (Array.isArray(content.courseDetails)) {
    Object.keys(COURSE_DETAILS).forEach((key) => delete COURSE_DETAILS[key]);
    content.courseDetails.forEach(({ id, ...detail }) => { if (id) COURSE_DETAILS[id] = clone(detail); });
  }
}

function emit() { listeners.forEach((listener) => listener()); }

export function subscribeContent(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useContentSnapshot() {
  return useSyncExternalStore(subscribeContent, () => snapshot, () => initial);
}

export function getContentState() { return snapshot; }
export function getContentStatus() { return { loading, error: loadError }; }

export async function loadPublicContent() {
  if (loading) return;
  loading = true;
  loadError = '';
  emit();
  try {
    const serverContent = resolveUploadUrls(await api.getContent());
    writeCachedContent(serverContent);
    snapshot = { ...initial, ...serverContent, aboutPage: withoutEyebrows(serverContent.aboutPage || serverContent.about?.page || initial.aboutPage) };
    applyContent(snapshot);
  } catch (error) {
    loadError = error.message;
  } finally {
    loading = false;
    emit();
  }
}

export async function loadAdminContent() {
  const [rawContent, inbox, rawAdmissions, subscribers, eventParticipants] = await Promise.all([api.getContent(), api.getInbox(), api.getAdmissions(), api.getSubscribers(), api.getEventParticipants()]);
  const content = resolveUploadUrls(rawContent);
  const admissions = resolveUploadUrls(rawAdmissions);
  snapshot = { ...initial, ...content, aboutPage: withoutEyebrows(content.aboutPage || content.about?.page || initial.aboutPage), inbox, admissions, subscribers, eventParticipants };
  applyContent(snapshot);
  emit();
  return snapshot;
}

export async function saveObjectCollection(name, value) {
  const nextValue = name === 'aboutPage' ? withoutEyebrows(value) : value;
  await api.replaceCollection(name, nextValue);
  snapshot = { ...snapshot, [name]: clone(nextValue) };
  applyContent(snapshot);
  emit();
}

export async function saveArrayItem(name, index, value) {
  const items = [...(snapshot[name] || [])];
  if (index === null) await api.createItem(name, value);
  else await api.updateItem(name, items[index].id, value);
  const next = index === null ? [...items, value] : items.map((item, itemIndex) => itemIndex === index ? value : item);
  snapshot = { ...snapshot, [name]: next };
  applyContent(snapshot);
  emit();
}

export async function removeArrayItem(name, index) {
  const items = [...(snapshot[name] || [])];
  await api.deleteItem(name, items[index].id);
  snapshot = { ...snapshot, [name]: items.filter((_, itemIndex) => itemIndex !== index) };
  applyContent(snapshot);
  emit();
}

export async function addContactInquiry(inquiry) {
  // The contact endpoint validates and stores this as an inbox record.
  return fetch(`${API_BASE}/contact`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(inquiry),
  }).then(async (response) => {
    if (!response.ok) throw new Error('Unable to save the contact request.');
    return response.json();
  });
}

export async function addAdmissionApplication(application) {
  const response = await fetch(`${API_BASE}/admissions`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(application),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Unable to save the admission form.');
  return result;
}

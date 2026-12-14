import { createToken } from '../middleware/authMiddleware.js';
import Admission from '../models/Admission.js';
import Article from '../models/Article.js';
import Contact from '../models/Contact.js';
import Course from '../models/Course.js';
import Event from '../models/Event.js';
import Service from '../models/Service.js';
import TeamMember from '../models/TeamMember.js';

const MODEL_MAP = {
  services: Service,
  courses: Course,
  articles: Article,
  events: Event,
  team: TeamMember,
};

function slugify(value) {
  return (
    String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `item-${Date.now()}`
  );
}

export function adminLogin(req, res) {
  const expectedEmail = process.env.ADMIN_EMAIL || 'admin@gmail.com';
  const expectedPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const { email, password } = req.body || {};
  if (String(email || '').trim().toLowerCase() !== expectedEmail.toLowerCase() || password !== expectedPassword) {
    return res.status(401).json({ error: 'Invalid admin email or password.' });
  }
  return res.json({ token: createToken() });
}

export async function getOverview(_req, res) {
  const [services, courses, articles, events, team, admissions, contacts] = await Promise.all([
    Service.countDocuments(),
    Course.countDocuments(),
    Article.countDocuments(),
    Event.countDocuments(),
    TeamMember.countDocuments(),
    Admission.countDocuments(),
    Contact.countDocuments(),
  ]);
  res.json({ counts: { services, courses, articles, events, team, admissions, contacts } });
}

export async function getAdmissions(_req, res) {
  const rows = await Admission.find().sort({ createdAt: -1 }).lean();
  res.json(rows.map((r) => ({ ...r, id: r._id })));
}

export async function updateAdmissionStatus(req, res) {
  await Admission.findByIdAndUpdate(req.params.id, { status: req.body?.status || 'pending' });
  res.json({ ok: true });
}

export async function deleteAdmission(req, res) {
  await Admission.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
}

export async function getContacts(_req, res) {
  const rows = await Contact.find().sort({ createdAt: -1 }).lean();
  res.json(rows.map((r) => ({ ...r, id: r._id })));
}

export async function updateContactStatus(req, res) {
  await Contact.findByIdAndUpdate(req.params.id, { status: req.body?.status || 'read' });
  res.json({ ok: true });
}

export async function deleteContact(req, res) {
  await Contact.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
}

export async function listResource(req, res) {
  const Model = MODEL_MAP[req.params.resource];
  if (!Model) return res.status(404).json({ error: 'Unknown resource' });
  const rows = await Model.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
  return res.json(rows);
}

export async function createResource(req, res) {
  const { resource } = req.params;
  const Model = MODEL_MAP[resource];
  if (!Model) return res.status(404).json({ error: 'Unknown resource' });

  const body = req.body || {};
  const id = body.id || slugify(body.title || body.label || body.name);
  const payload = { ...body, id, sortOrder: 99 };

  if (resource === 'team') {
    payload.skills = Array.isArray(body.skills)
      ? body.skills
      : String(body.skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
  }

  const doc = await Model.findOneAndUpdate({ id }, payload, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  }).lean();
  return res.status(201).json(doc);
}

export async function deleteResource(req, res) {
  const Model = MODEL_MAP[req.params.resource];
  if (!Model) return res.status(404).json({ error: 'Unknown resource' });
  await Model.findOneAndDelete({ id: req.params.id });
  return res.json({ ok: true });
}

import Admission from '../models/Admission.js';
import Article from '../models/Article.js';
import Contact from '../models/Contact.js';
import Course from '../models/Course.js';
import Event from '../models/Event.js';
import Milestone from '../models/Milestone.js';
import Service from '../models/Service.js';
import TeamMember from '../models/TeamMember.js';

export function getHealth(_req, res) {
  res.json({ ok: true, timestamp: new Date().toISOString() });
}

export async function getSiteData(_req, res) {
  const [services, courses, articles, events, teamMembers, milestones] = await Promise.all([
    Service.find().sort({ sortOrder: 1 }).lean(),
    Course.find().sort({ sortOrder: 1 }).lean(),
    Article.find().sort({ sortOrder: 1 }).lean(),
    Event.find().sort({ sortOrder: 1 }).lean(),
    TeamMember.find().sort({ sortOrder: 1 }).lean(),
    Milestone.find().sort({ sortOrder: 1 }).lean(),
  ]);
  res.json({ services, courses, articles, events, teamMembers, milestones });
}

export async function createAdmission(req, res) {
  const { name, phone, email = '', courses, shift, mode, receiptFormat = '' } = req.body;
  if (!name || !phone || !shift || !mode) {
    return res.status(400).json({ error: 'Missing required admission fields.' });
  }

  let parsedCourses = [];
  try {
    parsedCourses = Array.isArray(courses) ? courses : JSON.parse(courses || '[]');
  } catch {
    parsedCourses = [String(courses || '')].filter(Boolean);
  }

  const receiptPath = req.file ? `/uploads/${req.file.filename}` : '';
  const doc = await Admission.create({
    name: String(name).trim(),
    phone: String(phone).trim(),
    email: String(email).trim(),
    courses: parsedCourses,
    shift: String(shift).trim(),
    mode: String(mode).trim(),
    receiptPath,
    receiptFormat: String(receiptFormat).trim(),
    status: 'pending',
  });

  return res.status(201).json({
    id: doc._id,
    receiptUrl: receiptPath,
    createdAt: doc.createdAt,
  });
}

export async function createContact(req, res) {
  const { name, email, phone = '', service = '', message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }

  const attachmentPath = req.file ? `/uploads/${req.file.filename}` : '';
  const doc = await Contact.create({
    name: String(name).trim(),
    email: String(email).trim(),
    phone: String(phone).trim(),
    service: String(service).trim(),
    message: String(message).trim(),
    attachmentPath,
    status: 'unread',
  });

  return res.status(201).json({
    id: doc._id,
    createdAt: doc.createdAt,
  });
}

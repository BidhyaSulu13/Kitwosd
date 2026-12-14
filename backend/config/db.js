import mongoose from 'mongoose';
import {
  ARTICLES,
  COURSES,
  MILESTONES,
  SERVICES,
  TEAM_MEMBERS,
} from '../../frontend/src/data/kitwosd.js';
import Article from '../models/Article.js';
import Course from '../models/Course.js';
import Event from '../models/Event.js';
import Milestone from '../models/Milestone.js';
import Service from '../models/Service.js';
import TeamMember from '../models/TeamMember.js';

const DEFAULT_EVENTS = [
  {
    id: 'web-portfolio-workshop',
    status: 'upcoming',
    format: 'Workshop',
    title: 'Build Your First Web Portfolio',
    startDate: '2027-01-16',
    endDate: '2027-01-16',
    time: '10:00 AM',
    location: 'Lalitpur · In person',
    summary: 'A practical workshop to shape your first project into a polished, shareable portfolio.',
    image: 'https://images.pexels.com/photos/6804068/pexels-photo-6804068.jpeg?auto=compress&cs=tinysrgb&w=1200',
  },
  {
    id: 'career-sprint-cohort',
    status: 'ongoing',
    format: 'Workshop',
    title: 'Full Stack Career Sprint',
    startDate: '2026-12-01',
    endDate: '2026-12-28',
    time: '02:00 PM',
    location: 'Lalitpur · Hybrid',
    summary: 'Hands-on sprint covering APIs, React architecture, and technical interview preparation.',
    image: 'https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&w=1200',
  },
  {
    id: 'ui-ux-critique-session',
    status: 'completed',
    format: 'Webinar',
    title: 'Product Design & UI Systems Session',
    startDate: '2026-10-14',
    endDate: '2026-10-14',
    time: '04:00 PM',
    location: 'Online',
    summary: 'Live design critique on component spacing, typography hierarchy, and responsive flows.',
    image: 'https://images.pexels.com/photos/4974912/pexels-photo-4974912.jpeg?auto=compress&cs=tinysrgb&w=1200',
  },
];

async function seedIfEmpty() {
  if ((await Service.countDocuments()) === 0) {
    await Service.insertMany(SERVICES.map((s, i) => ({ ...s, sortOrder: i })));
  }
  if ((await Course.countDocuments()) === 0) {
    await Course.insertMany(COURSES.map((c, i) => ({ ...c, sortOrder: i })));
  }
  if ((await Article.countDocuments()) === 0) {
    await Article.insertMany(ARTICLES.map((a, i) => ({ ...a, sortOrder: i })));
  }
  if ((await Event.countDocuments()) === 0) {
    await Event.insertMany(DEFAULT_EVENTS.map((e, i) => ({ ...e, sortOrder: i })));
  }
  if ((await TeamMember.countDocuments()) === 0) {
    await TeamMember.insertMany(TEAM_MEMBERS.map((m, i) => ({ ...m, sortOrder: i })));
  }
  if ((await Milestone.countDocuments()) === 0) {
    await Milestone.insertMany(MILESTONES.map((m, i) => ({ ...m, sortOrder: i })));
  }
}

export async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/kitwosd';
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
  await seedIfEmpty();
}

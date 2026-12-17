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
} from '../../frontend/src/data/kitwosd.js';
import { COURSE_DETAILS } from '../../frontend/src/data/courseDetails.js';
import { EVENTS, EVENT_GALLERIES, EVENT_PHOTOS } from '../../frontend/src/data/events.js';
import { STORY_CARDS } from '../../frontend/src/utils/aboutStoryConfig.js';
import { RIBBON_CARDS } from '../../frontend/src/data/homepage.js';
import { ADMISSION_CONTENT } from '../../frontend/src/data/admission.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

export const DEFAULT_CONTENT = {
  settings: clone(SITE_INFO),
  navigation: clone(NAV_ITEMS),
  services: clone(SERVICES),
  courses: clone(COURSES),
  courseDetails: Object.entries(COURSE_DETAILS).map(([id, details]) => ({ id, ...clone(details) })),
  blog: clone(ARTICLES),
  events: clone(EVENTS),
  eventPhotos: clone(EVENT_PHOTOS),
  eventGalleries: clone(EVENT_GALLERIES),
  projects: clone(PROJECTS),
  clients: clone(CLIENTS),
  team: clone(TEAM_MEMBERS),
  about: {
    summaries: clone(ABOUT_SUMMARIES),
    reasons: clone(WHY_KITWOSD),
    milestones: clone(MILESTONES),
    storyCards: clone(STORY_CARDS),
  },
  aboutPage: clone(ABOUT_PAGE_CONTENT),
  media: clone(MEDIA),
  homeRibbon: clone(RIBBON_CARDS),
  admission: clone(ADMISSION_CONTENT),
  admissions: [],
  subscribers: [],

  inbox: [],
};

export const CONTENT_COLLECTIONS = new Set(Object.keys(DEFAULT_CONTENT));

# Kitwosd Web Frontend

React 19 + Vite 8 + Tailwind CSS v4 frontend for **Kitwosd IT Support Center & Edu-kit Hub** (`kitwosd.com`), Lalitpur, Nepal.

## Scripts

- `npm run dev` — Start local Vite dev server
- `npm run build` — Build optimized production bundle to `dist/`
- `npm run lint` — Run ESLint across `src/`
- `npm run preview` — Preview the production build locally

## Structure

- `src/data/kitwosd.js` — Official services, Edu-kit courses, projects, team, milestones, blog articles, and contact info
- `src/components/Header.jsx` & `Navbar.jsx` — Collapsible utility bar, route-aware navigation, dropdown panels, and mobile drawer
- `src/components/SearchModal.jsx` — Lazy-loaded `Ctrl+K` quick search across services, courses, projects, team, and contact actions
- `src/components/home/` — Modular landing sections (`Hero`, `Services`, `Projects`, `Team`, `Courses`, `Articles`, `Contact`)
- `src/utils/embers.js` & `hooks.js` — Shared motion presets, cached WAAPI reveal choreography, and pointer/clipboard/dialog hooks

# Kitwosd backend

The backend is a separate Node.js API and can run in its own terminal. It has no third-party runtime dependencies.

## Run locally

Terminal 1:

```powershell
cd E:\Kitwosd\backend
npm run dev
```

Terminal 2:

```powershell
cd E:\Kitwosd\frontend
npm run dev
```

Open `http://localhost:5173`. The frontend proxies `/api` requests to the backend at `http://localhost:4000`.

Open `http://localhost:5173/admin` for the administrator dashboard. If signed out, it redirects to `/admin/login`.

The default local credentials are:

- Email: `kitwosditcenter@gmail.com`
- Password: `kitwosd@12345itcenter`

To override them, copy `.env.example` to `.env` and change `ADMIN_EMAIL` and `ADMIN_PASSWORD` before starting the backend.

The API seeds the current website content into `backend/data/content.json` on first start. Admin changes are persisted in that file. Keep it on persistent storage when deploying the backend.

## API layout

- `routes/` maps HTTP routes to controllers.
- `controllers/` validates login, contact requests, and content CRUD.
- `middleware/` enforces administrator sessions for content writes and the inbox.
- `services/` stores JSON content and manages in-memory login sessions.
- `data/defaults.js` seeds the backend from the current frontend content models.

The public site reads content from `GET /api/content`. Protected admin APIs use the HttpOnly session cookie from `/api/auth/login`. Content collections support `GET`, `PUT`, `POST`, item `PUT`, and item `DELETE` as appropriate.

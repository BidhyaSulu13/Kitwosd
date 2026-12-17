# Kitwosd backend

The backend is a separate Node.js API and uses the existing XAMPP MySQL database through `mysql2/promise`.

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

To configure the backend, copy `.env.example` to `.env` and set the `DB_*` values. Admin credentials can be overridden with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

### Newsletter and event email

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_FROM`, and `SMTP_PASSWORD` in the private `backend/.env` file. For Gmail, use `smtp.gmail.com`, port `465`, and the full sender email as both `SMTP_USER` and the address in `SMTP_FROM`. `SMTP_FROM` may include a display name, for example `"Kitwosd Events <sender@gmail.com>"`.

Use a Google App Password for `SMTP_PASSWORD`, not the account's normal password. Google requires 2-Step Verification before an App Password can be created. Keep `.env` private and never commit the App Password. Set `PUBLIC_SITE_URL` to the deployed website origin and `EVENT_REMINDER_TIMEZONE` to the event timezone. New event records trigger an announcement, and the backend checks every 15 minutes for events starting the next day. The backend must be running for these automatic emails to be sent. Notification records prevent duplicate sends after restarts.

Newsletter signups are stored as private subscriber records and appear under **Subscribed Users** in the admin panel. The public content API never returns subscriber email addresses.

## Import existing JSON content

Run the migration once before starting the backend:

```powershell
cd E:\Kitwosd\backend
npm run migrate:json
```

The migration validates `data/content.json`, creates a timestamped backup beside the original, and imports public content into `site_content`. Inbox and admission records go to their dedicated tables. It uses a transaction and skips records whose keys or IDs already exist, so it can be safely rerun. The original JSON file is never changed or deleted.

The backend seeds any missing public content keys from the frontend defaults without overwriting existing database records.

## API layout

- `routes/` maps HTTP routes to controllers.
- `controllers/` validates login, contact requests, and content CRUD.
- `middleware/` enforces administrator sessions for content writes and the inbox.
- `config/database.js` creates the MySQL connection pool.
- `services/` stores CMS content in MySQL and manages in-memory login sessions.
- `scripts/migrate-json-to-mysql.js` safely imports the legacy JSON content and private form records.
- `data/defaults.js` seeds the backend from the current frontend content models.

The public site reads content from `GET /api/content`. Protected admin APIs use the HttpOnly session cookie from `/api/auth/login`. Content collections support `GET`, `PUT`, `POST`, item `PUT`, and item `DELETE` as appropriate.

Admin image uploads are stored as files under the ignored `backend/uploads/` directory. CMS records store the resulting `/api/uploads/...` URL instead of embedding image bytes in MySQL content rows.

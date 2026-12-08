# EventSphere — Expo & Event Management System

🔗 **Live demo:** https://eventsphere-yasir.vercel.app
> Backend runs on a free tier, so the first load may take 30–60 seconds to wake up.

**Demo accounts:** see the table below.

A production-oriented MERN stack platform for managing expos: organizers run events, exhibitors apply for booths, and attendees register with digital QR tickets — all with real-time notifications and messaging.

## Tech Stack

| Layer    | Technologies |
|----------|--------------|
| Frontend | React 18, Vite, Tailwind CSS, Redux Toolkit, React Router DOM, Axios, React Hook Form, Zod, Recharts, Lucide React, Socket.IO Client, react-qr-code |
| Backend  | Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, Multer, Nodemailer, Socket.IO, Helmet, CORS, express-rate-limit, express-validator |
| Testing  | Jest, Supertest, mongodb-memory-server (API), React Testing Library (UI) |

## Project Structure

```
E-Project mern/
├── client/                  # React SPA (Vite)
│   └── src/
│       ├── components/      # Reusable UI (cards, modals, badges, pagination)
│       ├── layouts/         # PublicLayout, DashboardLayout (admin/exhibitor/attendee)
│       ├── pages/           # public/, auth/, admin/, exhibitor/, attendee/, shared/
│       ├── routes/          # ProtectedRoute (role-based)
│       ├── services/        # Axios API client + Socket.IO
│       ├── store/           # Redux Toolkit (auth, ui/toasts)
│       └── validations/     # Zod schemas
└── server/                  # Express API
    └── src/
        ├── config/          # env config, mongoose connection
        ├── models/          # 15 Mongoose schemas
        ├── repositories/    # Data-access layer (Mongoose only)
        ├── services/        # Business logic layer
        ├── controllers/     # HTTP request/response only
        ├── routes/          # REST endpoint definitions
        ├── middleware/      # auth, RBAC, ownership, upload, validation
        ├── validators/      # express-validator chains
        ├── utils/           # AppError, errorHandler, tokens, email, helpers
        └── seed/            # Demo data seeder
```

**Backend flow:** `Routes → Middleware → Controllers → Services → Repositories → MongoDB`

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### 1. Backend

```bash
cd server
cp .env.example .env        # edit JWT_SECRET and other values
npm install
npm run seed                # creates demo admin, expos, booths, sessions, users
npm run dev                 # API on http://localhost:5000
```

### 2. Frontend

```bash
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # App on http://localhost:5173
```

The Vite dev server proxies `/api` and `/uploads` to `localhost:5000`.

## Demo Accounts (created by `npm run seed`)

| Role      | Email                        | Password       |
|-----------|------------------------------|----------------|
| Admin     | `admin@eventsphere.demo`     | `Admin@123`    |
| Exhibitor | `exhibitor@eventsphere.demo` | `Exhibitor@123`|
| Attendee  | `attendee1..5@eventsphere.demo` | `Attendee@123` |

Seed data includes: 1 published expo (TechConnect 2026 Summit), 1 hall with 30 booths (interactive floor plan), 1 exhibitor with approved application + assigned booth, 3 sessions with a speaker, and 5 attendee registrations with QR tickets.

## Roles & Portals

- **Admin/Organizer** (`/admin`): dashboard analytics (Recharts), expo CRUD, exhibitor application review (approve/reject/assign booth), hall & booth management with visual floor plans, schedule management with conflict detection, attendee management + check-in + CSV export, reports & CSV downloads, feedback responses, announcements.
- **Exhibitor** (`/exhibitor`): company profile, apply to expos, track applications, reserve booths from floor plan, view neighboring exhibitors and message them, event schedule, notifications.
- **Attendee** (`/attendee`): browse/search/filter expos, register (capacity + duplicate checks), digital tickets with QR codes, session browsing + bookmarks, messages, notifications, feedback.

## API Overview

Base URL: `http://localhost:5000/api` — all responses `{ success, message, data }`.

| Area | Endpoints |
|------|-----------|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `GET/PUT /auth/me` |
| Expos | `GET /expos`, `GET /expos/:id`, `POST/PUT/DELETE /expos[/:id]` (admin), `POST /expos/:id/publish`, `POST /expos/:id/announce` |
| Exhibitors | `GET/PUT /exhibitors/me/profile`, `POST /exhibitors/apply`, `GET /exhibitors/me/applications`, `GET /exhibitors/profiles[/:id]` (public), `GET /exhibitors/admin/applications`, `POST /exhibitors/admin/applications/:id/review`, `GET /exhibitors/expos/:expoId/booths/:boothId/neighbors` |
| Booths | `GET /booths`, `/booths/halls`, `/booths/expo/:expoId/floor-plan`, `POST /booths/halls`, `POST /booths`, `POST /booths/expo/:expoId/hall/:hallId/bulk`, `PATCH /booths/:id/status` |
| Registrations | `POST /registrations/expos/:expoId/register`, `GET /registrations/me`, `GET /registrations/:id/ticket`, `GET /registrations` (admin), `POST /registrations/check-in`, `GET /registrations/export` |
| Sessions | `GET /sessions`, `/sessions/speakers`, `POST /sessions`, `PUT /sessions/:id`, `POST /sessions/:id/cancel`, `POST/DELETE /sessions/:sessionId/bookmark`, `GET /sessions/me/bookmarks` |
| Messaging | `POST /messages`, `GET /messages/threads`, `GET /messages/conversations/:userId` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| Feedback | `POST /feedback`, `GET /feedback` (admin), `POST /feedback/:id/respond` |
| Analytics | `GET /analytics/overview`, `/registration-chart`, `/expo-performance`, `/popular-sessions`, `/booth-occupancy`, `/attendee-report`, `/reports/:type.csv`, `/activity` |
| Uploads | `POST` multipart via expo/exhibitor endpoints; files served at `/uploads/*` |

See `server/src/routes/` for the authoritative endpoint list.

## Real-time (Socket.IO)

Clients connect with the JWT (`auth.token`). Events emitted:

- `notification` — pushed to `user:{id}` room on every notification
- `message` — new direct message
- `session.cancelled` — broadcast to `expo:{id}` room

Join an expo room client-side with `socket.emit('join-expo', expoId)`.

## Security

- bcrypt (cost 12) password hashing; passwords/OTPs never returned or logged
- JWT in httpOnly cookie + Bearer header; role middleware (`admin`/`exhibitor`/`attendee`)
- Ownership checks prevent cross-user record access
- Helmet, CORS (single origin, credentials), `express-mongo-sanitize`, rate limits (50/15min auth, 500/15min API)
- Multer: MIME whitelist + 5 MB limit + max 5 files
- MongoDB transactions for registration+ticket and application review+booth assignment
- Unique compound indexes enforce one-registration-per-user-per-expo, one-application-per-expo, unique booth numbers per hall

## Testing

```bash
cd server && npm test     # Jest + Supertest + mongodb-memory-server (16 tests)
cd client && npm test     # Jest + React Testing Library (3 tests)
```

## Environment Variables

See `server/.env.example` and `client/.env.example`. Key values:

| Var | Purpose |
|-----|---------|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Token signing secret (change in production) |
| `CLIENT_URL` | Allowed CORS origin |
| `BREVO_API_KEY`, `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME` | Brevo HTTP API email (used when set; required on Render free tier) |
| `SMTP_*` | Nodemailer SMTP fallback; without Brevo/SMTP, emails are logged to console (dev mode) |
| `VITE_API_URL` | Client API base (empty = use `/api` proxy) |

## Deployment

1. **Backend:** set all env vars (strong `JWT_SECRET`, production `MONGO_URI`, `CLIENT_URL`, `NODE_ENV=production`), `npm install --omit=dev`, `npm start` (or PM2: `pm2 start src/server.js --name eventsphere`).
2. **Frontend:** `npm run build`, serve `client/dist` via Nginx/Apache/CDN; configure SPA fallback to `index.html` and proxy `/api` + `/uploads` to the API.
3. **MongoDB:** use Atlas or a managed instance; run `npm run seed` once for demo data (optional in production).
4. **HTTPS:** terminate TLS at the reverse proxy; set `secure` cookies automatically via `NODE_ENV=production`.

## Deployment (Render + Vercel + Atlas)

Production topology: **React SPA on Vercel** → **Express + Socket.IO API on Render** → **MongoDB Atlas**.

### 1. MongoDB Atlas

1. Create a free **M0** cluster at <https://cloud.mongodb.com>.
2. Create a database user (Database Access → Add New Database User) and save the password.
3. Network Access → Add IP Address → allow `0.0.0.0/0` (Render/Vercel use dynamic IPs).
4. Connect → Drivers → copy the connection string, e.g.
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/eventsphere?retryWrites=true&w=majority`
   URL-encode special characters in the password (`@` → `%40`, `:` → `%3A`, `/` → `%2F`, etc.).

### 2. Backend on Render (Web Service)

- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start` (runs `node src/server.js`; listens on `process.env.PORT`)
- **Health Check Path:** `/api/health`

Environment variables to set in the Render dashboard:

| Var | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `MONGO_URI` | Atlas connection string from step 1 |
| `JWT_SECRET` | long random string |
| `JWT_EXPIRES_IN` | `7d` |
| `CLIENT_URL` | your Vercel URL, e.g. `https://eventsphere.vercel.app` |
| `SMTP_*` | optional — without it, password-reset emails are only logged |
| `CLOUDINARY_*` | optional — without it, uploads use Render's ephemeral disk |
| `DEMO_ADMIN_*` | optional — only used by `npm run seed` |

### 3. Frontend on Vercel

- Import the repo, set **Root Directory** to `client`.
- Framework preset: Vite (build `npm run build`, output `dist` — already configured).
- `vercel.json` includes the SPA rewrite so client-side routes don't 404.

Environment variables:

| Var | Value |
|-----|-------|
| `VITE_API_URL` | `https://<your-service>.onrender.com` (no `/api` suffix) |
| `VITE_SOCKET_URL` | optional — defaults to `VITE_API_URL` |

### 4. Seed the database

From your machine (not Render), with the Atlas URI in `server/.env`:

```bash
cd server
# set MONGO_URI=mongodb+srv://... in .env
npm run seed
```

### Notes

- Render's **free tier sleeps after ~15 min idle** — the first request after idle takes ~30–60 s to wake. Point an uptime monitor at `https://<service>.onrender.com/api/health` to keep it warm.
- Auth cookies are `SameSite=None; Secure` in production; the Bearer token in `localStorage` remains as a fallback if third-party cookies are blocked.
- Socket.IO runs on the same Render server — no separate service needed. Set `VITE_SOCKET_URL` only if sockets should hit a different origin.
- Render's disk is ephemeral: set `CLOUDINARY_*` for persistent uploads, or accept that `/uploads/*` files disappear on redeploy.

## License

Academic project — Aptech eProject. Demo data is clearly separated via the seed script.

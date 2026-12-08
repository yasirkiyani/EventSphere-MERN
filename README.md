# EventSphere — Expo & Event Management System

[![Live Demo](https://img.shields.io/badge/Live%20Demo-eventsphere--yasir.vercel.app-2563eb?style=for-the-badge)](https://eventsphere-yasir.vercel.app)

🔗 **Live demo:** https://eventsphere-yasir.vercel.app

> The backend runs on a free hosting tier, so the **first load may take 30–60 seconds** while the server wakes up. After that, the app responds normally.

A production-oriented **MERN stack** platform for managing expos and trade shows: organizers run events, exhibitors apply for booths, and attendees register with digital QR tickets — all with real-time notifications and messaging.

Built as an Aptech eProject (Diploma in IT Software Engineering).

## Highlights

- **Three role-based portals:** Admin/Organizer, Exhibitor, Attendee
- **Interactive booth floor plans** with application review, approval and booth assignment
- **Digital QR tickets** with capacity and duplicate-registration checks
- **Schedule management** with speaker assignment and time-conflict detection
- **Real-time notifications and direct messaging** (Socket.IO)
- **Analytics dashboard and CSV reports** (Recharts)
- **Secure password reset** with a time-limited email OTP (Brevo HTTP API)
- **Layered backend architecture** with transactions, role-based access control and test coverage

## Screenshots

> Add your screenshots to `docs/screenshots/` using these file names.

| Admin dashboard | Booth floor plan |
|---|---|
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Booth floor plan](docs/screenshots/floor-plan.png) |

| QR ticket | Attendee expo page |
|---|---|
| ![QR ticket](docs/screenshots/ticket.png) | ![Attendee expo page](docs/screenshots/attendee-expo.png) |

## Tech Stack

| Layer    | Technologies |
|----------|--------------|
| Frontend | React 18, Vite, Tailwind CSS, Redux Toolkit, React Router DOM, Axios, React Hook Form, Zod, Recharts, Lucide React, Socket.IO Client, react-qr-code |
| Backend  | Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, Multer, Nodemailer, Socket.IO, Helmet, CORS, express-rate-limit, express-validator |
| Testing  | Jest, Supertest, mongodb-memory-server (API), React Testing Library (UI) |
| Hosting  | Vercel (frontend), Render (API + Socket.IO), MongoDB Atlas (database), Brevo (email) |

## Project Structure

```
EventSphere-MERN/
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

For details on the authentication and password-reset flow, see [AUTHENTICATION.md](AUTHENTICATION.md).

## Quick Start (Local)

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

| Role      | Email                           | Password        |
|-----------|---------------------------------|-----------------|
| Admin     | `admin@eventsphere.demo`        | `Admin@123`     |
| Exhibitor | `exhibitor@eventsphere.demo`    | `Exhibitor@123` |
| Attendee  | `attendee1..5@eventsphere.demo` | `Attendee@123`  |

> These are public demo accounts on a shared demo database. Data may be reset at any time, so please do not store real information.

Seed data includes: 1 published expo (TechConnect 2026 Summit), 1 hall with 30 booths (interactive floor plan), 1 exhibitor with an approved application and assigned booth, 3 sessions with a speaker, and 5 attendee registrations with QR tickets.

## Roles & Portals

- **Admin/Organizer** (`/admin`): dashboard analytics (Recharts), expo CRUD, exhibitor application review (approve/reject/assign booth), hall & booth management with visual floor plans, schedule management with conflict detection, attendee management + check-in + CSV export, reports & CSV downloads, feedback responses, announcements.
- **Exhibitor** (`/exhibitor`): company profile, apply to expos, track applications, reserve booths from the floor plan, view neighboring exhibitors and message them, event schedule, notifications.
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
| Health | `GET /health` |

See `server/src/routes/` for the authoritative endpoint list.

## Real-time (Socket.IO)

Clients connect with the JWT (`auth.token`). Events emitted:

- `notification` — pushed to the `user:{id}` room on every notification
- `message` — new direct message
- `session.cancelled` — broadcast to the `expo:{id}` room

Join an expo room client-side with `socket.emit('join-expo', expoId)`.

## Security

- bcrypt (cost 12) password hashing; passwords are never returned or logged
- Password reset uses a hashed, time-limited OTP; OTPs are only written to the server log when no email provider is configured (local development mode)
- JWT in an httpOnly cookie plus a Bearer header; role middleware (`admin`/`exhibitor`/`attendee`)
- Ownership checks prevent cross-user record access
- Helmet, CORS (single origin, credentials), `express-mongo-sanitize`, rate limits (50/15min auth, 500/15min API)
- Multer: MIME whitelist + 5 MB limit + max 5 files
- MongoDB transactions for registration + ticket and application review + booth assignment
- Unique compound indexes enforce one registration per user per expo, one application per expo, and unique booth numbers per hall

## Testing

```bash
cd server && npm test     # Jest + Supertest + mongodb-memory-server
cd client && npm test     # Jest + React Testing Library
```

## Environment Variables

See `server/.env.example` and `client/.env.example`. Key values:

| Var | Purpose |
|-----|---------|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Token signing secret (use a long random value in production) |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLIENT_URL` | Allowed CORS origin |
| `BREVO_API_KEY`, `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME` | Brevo HTTP API email (used when set; needed on hosts that block SMTP, such as Render's free tier) |
| `SMTP_*` | Nodemailer SMTP fallback; without Brevo or SMTP, emails are logged to the console (dev mode) |
| `CLOUDINARY_*` | Optional persistent file uploads |
| `VITE_API_URL` | Client API base URL (empty = use the `/api` dev proxy) |
| `VITE_SOCKET_URL` | Optional Socket.IO origin (defaults to `VITE_API_URL`) |

## Deployment (Render + Vercel + Atlas)

Production topology: **React SPA on Vercel** → **Express + Socket.IO API on Render** → **MongoDB Atlas**.

### 1. MongoDB Atlas

1. Create a free **M0** cluster at <https://cloud.mongodb.com>.
2. Create a database user (Database Access → Add New Database User) and save the password.
3. Network Access → Add IP Address → allow `0.0.0.0/0` (Render and Vercel use dynamic IPs).
4. Connect → Drivers → copy the connection string, for example:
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
| `CLIENT_URL` | your Vercel URL, e.g. `https://eventsphere-yasir.vercel.app` (no trailing slash) |
| `BREVO_API_KEY` | Brevo API key (create it under SMTP & API → API Keys) |
| `MAIL_FROM_EMAIL` | a sender verified in Brevo |
| `MAIL_FROM_NAME` | e.g. `EventSphere` |
| `CLOUDINARY_*` | optional — without it, uploads use Render's ephemeral disk |
| `DEMO_ADMIN_*` | optional — only used by `npm run seed` |

> Render's free tier blocks outbound SMTP ports, so email is sent through the Brevo HTTP API. Do not set `SMTP_*` on Render free.

### 3. Frontend on Vercel

- Import the repo and set **Root Directory** to `client`.
- Framework preset: Vite (build `npm run build`, output `dist`).
- `vercel.json` includes the SPA rewrite so client-side routes don't return 404.

Environment variables:

| Var | Value |
|-----|-------|
| `VITE_API_URL` | `https://<your-service>.onrender.com` (no `/api` suffix) |
| `VITE_SOCKET_URL` | optional — defaults to `VITE_API_URL` |

Vite reads these at build time, so **redeploy** after changing them.

### 4. Seed the database

Run this from your own machine (not on Render), with the Atlas URI in `server/.env`:

```bash
cd server
# set MONGO_URI=mongodb+srv://... in .env
npm run seed
```

### Notes

- Render's **free tier sleeps after ~15 minutes idle**, so the first request afterwards takes ~30–60 seconds. Point an uptime monitor at `https://<service>.onrender.com/api/health` to keep it warm.
- Auth cookies are `SameSite=None; Secure` in production; the Bearer token in `localStorage` is kept as a fallback in case third-party cookies are blocked.
- Socket.IO runs on the same Render server, so no separate service is needed.
- Render's disk is ephemeral: set `CLOUDINARY_*` for persistent uploads, or accept that `/uploads/*` files disappear on redeploy.
- Emails sent from a Gmail address through Brevo may show a Gmail "be careful with this message" banner. Use a sender on your own authenticated domain (SPF/DKIM/DMARC) to remove it.

## License

Academic project — Aptech eProject. Demo data is clearly separated via the seed script.

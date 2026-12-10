# Authentication, Authorization & Roles — How It Works

This document explains how login, access control, and the three user roles
(`admin`, `exhibitor`, `attendee`) work in EventSphere, end to end.

---

## 1. Roles

Defined in `server/src/models/User.js`:

```js
role: { type: String, enum: ['admin', 'exhibitor', 'attendee'], default: 'attendee' }
```

| Role | Portal | Can do |
|------|--------|--------|
| `admin` | `/admin` | Manage expos, review exhibitor applications, booths/halls, schedule, attendees, check-in, reports, feedback — everything |
| `exhibitor` | `/exhibitor` | Company profile, apply to expos, reserve booths, message neighbors, schedule |
| `attendee` | `/attendee` | Browse expos, register, QR tickets, session bookmarks, messages, feedback |

**Important:** `admin` can *never* self-register. In `authService.register()`
(`server/src/services/authService.js`):

```js
const PUBLIC_ROLES = ['attendee', 'exhibitor'];
if (!PUBLIC_ROLES.includes(role)) role = 'attendee'; // silently downgrade
```

Even if someone posts `role: 'admin'` to `/auth/register`, the validator
(`body('role').isIn(['attendee','exhibitor'])`) and this downgrade both block it.
Admins are created only via `npm run seed` or directly in the DB.

---

## 2. Registration & Login Flow

### Register — `POST /api/auth/register`

`routes/authRoutes.js` → `v.register` (express-validator) → `handleValidation`
→ `authController.register` → `authService.register`

1. Role is whitelisted to `attendee`/`exhibitor` (see above).
2. Duplicate email check → `409 Email is already registered`.
3. `User.create()` — the `pre('save')` hook in `User.js` bcrypt-hashes the
   password (cost 12) before saving.
4. An `ActivityLog` entry `user.registered` is written.
5. A JWT is signed (`utils/token.js`): payload `{ id, role }`, secret
   `JWT_SECRET`, expiry `JWT_EXPIRES_IN` (default `7d`).
6. Token is returned in the body **and** set as an `httpOnly` cookie
   (`setAuthCookie` in `authController.js`) — the cookie can't be read by JS,
   which protects it from XSS.

### Login — `POST /api/auth/login`

1. `userRepo.findByEmail()` loads the user with `.select('+password')`
   (password field has `select: false` in the schema).
2. `user.matchPassword()` runs `bcrypt.compare`.
3. `user.isActive` must be true, else `403 Account is disabled`.
4. Same JWT + cookie as registration.

On the client, `authSlice.login` stores `token` and `user` in `localStorage`
and every Axios request sends `Authorization: Bearer <token>`
(`client/src/services/api.js`). The httpOnly cookie is a fallback — the
`protect` middleware accepts **either**.

---

## 3. Password Reset Flow

### Forgot — `POST /api/auth/forgot-password`

`authService.forgotPassword(email)`:

1. If the email doesn't exist → returns silently (does **not** reveal whether
   the account exists).
2. Generates a 6-digit OTP; only its **SHA-256 hash** is stored on the user
   (`resetPasswordOtp`, `resetPasswordOtpExpires` = now + 2 minutes). Both
   fields have `select: false`.
3. Emails the OTP to the user.
   - With `BREVO_API_KEY` set → real email via the Brevo HTTP API (works on
     hosts that block SMTP ports, e.g. Render free tier).
   - Otherwise with SMTP configured → real email via Nodemailer.
   - Without either (default dev) → the email is printed to the **server
     console** as `[MAIL:DEV]`. Copy the OTP from there to test.

### Reset — `POST /api/auth/reset-password`

1. Client sends `{ email, otp, password }`.
2. Server loads the user, verifies the OTP hash and expiry — invalid/expired → `400`.
3. `updateById` sets the new password and clears the OTP fields.
   - Password hashing on updates is handled by a `pre('findOneAndUpdate')`
     hook in `User.js`, because `findByIdAndUpdate` bypasses `pre('save')`.

---

## 4. Protecting Routes (Backend)

All in `server/src/middleware/auth.js`:

### `protect` — "are you logged in?"

```js
const token = extractToken(req);        // Bearer header OR httpOnly cookie
const decoded = jwt.verify(token, JWT_SECRET);
const user = await userRepo.findById(decoded.id);
if (!user || !user.isActive) → 401
req.user = user;                        // full Mongoose user doc
```

Applied per-route or per-router, e.g. `router.get('/me', protect, ...)`,
`router.use(protect)` for whole routers (messages, notifications).

### `authorize(...roles)` — "is your role allowed?"

Must run **after** `protect` (needs `req.user`):

```js
router.post('/', protect, authorize('admin'), ...);        // admin only
router.post('/expos/:expoId/register', protect, authorize('attendee'), ...);
router.get('/me/profile', protect, authorize('exhibitor', 'admin'), ...);
```

Wrong role → `403 Forbidden: insufficient role`.

### Ownership checks

Two layers:

- `middleware/ownership.js` exports `requireOwnership(getOwnerId)` — admin
  bypasses, otherwise `ownerId === req.user._id`.
- Several services enforce ownership directly, e.g.
  `exhibitorService.js` checks `application.exhibitor === userId` before
  allowing booth reservation / change requests, and `registrationService.js`
  checks ticket ownership.

---

## 5. Protecting Routes (Frontend)

`client/src/routes/ProtectedRoute.jsx`:

```jsx
<ProtectedRoute roles={['admin']}> ... </ProtectedRoute>
```

- No `user` in Redux → redirect to `/login`.
- `user.role` not in `roles` → redirect to that role's home
  (`/admin`, `/exhibitor`, `/attendee`).

Each role gets its own layout + nav in `App.jsx`
(`adminNav`, `exhibitorNav`, `attendeeNav`) rendered by `DashboardLayout`.

`authSlice` (Redux Toolkit) holds `{ user, token, loading, error }`, hydrated
from `localStorage` on reload. The Axios response interceptor clears stored
credentials and redirects to `/login` on any `401`.

> Frontend guards are UX only — the backend `protect`/`authorize` middleware
> is the real security boundary. Never trust the client.

---

## 6. Real-time Auth (Socket.IO)

`server/src/server.js` verifies the JWT during the Socket.IO handshake
(`socket.handshake.auth.token` or the `token` cookie) and stores the decoded
payload in `socket.data.user`. Unauthenticated sockets are rejected with
`unauthorized` before any events are handled.

---

## 7. Security Details Worth Knowing

- `password`, `resetPasswordOtp`, `resetPasswordOtpExpires` all have
  `select: false`; `User.toJSON()` also deletes them — they can never leak
  in API responses.
- bcrypt cost 12; OTPs are stored hashed (SHA-256), raw OTP only in the
  emailed message.
- Rate limits: 10 req/15min per IP on credential endpoints (login, register,
  forgot/reset password), 50/15min on the rest of `/api/auth`, 500/15min elsewhere.
- Account lockout: 5 consecutive failed logins lock the account for 15 minutes
  (`failedLoginAttempts`/`lockedUntil` on User, `select: false`). Successful
  login or password reset clears the counters. Errors stay generic
  ("Invalid credentials") so attempts don't reveal account details.
- Helmet, CORS restricted to `CLIENT_URL` with credentials, mongo-sanitize.
- JWT contains only `{ id, role }` — role is re-read from DB on every
  `protect` call, so role changes take effect immediately.

## 8. Quick Reference — Where Things Live

| Concern | File |
|---------|------|
| Role enum & password hooks | `server/src/models/User.js` |
| Register/login/reset logic | `server/src/services/authService.js` |
| JWT sign/verify, OTP helpers | `server/src/utils/token.js` |
| `protect` / `authorize` | `server/src/middleware/auth.js` |
| Ownership middleware | `server/src/middleware/ownership.js` |
| Auth endpoints | `server/src/routes/authRoutes.js` |
| Input validation | `server/src/validators/authValidator.js` |
| Email (Brevo/SMTP/console) | `server/src/utils/email.js` |
| Client API client + interceptors | `client/src/services/api.js` |
| Client auth state | `client/src/store/slices/authSlice.js` |
| Route guards | `client/src/routes/ProtectedRoute.jsx` |
| Role portals/nav | `client/src/App.jsx` |

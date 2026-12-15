# FixMyCampus: campus infrastructure issue tracker

Students and staff report broken things on campus (lights, taps, Wi‑Fi, furniture, safety hazards) with a photo and location. The admin assigns a technician, the technician updates progress, and the reporter confirms the fix with a rating. Every step is recorded.

**Stack:** React 18 (Vite) + React Bootstrap + Recharts · Node.js + Express · MongoDB + Mongoose · JWT authentication

---

## 1. Run it

**You need:** Node.js 18 or newer. MongoDB is optional (see below).

```bash
npm run install:all     # installs root, server and client packages
npm run dev             # starts the API (port 5000) and the web app (port 5173)
```

Open **http://localhost:5173**.

### About the database
- If MongoDB is running locally, the app uses `mongodb://127.0.0.1:27017/fixmycampus`.
- To use **MongoDB Atlas**, paste your connection string into `MONGO_URI` in `server/.env`.
- If no MongoDB is reachable, the server **automatically starts a built-in in-memory MongoDB**, so the demo still works. This needs internet the first time (it downloads MongoDB once). Data resets when the server restarts.
- When the database is empty, demo data is loaded automatically. Run `npm run seed` to reset it at any time.

### Demo accounts (one-click buttons on the sign-in page)

| Role | Email | Password |
|---|---|---|
| Admin | admin@campus.edu | admin123 |
| Technician (Electrical) | tech@campus.edu | tech123 |
| Student | student@campus.edu | student123 |
| Staff | staff@campus.edu | staff123 |

Other technicians: `plumber@`, `it@`, `civil@campus.edu`, all with password `tech123`.

---

## 2. Suggested demo for the examiner (about 5 minutes)

1. **Student:** sign in, click **Report issue**, pick a category, building, priority, attach a photo, submit. Note the ticket number (FMC‑00xx).
2. Open **All issues** and use the filters, search and **“I have this problem too”** votes.
3. **Admin:** sign out and sign in as admin. Click the 🔔 bell to see the new‑issue notification. Open the ticket, **assign a technician** (★ marks a matching specialist), change priority. Show the dashboard charts and the **Users** and **Buildings** pages.
4. **Technician:** sign in as `tech@campus.edu`. Open **My tasks**, click **Start work**, then **Mark as resolved** with a note and an “after” photo.
5. **Student:** sign in again. Open the ticket, **rate the fix** and close it, or click **It’s not fixed** to reopen. The **Activity** timeline shows the full history.

---

## 3. Features

- **Role‑based access:** student, staff, technician and admin, enforced on both the API and the UI
- **Issue reporting:** category, priority, building and room, in‑browser photo compression
- **Workflow:** Open → Assigned → In progress → Resolved → Closed, plus Rejected and Reopen
- **SLA tracking:** target fix time by priority (Critical 24 h, High 3 d, Medium 7 d, Low 14 d), with overdue flags
- **Collaboration:** comments, “me too” upvotes to surface duplicates, full activity timeline
- **Feedback loop:** the reporter rates the fix (1–5★) to close it, or reopens it
- **In‑app notifications:** new issue, assignment, status change, comment, reopen
- **Dashboards:** 30‑day reported vs resolved trend, status donut, category and building charts, technician workload, on‑time rate, average fix time, satisfaction
- **Admin tools:** user roles and deactivation, technician accounts, building management
- **Responsive UI:** sidebar on desktop, slide‑out menu and floating “report” button on mobile

---

## 4. Architecture

```
React (Vite, :5173)  ──/api──►  Express API (:5000)  ──►  MongoDB
   React Router                  JWT middleware            users, issues,
   React Bootstrap               role checks               buildings, counters,
   Recharts                      Mongoose models           notifications
```

### Data model (MongoDB collections)

| Collection | Key fields |
|---|---|
| `users` | name, email, password (bcrypt hash), role, department, specialization, active |
| `buildings` | name, code, type, floors |
| `issues` | ticketNo, title, description, category, priority, status, building → buildings, location, photo, reporter → users, assignee → users, upvotes[], comments[] (embedded), history[] (embedded audit log), dueAt, resolvedAt, rating |
| `notifications` | user, issue, title, message, read |
| `counters` | atomic sequence for ticket numbers |

### Folder structure

```
fixmycampus/
├── server/
│   ├── config/db.js           MongoDB connection with in-memory fallback
│   ├── middleware/auth.js     protect (JWT) + authorize(roles)
│   ├── models/                User, Issue, Building, Notification, Counter
│   ├── routes/                auth, issues, users, buildings, notifications, stats
│   ├── utils/                 constants, notify, seedData
│   ├── seed.js
│   └── server.js
└── client/src/
    ├── api/client.js          axios + token interceptor
    ├── context/               AuthContext, ToastContext
    ├── components/            Layout, Sidebar, NotificationBell, Badges, Panel, …
    ├── pages/                 Login, Register, Dashboard, Issues, IssueDetail,
    │                          ReportIssue, Users, Buildings, Profile
    ├── utils/                 constants, format, image compression
    └── index.css              design system
```

---

## 5. REST API

All routes except register and login need the header `Authorization: Bearer <token>`.

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| POST | /api/auth/register | public | Sign up (student or staff) |
| POST | /api/auth/login | public | Sign in, returns JWT |
| GET / PUT | /api/auth/me | any | Read / update profile |
| PUT | /api/auth/password | any | Change password |
| GET | /api/issues | any | List with filters: status, category, priority, building, q, scope, sort, page |
| POST | /api/issues | any | Report an issue |
| GET | /api/issues/:id | any | Issue with comments and history |
| PUT | /api/issues/:id | owner (while open), admin | Edit; admin can change priority |
| DELETE | /api/issues/:id | owner (while open), admin | Delete |
| POST | /api/issues/:id/assign | admin | Assign a technician |
| POST | /api/issues/:id/status | assignee, admin | Change status (with note) |
| POST | /api/issues/:id/feedback | reporter | Rate the fix and close |
| POST | /api/issues/:id/reopen | reporter, admin | Reopen with a reason |
| POST | /api/issues/:id/comments | any | Add a comment |
| POST | /api/issues/:id/upvote | any | Toggle “me too” |
| GET | /api/stats?scope=mine\|all | any | Dashboard analytics |
| GET / POST | /api/users | admin | List / create users |
| PUT | /api/users/:id | admin | Change role, deactivate |
| GET | /api/users/technicians | admin | Technicians with active workload |
| GET / POST / PUT / DELETE | /api/buildings | read: any, write: admin | Buildings |
| GET | /api/notifications | any | Latest notifications and unread count |
| POST | /api/notifications/read-all | any | Mark all as read |

---

## 6. Production build

```bash
npm run build     # builds client/dist
npm start         # Express serves the API and the React app on port 5000
```

## Troubleshooting

- **“Can’t reach the server”:** the API isn’t running. Check the terminal running `npm run dev` for errors.
- **MongoDB connection failed:** the server falls back to the in-memory DB automatically. To keep data permanently, install MongoDB or use an Atlas URI in `server/.env`.
- **Port already in use:** change `PORT` in `server/.env` and the proxy target in `client/vite.config.js`.

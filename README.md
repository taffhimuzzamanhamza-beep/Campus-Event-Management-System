# UniEvents — College Event & Registration Management System

A full-stack **College Event & Registration Management Platform** built with **Node.js, Express, MongoDB Atlas (Mongoose), React, Vite, and Tailwind CSS**. Designed for seamless deployment on **MongoDB Atlas + Render + Vercel**.

## Key Features

### Authentication & Roles
- Student registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) for all roles.
- Secure password hashing with `bcryptjs`.
- Stateless JWT authentication (`Authorization: Bearer <token>`).
- Three roles: **`student`**, **`organizer`**, and **`admin`**.
- Self-registration always forces the `student` role — organizer/admin accounts are provisioned by administrators.

### Event Management
- Create events with **title, description, venue, start/end date & time, duration, registration deadline, maximum capacity, category, level, tags, host name, and cancellation policy**.
- Update or cancel events (with optional cancellation reason + automatic notifications to registered students).
- Filter **upcoming**, **past**, **cancelled**, or **all** events.
- Search events by **title, category, venue, host, tags, or date**.
- Strict authorization: admins can manage all events and assign organizers; organizers can **only** manage events they created or were explicitly authorized to manage.

### Event Registration
- Students register for upcoming events with **atomic seat reservation** (`findOneAndUpdate` with `$lt: ['$registeredCount', '$maxCapacity']`) to prevent overbooking even under concurrent requests.
- Duplicate active registrations prevented both in application logic and via a **partial unique MongoDB index** on `{ event: 1, student: 1 }`.
- Rejects registrations after the **registration deadline**, for **past/cancelled events**, or when the **event is full**.
- Allows students to cancel their own registrations when permitted (before event start and deadline, or if event is cancelled), atomically freeing the seat.

### Organizer Dashboard & Admin Console
- Organizer dashboard displaying only authorized events with total registrations, available seats, fill rate, and registration status (`open`, `full`, `deadline_passed`, `past`, `cancelled`).
- Attendee list with **search by student name, email, roll number, or department**, status filter, attendance/completion tracking, **certificate issuance**, and **CSV export**.
- Admin dashboard with platform-wide stats, category breakdown, full user & role management, and organizer assignment per event.
- In-app notifications for registration confirmations, cancellations, organizer assignments, and issued certificates.

### Security & Validation
- Students can view only their own registrations.
- Organizers receive `403 Forbidden` when trying to view/edit/cancel events they aren't authorized to manage.
- Strict date & capacity validation via `zod` + Mongoose (capacity cannot be lowered below `registeredCount`, deadline must be on/before event date).
- Meaningful structured JSON errors for invalid ObjectIds (`400`), validation failures (`400`), unauthenticated (`401`), unauthorized (`403`), not found (`404`), duplicate registrations (`409`), and full events (`409`).
- `helmet`, CORS origin allowlist, `express-rate-limit` on auth endpoints, and CSV formula-injection protection.

---

## Project Structure

```text
CampusEventManagementSystem/
├── backend/              # Express + Mongoose REST API (Deploy to Render)
│   ├── src/
│   │   ├── config/       # env.js, db.js
│   │   ├── controllers/  # auth, event, registration, dashboard, admin, notification
│   │   ├── middleware/   # auth.js, validate.js, errorHandler.js
│   │   ├── models/       # User, Event, Registration, Notification
│   │   ├── routes/       # Express routers
│   │   ├── seed/         # Idempotent seed script (seed.js)
│   │   ├── utils/        # errors, validators, eventHelpers, csv, notifications
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── api.smoke.test.js
│   ├── .env.example
│   └── package.json
├── frontend/             # React 19 + Vite + Tailwind CSS v4 (Deploy to Vercel)
│   ├── src/
│   │   ├── api/          # client.js
│   │   ├── components/   # Layout, EventCard, EventFormModal, ConfirmModal, StatusBadge, EmptyState
│   │   ├── context/      # AuthContext, ToastContext
│   │   ├── pages/        # Student, Organizer, Admin, Browse, Details, Profile, Notifications, Auth
│   │   ├── utils/        # format.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vercel.json       # SPA fallback rewrite
│   ├── .env.example
│   └── package.json
└── render.yaml           # Optional Render Blueprint
```

---

## API Endpoints

### Required Core Endpoints
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events` | Admin / Organizer | Create an event |
| `GET` | `/api/events` | Public (enriched if logged in) | List/search events (`?search=`, `?category=`, `?date=`, `?status=upcoming\|past\|cancelled\|all`, `?sort=`) |
| `GET` | `/api/events/:id` | Public (enriched if logged in) | Event details with seat counts & registration status |
| `PUT` | `/api/events/:id` | Admin / Authorized Organizer | Update an event |
| `POST` | `/api/events/:id/register` | Student | Register for an upcoming event |
| `GET` | `/api/registrations/my` | Authenticated | View own registrations |
| `GET` | `/api/events/:id/registrations` | Admin / Authorized Organizer | View & search attendees (`?search=`, `?status=`) |
| `DELETE` | `/api/registrations/:id` | Owning Student / Admin | Cancel a registration when permitted |

### Additional Endpoints
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Student signup |
| `POST` | `/api/auth/login` | Public | Login for any role |
| `GET` / `PUT` | `/api/auth/me` | Authenticated | View / update profile |
| `PATCH` | `/api/events/:id/cancel` | Admin / Authorized Organizer | Cancel event & notify students |
| `PUT` | `/api/events/:id/organizers` | Admin | Assign/remove authorized organizers |
| `DELETE` | `/api/events/:id` | Admin | Delete event and its registrations |
| `PATCH` | `/api/events/:id/registrations/:regId/status` | Admin / Authorized Organizer | Mark attended/completed & issue certificates |
| `GET` | `/api/events/:id/registrations/export` | Admin / Authorized Organizer | Export attendee list as CSV |
| `GET` | `/api/dashboard/student` | Authenticated | Student KPIs & featured events |
| `GET` | `/api/dashboard/organizer` | Organizer / Admin | Authorized events & registration KPIs |
| `GET` | `/api/dashboard/admin` | Admin | System-wide stats & category breakdown |
| `GET` / `POST` | `/api/admin/users` | Admin | List / create users |
| `PATCH` | `/api/admin/users/:id/role` | Admin | Update user role or active status |
| `GET` / `PATCH` | `/api/notifications` | Authenticated | View notifications & mark read |
| `GET` | `/api/health` | Public | Health check for Render |

---

## Local Development Setup

### 1. Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB Atlas URI, JWT_SECRET, and ADMIN_EMAIL / ADMIN_PASSWORD
npm install
npm run seed      # Creates only the admin account (hamza@gmail.com)
npm run dev       # Starts API on http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev       # Starts React app on http://localhost:5173 (proxies /api -> :5000)
```

### Admin & Organizer Account Setup
No demo accounts are included.
- **Admin account** is created from `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (defaulting to `hamza@gmail.com` / `Hamza@12` in `npm run seed`, and also auto-created on server startup when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in environment variables).
- **Organizer accounts**: Sign in as Admin, open **Users & Roles** (`/admin/users`), and click **Create Organizer / User** with role `Organizer`. You can then assign each organizer to specific events so they can manage only the events they are authorized for.
- **Student accounts**: Students self-register from `/register`.

---

## Deployment Guide: MongoDB Atlas + Render + Vercel

### Step 1: MongoDB Atlas
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with Read/Write permissions.
3. Under **Network Access**, add `0.0.0.0/0` (required so Render's dynamic IPs can connect).
4. Click **Connect → Drivers** and copy your connection string. Add the database name `campus_events` before the `?`:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/campus_events?retryWrites=true&w=majority
   ```

### Step 2: Backend on Render
1. Push this repository to GitHub.
2. In [Render](https://render.com), click **New → Web Service** and select your repo (or use **Blueprint** with `render.yaml`).
3. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add Environment Variables:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = your MongoDB Atlas URI
   - `JWT_SECRET` = a long random secret string (32+ characters)
   - `JWT_EXPIRES_IN` = `7d`
   - `CLIENT_URL` = your Vercel URL once deployed (e.g. `https://your-app.vercel.app`) — you can add comma-separated origins, e.g. `https://your-app.vercel.app,http://localhost:5173`
   - `ADMIN_NAME` = `Hamza`
   - `ADMIN_EMAIL` = `hamza@gmail.com`
   - `ADMIN_PASSWORD` = `Hamza@12`
5. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns `"database": "connected"`. The server automatically creates the admin account on first boot if it doesn't exist yet (no Render Shell required!).
6. *(Optional)* You can also create the admin account locally via `cd backend && npm run seed`.

### Step 3: Frontend on Vercel
1. In [Vercel](https://vercel.com), click **Add New → Project** and import the same GitHub repo.
2. Configure:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variable:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api` *(include `/api`, no trailing slash)*
4. Deploy! `frontend/vercel.json` is already configured for SPA client-side routing.
5. Go back to **Render → Environment** and update `CLIENT_URL` to match your exact Vercel production URL, then redeploy the backend service if needed.

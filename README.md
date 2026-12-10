# MediQueue – Smart Hospital Appointment & Queue Management System

MediQueue is a full-stack MERN healthcare SaaS platform that streamlines hospital outpatient scheduling, digital token issuance, real-time queue synchronization, QR code check-in, AI-ready waiting-time prediction, smart waiting lists, and operational analytics.

---

## Features

- **4 Role-Based Portals**: Patient Portal, Doctor Console, Receptionist Desk, and Hospital Admin Command.
- **Appointment Management**: Doctor search, department filtering, live slot availability checks, booking, rescheduling, cancellation, and partial unique MongoDB indexes preventing double bookings and conflicting patient visits.
- **Digital Token & QR Check-In**: Atomic daily queue tokens (`Counter` sequence) + HMAC-signed scannable QR Check-In Passes verified by receptionists.
- **Real-Time Queue & Socket.IO**: Live updates for queue positions, current serving token, doctor availability, breaks, and consultation delays without page refresh; shared boards emit anonymized token data only.
- **AI-Ready Wait Time Prediction**: Weighted statistical engine using historical consultation durations, doctor averages, department turnaround, time-of-day load, delays, and breaks (with an optional external ML adapter hook).
- **Smart Rescheduling & Smart Waiting List**: Detects doctor unavailability to recommend alternative slots (with explicit patient confirmation) and atomically offers cancelled slots to eligible waiting-list patients.
- **Multi-Channel Notifications**: In-app notifications + Socket.IO real-time alerts + optional Nodemailer SMTP email and Firebase Cloud Messaging push (gracefully disabled if credentials are absent).
- **Peak-Hour Analytics**: Recharts visualizations for peak hours, department workload, completion/cancellation/no-show rates, average wait time, and doctor utilization.
- **Multilingual UI**: Full English (`EN`) and Hindi (`हिं`) support via structured translation dictionaries.
- **Security & Auditing**: Helmet, multi-origin CORS with credentials, rate limiting, HTTP-only JWT cookies, bcrypt password hashing, `express-validator` input validation, strict RBAC, and `AuditLog` trails.

---

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Axios, Socket.IO Client, Lucide React, Recharts, React Hot Toast, QRCode
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, Socket.IO, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `express-validator`, `helmet`, `express-rate-limit`, `multer`, `nodemailer`, `qrcode`, `firebase-admin`

---

## Folder Structure

```
MediQueue/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Reusable UI, QR scanner, BrandLogo, LanguageToggle
│   │   ├── context/            # AuthContext, HospitalContext, LanguageContext
│   │   ├── i18n/               # English & Hindi translations
│   │   ├── layouts/            # Public, Patient, Doctor, Receptionist, Admin layouts
│   │   ├── pages/              # Public & role-specific dashboard pages
│   │   └── services/           # Axios API client, Auth/Hospital services, Socket.IO client
│   ├── .env.example
│   └── vercel.json             # Vercel SPA rewrite configuration
├── server/                     # Express + MongoDB + Socket.IO backend
│   ├── src/
│   │   ├── config/             # env.js, db.js, socket.js
│   │   ├── controllers/        # Auth, User, Patient, Doctor, Department, Appointment, Queue, Notification, MedicalRecord, Waitlist, Admin
│   │   ├── middleware/         # authMiddleware (JWT/RBAC), validateMiddleware, uploadMiddleware, errorMiddleware
│   │   ├── models/             # User, Patient, Doctor, Department, Appointment, Queue, Notification, MedicalRecord, AuditLog, Counter, WaitlistEntry, RescheduleOffer, SystemSettings
│   │   ├── routes/             # REST API route definitions
│   │   ├── scripts/            # Database seed script (seed.js)
│   │   ├── services/           # Queue, Prediction, Waitlist, Reschedule, QR, Notification, Audit, Storage, Realtime
│   │   ├── utils/              # ApiError, asyncHandler, jwt, pagination, transaction
│   │   ├── app.js
│   │   └── server.js
│   └── .env.example
├── .env.example
├── .gitignore
├── render.yaml                 # Render backend deployment blueprint
└── README.md
```

---

## Installation Instructions

```bash
# 1. Install backend dependencies
cd MediQueue/server
npm install

# 2. Install frontend dependencies
cd ../client
npm install
```

---

## Environment Variable Setup

Never commit `.env` files. Copy the example templates and populate your own values:

1. **Backend** (`MediQueue/server/.env`):
   - `PORT=5000`
   - `NODE_ENV=development` (use `production` on Render)
   - `MONGODB_URI=` MongoDB local or MongoDB Atlas connection string
   - `JWT_SECRET=` strong random secret (64+ characters)
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=http://localhost:5173` (comma-separated origins in production, e.g. `https://your-app.vercel.app`)
   - `COOKIE_SECRET=` strong random cookie secret
   - Optional integrations (leave blank to disable gracefully): `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `ML_PREDICTION_URL`

2. **Frontend** (`MediQueue/client/.env`):
   - `VITE_API_URL=http://localhost:5000/api`

---

## Running Locally

### Backend
```bash
cd MediQueue/server
npm run dev
```

### Frontend
```bash
cd MediQueue/client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Demo Account Setup (Database Seed)

Populate MongoDB with sample departments, doctors, patients, staff, appointments, and active queue entries:

```bash
cd MediQueue/server
# Set SEED_DEMO_PASSWORD=<your-demo-password> in server/.env (min 8 chars)
npm run seed
```

Seeded accounts created by `seed.js`:
- **Patient**: `patient@mediqueue.org`
- **Doctor**: `doctor@mediqueue.org`
- **Receptionist**: `reception@mediqueue.org`
- **Admin**: `admin@mediqueue.org`

---

## API Overview

- `GET /api/health` – Server, MongoDB, and optional integration status
- `/api/auth` – `POST /register`, `POST /login`, `POST /logout`, `GET /me`, `PATCH /change-password`
- `/api/users` – User profile & Admin staff management (`GET /`, `POST /`, `PATCH /:id/status`)
- `/api/patients` – Own profile (`GET/PATCH /me`), search (`GET /`), desk registration (`POST /`)
- `/api/doctors` – Directory (`GET /`), slot availability (`GET /:id/slots`), availability/breaks/delays (`/me/*`), admin creation (`POST /`)
- `/api/departments` – Public list (`GET /`), Admin create/update (`POST /`, `PATCH /:id`)
- `/api/appointments` – Book, list (paginated), cancel, reschedule, check-in, consultation status, QR pass (`GET /:id/qr`), QR check-in (`POST /qr-check-in`), smart reschedule (`/smart-reschedule/*`, `/reschedule-offers/*`)
- `/api/queue` – Wait prediction (`GET /predict`), patient queue (`GET /my`), doctor queue (`GET /doctor`), desk queues (`GET /`), token generation, priority/status updates
- `/api/waitlist` – Join waitlist (`POST /`), list own (`GET /my`), atomic accept/reject (`POST /:id/accept`, `POST /:id/reject`)
- `/api/notifications` – List, mark read, register FCM device, send reminders
- `/api/medical-records` – Strict RBAC + audit-logged clinical records with Multer attachments
- `/api/admin` – Peak-hour analytics (`GET /analytics`), reports (`GET /reports`), audit logs (`GET /audit-logs`), settings (`GET/PATCH /settings`)

---

## Database Information

Uses **MongoDB** with **Mongoose** (`User`, `Patient`, `Doctor`, `Department`, `Appointment`, `Queue`, `Counter`, `Notification`, `MedicalRecord`, `AuditLog`, `WaitlistEntry`, `RescheduleOffer`, `SystemSettings`). Partial unique indexes on `Appointment` prevent doctor double-booking and patient slot collisions; `Counter` guarantees atomic daily token sequences.

### Connecting MongoDB Atlas
1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user and allow network access (for Render, allow `0.0.0.0/0` or Render's outbound IPs).
3. Copy the SRV connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/mediqueue?retryWrites=true&w=majority`) into `MONGODB_URI`.

---

## Deployment Instructions

### Backend on Render
1. Connect your repository to [Render](https://render.com) (auto-detected via `render.yaml`, or create a Web Service with Root Directory `server`, Build Command `npm install`, Start Command `npm start`).
2. Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `COOKIE_SECRET`, and `CLIENT_URL=https://your-frontend.vercel.app`.
3. Verify `GET https://<your-render-service>.onrender.com/api/health`.

### Frontend on Vercel
1. Import your repository in [Vercel](https://vercel.com) with Root Directory set to `client`.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`). `client/vercel.json` handles SPA routing.
3. Add environment variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
4. Deploy and ensure `CLIENT_URL` on Render matches your Vercel domain so CORS and HTTP-only cookies work across origins.

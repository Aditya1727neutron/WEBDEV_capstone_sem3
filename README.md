# ClinicQ — Smart Clinic Appointment, Live Queue & Digital Prescription Platform

A full-stack MERN platform designed for small and mid-size clinics in India to eliminate paper registers, phone-call double bookings, and waiting-room uncertainty. Patients book conflict-free time slots and pay online, receptionists manage walk-ins and live queues, doctors consult and issue downloadable PDF prescriptions, and clinic administrators track operations and revenue analytics.

---

## A. Problem Statement

### The Problem
Small and mid-size outpatient clinics across India frequently rely on handwritten paper registers, manual phone bookings, and unorganized waiting areas. This creates operational pain points for every stakeholder:
- **Double-bookings & slot clashes:** Manual scheduling leads to overlapping appointments for the same doctor and time slot.
- **Opaque waiting rooms:** Patients arrive on time but sit for hours with no visibility into how many people are ahead of them or when their turn will arrive.
- **Walk-in vs. pre-booked friction:** Receptionists struggle to merge walk-in arrivals cleanly with online bookings into a single sequential token queue.
- **Lost paper prescriptions & reports:** Handwritten prescriptions are difficult to read and easy to misplace, and doctors lack quick access to prior diagnoses and uploaded lab reports.

### Target Users
1. **Patients:** Individuals booking consultations, tracking real-time token wait times, paying online, uploading lab reports, and downloading prescriptions.
2. **Doctors:** Specialists managing weekly schedules, planned leaves, active consultations, patient history, and digital prescriptions.
3. **Receptionists:** Front-desk coordinators checking in arriving patients, onboarding walk-ins, issuing sequential tokens, and recording cash payments.
4. **Clinic Administrators:** Clinic owners/managers onboarding doctors and receptionists, organizing departments, controlling user access, and monitoring revenue and utilization analytics.

### Real-World Use Case
A multi-specialty neighborhood clinic (e.g., Cardiology, Dermatology, General Medicine) uses ClinicQ so patients reserve open 15-minute slots from home, receive automated confirmation and reminder emails, walk into the clinic and get checked in with Token `#2`, watch their live wait estimate update in real time on their phone as Token `#1` completes, receive a printed/PDF digital prescription immediately after consultation, and give clinic management real-time visibility into daily footfall and monthly revenue.

---

## B. Solution & Technology Stack

### Key Features
- **JWT Authentication & Role-Based Access Control (RBAC):** Distinct authorization guards and query-level data scoping across `admin`, `doctor`, `receptionist`, and `patient`.
- **Doctor Search & Filtering:** Search doctors by name/specialty and filter by department, maximum consultation fee, and pagination.
- **Dynamic Slot Generation & Concurrency-Safe Booking:** Slots are computed dynamically from doctor `weeklyAvailability`, minus `leaveDates`, minus booked slots, excluding past times. A MongoDB **partial unique index** on `{ doctor, date, slotStart }` (active statuses) guarantees zero double bookings even under concurrent requests (returning HTTP `409 Conflict`).
- **Online Razorpay + Cash Payments & 10-Min Auto-Expiry:** Razorpay order creation and server-side HMAC-SHA256 signature verification (plus local demo payment fallback when Razorpay keys are omitted), desk cash recording, and a `node-cron` job that automatically cancels unpaid online bookings older than 10 minutes.
- **Real-Time Live Queue (`Socket.io`):** Per-doctor/date WebSocket rooms (`doctor:{id}:{date}`) broadcast `queueUpdated` events on check-in, walk-in, call-next, and completion, displaying live position and estimated wait time (`patientsAhead × slotDurationMins`).
- **Digital Prescriptions (PDFKit):** Doctors prescribe structured diagnosis, medicine rows, advice, and follow-up dates; authorized users download clinic-branded A4 PDFs.
- **Medical Report Uploads (`Multer` + `Cloudinary`):** Patients upload PDFs/images linked to their profile or appointments (with automatic local `/uploads` fallback when Cloudinary credentials are not set).
- **Email Notifications & Reminders (`Nodemailer` + `node-cron`):** Automated confirmation/cancellation emails and daily reminder cron jobs for next-day appointments.
- **Admin Analytics Dashboard (`Recharts`):** Interactive charts for appointments/day, monthly revenue, appointment status breakdown, and top doctors.
- **Security, Validation & API Docs:** `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, Zod schema validation, centralized `ApiError`/`ApiResponse` handling, Jest + Supertest integration tests, and Swagger UI at `/api/docs`.

### Technology Stack
| Layer | Technology | How It Is Used in ClinicQ |
| :--- | :--- | :--- |
| **Frontend** | React 18 (Vite), React Router v6, Tailwind CSS | Responsive multi-role SPA with protected role routes, skeletons, and clinical UI components |
| **Forms, State & HTTP** | React Hook Form, Context API, Axios, `react-hot-toast` | Form validation, Auth & Socket state, Axios JWT + 401 logout interceptor, toast notifications |
| **Charts** | Recharts | Admin analytics visualizations (bar charts and status donut chart) |
| **Backend** | Node.js, Express.js (ES Modules) | Layered REST API (`Routes → Controllers → Services → Models`) |
| **Database** | MongoDB + Mongoose | Document models, aggregation pipelines, and partial unique indexes preventing slot conflicts |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, Zod | Stateless Bearer auth, password hashing, security headers, rate limiting, NoSQL injection prevention, strict input validation |
| **Real-Time** | Socket.io (`socket.io` + `socket.io-client`) | Room-based live queue broadcasting (`doctor:{id}:{date}`) |
| **Payments** | Razorpay (Test Mode) + `crypto` | Order creation and HMAC-SHA256 signature verification (+ local test simulator fallback) |
| **Uploads & PDF** | Multer, Cloudinary, PDFKit | Multipart medical report uploads and on-the-fly A4 prescription PDF generation |
| **Email & Jobs** | Nodemailer, `node-cron` | Transactional booking/cancel emails, 10-min unpaid expiry job, daily reminder job |
| **API Docs & Tests** | `swagger-ui-express`, Jest, Supertest | Interactive OpenAPI 3.0 docs at `/api/docs` and automated API/concurrency/RBAC tests |

---

## Architecture Diagram

```text
┌──────────────────────── CLIENT (React + Vite :5173) ────────────────────────┐
│  Public Pages  │  Patient UI  │  Doctor UI  │  Reception UI  │  Admin UI    │
│  Axios (JWT + 401 interceptor) │ RoleRoute Guards │ Socket.io Client        │
└───────────────────────────────┬───────────────────────────────┬─────────────┘
                                │ REST (HTTP/JSON)              │ WebSocket
┌───────────────────────────────▼───────────────────────────────▼─────────────┐
│                    SERVER (Node.js + Express :5000)                         │
│  Security: helmet → cors → rate-limit → mongo-sanitize → auth → authorize   │
│                                                                             │
│  Routes → Controllers → Services → Models                                   │
│  (auth, public, appointments, payments, queue, prescriptions, reports,      │
│   doctor, reception, admin)                                                 │
│                                                                             │
│  Socket.io Server (rooms: doctor:{id}:{date})   node-cron (expiry/reminders)│
└───────────┬──────────────────┬──────────────────┬──────────────────┬────────┘
            │                  │                  │                  │
     MongoDB / Atlas      Razorpay API       Cloudinary         Nodemailer SMTP
```

---

## Folder Structure

```text
clinicq/
├── README.md
├── .gitignore
├── .prettierrc
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── src/
│       ├── api/            (axios.js, clinicApi.js)
│       ├── components/     (common: Modal, StatusBadge, LoadingSkeleton, PaymentCheckoutModal)
│       ├── context/        (AuthContext.jsx, SocketContext.jsx)
│       ├── layouts/        (PublicLayout.jsx, DashboardLayout.jsx)
│       ├── pages/
│       │   ├── public/     (LandingPage, DoctorsListPage, DoctorDetailPage, NotFoundPage)
│       │   ├── auth/       (LoginPage, RegisterPage)
│       │   ├── patient/    (Dashboard, BookAppointment, MyAppointments, LiveQueue, Prescriptions, Reports, Profile)
│       │   ├── doctor/     (Dashboard, Appointments, Consultation, PatientHistory, Availability)
│       │   ├── reception/  (ReceptionQueuePage, ReceptionWalkInPage)
│       │   └── admin/      (Analytics, Doctors, Receptionists, Departments, Users, Appointments)
│       ├── routes/         (ProtectedRoute.jsx, RoleRoute.jsx)
│       ├── utils/          (formatters.js)
│       ├── App.jsx
│       └── main.jsx
└── server/
    ├── .env.example
    ├── jest.config.js
    ├── package.json
    ├── server.js
    └── src/
        ├── app.js
        ├── config/         (env.js, db.js, cloudinary.js, razorpay.js, mailer.js, swagger.js)
        ├── models/         (User, Department, DoctorProfile, Appointment, Payment, Prescription, Report)
        ├── controllers/
        ├── services/       (authService, slotService, appointmentService, paymentService, queueService,
        │                    receptionService, prescriptionService, pdfService, reportService, emailService,
        │                    doctorService, adminService)
        ├── routes/
        ├── middleware/     (auth, role, validate, upload, errorHandler)
        ├── validators/
        ├── sockets/        (queueSocket.js)
        ├── jobs/           (reminderJob.js)
        ├── utils/          (ApiError.js, ApiResponse.js, asyncHandler.js, dateUtils.js)
        ├── seed/           (seedAdmin.js, seedDemoData.js)
        └── tests/          (auth.test.js, rbac.test.js, appointmentConflict.test.js, endToEndWorkflow.test.js)
```

---

## Data Model (ER Summary)

- **User:** `name`, `email` (unique), `passwordHash`, `phone`, `role` (`admin|doctor|receptionist|patient`), `isActive`, timestamps.
- **Department:** `name` (unique), `description`, timestamps.
- **DoctorProfile:** `user` (unique ref `User`), `department` (ref `Department`), `specialization`, `experienceYears`, `consultationFee`, `bio`, `photoUrl`, `slotDurationMins`, `weeklyAvailability [{ day, startTime, endTime }]`, `leaveDates [Date]`.
- **Appointment:** `patient` (ref `User`), `doctor` (ref `DoctorProfile`), `date`, `slotStart`, `slotEnd`, `reason`, `status` (`BOOKED|CHECKED_IN|IN_PROGRESS|COMPLETED|CANCELLED|NO_SHOW`), `type` (`ONLINE|WALK_IN`), `tokenNumber`, `payment` (ref `Payment`).
  - **Partial Unique Index 1:** `{ doctor: 1, date: 1, slotStart: 1 }` where `status` is in active non-`CANCELLED` statuses (`BOOKED`, `CHECKED_IN`, `IN_PROGRESS`, `COMPLETED`, `NO_SHOW`) — prevents double booking at the database layer.
  - **Partial Unique Index 2:** `{ patient: 1, date: 1, slotStart: 1 }` where `status` is active (`BOOKED`, `CHECKED_IN`, `IN_PROGRESS`) — prevents a patient booking two overlapping slots.
- **Payment:** `appointment` (unique ref `Appointment`), `amount`, `method` (`RAZORPAY|CASH`), `razorpayOrderId`, `razorpayPaymentId`, `status` (`PENDING|PAID|FAILED|REFUNDED`), `paidAt`, `refundedAt`.
- **Prescription:** `appointment` (unique ref `Appointment`), `doctor` (ref `DoctorProfile`), `patient` (ref `User`), `diagnosis`, `medicines [{ name, dosage, frequency, duration, notes }]`, `advice`, `followUpDate`.
- **Report:** `patient` (ref `User`), `appointment` (optional ref `Appointment`), `title`, `fileUrl`, `publicId`, `mimeType`.

---

## C. How to Run

### Prerequisites
- **Node.js** v18+ (tested on Node v24.14.1) and **npm**
- **MongoDB** (local MongoDB Community Server on `mongodb://127.0.0.1:27017` OR a free **MongoDB Atlas** cluster URI)
- Optional (for external integrations; local fallbacks are built in for dev): Razorpay Test API keys, Cloudinary account, SMTP credentials

### 1. Clone & Install Dependencies
```bash
git clone <your-repository-url>
cd clinicq

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Configure Environment Variables
Copy the `.env.example` files and fill in your values:

```bash
# In /server
cp .env.example .env

# In /client
cp .env.example .env
```

**Server `.env` variables explained (`server/.env`):**
| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `PORT` | Backend HTTP + Socket.io port | `5000` |
| `NODE_ENV` | `development`, `production`, or `test` | `development` |
| `CLIENT_URL` | Allowed CORS frontend URL | `http://localhost:5173` |
| `SERVER_URL` | Public backend URL (used for local upload fallback URLs) | `http://localhost:5000` |
| `CLINIC_TIMEZONE_OFFSET` | Clinic wall-clock offset for slot/2h checks | `+05:30` |
| `MONGO_URI` | MongoDB local or MongoDB Atlas SRV connection string | `mongodb://127.0.0.1:27017/clinicq` |
| `JWT_SECRET` | Secret key for signing JWT tokens (min 32 chars in prod) | `replace_with_long_secret` |
| `JWT_EXPIRES_IN` | Token expiration window | `7d` |
| `RAZORPAY_KEY_ID` | Razorpay Test Key ID (optional locally if `ALLOW_DEMO_PAYMENT=true`) | `rzp_test_...` |
| `RAZORPAY_KEY_SECRET` | Razorpay Test Key Secret | `...` |
| `ALLOW_DEMO_PAYMENT` | Enables simulated test checkout when Razorpay keys are unset | `true` |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | Cloudinary credentials (falls back to `server/uploads/` if unset) | `...` |
| `SMTP_HOST` / `_PORT` / `_USER` / `_PASS` / `EMAIL_FROM` | Nodemailer SMTP settings (logs simulated emails locally if unset) | `...` |

**Client `.env` variables explained (`client/.env`):**
| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_API_URL` | Backend REST API base URL | `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | Backend Socket.io server origin | `http://localhost:5000` |
| `VITE_RAZORPAY_KEY_ID` | Optional Razorpay public test key | `""` |

### 3. Seed Demo Data
Seeds 1 admin, 3 departments, 4 doctors, 1 receptionist, 2 patients, sample appointments, and a sample prescription:
```bash
cd server
npm run seed
```
*(To seed only the admin account: `npm run seed:admin`)*

### 4. Run Backend and Frontend
Open two terminals:

**Terminal 1 — Backend (`http://localhost:5000`):**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

### 5. Application URLs
- **Frontend Web App:** `http://localhost:5173`
- **Backend REST API:** `http://localhost:5000/api`
- **Health Check:** `http://localhost:5000/api/health`
- **Swagger Interactive API Docs:** `http://localhost:5000/api/docs`

### 6. Demo Credentials (from `npm run seed`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@clinicq.in` | `Admin@123` |
| **Doctor (Cardiology)** | `meera.nair@clinicq.in` | `Doctor@123` |
| **Doctor (General Medicine)** | `rohan.deshmukh@clinicq.in` | `Doctor@123` |
| **Doctor (Dermatology)** | `ananya.verma@clinicq.in` | `Doctor@123` |
| **Doctor (Diabetology)** | `kabir.malhotra@clinicq.in` | `Doctor@123` |
| **Receptionist** | `reception@clinicq.in` | `Reception@123` |
| **Patient 1** | `aarav@patient.in` | `Patient@123` |
| **Patient 2** | `sneha@patient.in` | `Patient@123` |

### 7. Running Tests & Linting
```bash
# Backend Jest + Supertest integration suite (auth, RBAC, concurrent 409 double-booking, payments, PDF, analytics)
cd server
npm test
npm run lint

# Frontend ESLint + production Vite build
cd ../client
npm run lint
npm run build
```

---

## D. Actors / User Roles

| Actor | Responsibilities & Permissions |
| :--- | :--- |
| **Admin** | Create and onboard doctors & receptionists; create/edit/delete departments; view all users and block/unblock accounts (`isActive`); inspect all clinic appointments; view revenue, daily appointment volume, status breakdown, and top doctor analytics. |
| **Doctor** | Configure own weekly availability windows and slot duration; mark/remove planned leave dates; view own appointments; advance today's live queue (`call-next`); update own appointment status (`IN_PROGRESS`, `COMPLETED`, `NO_SHOW`, `CANCELLED`); view medical history for own patients; write digital prescriptions for own appointments. |
| **Receptionist** | View today's live queue board across all active doctors; register walk-in patients (auto-assigning immediate slots & token numbers); check in pre-booked online patients (assigning daily sequential tokens); mark cash payments as `PAID`; cancel appointments without the patient 2-hour cutoff. |
| **Patient** | Self-register & log in; browse/filter doctors and view open slots; book, reschedule, or cancel (>2h rule) own appointments; pay online via Razorpay; monitor real-time queue position & estimated wait time via Socket.io; view & download own prescription PDFs; upload & view own medical reports; update own profile. |

---

## E. Actor-Wise API Documentation

> **Standard Response Envelope:**
> - **Success:** `{ "success": true, "message": "...", "data": { ... } }`
> - **Error:** `{ "success": false, "message": "...", "errors": [ ... ] }`
> - **Auth Header:** Protected routes require `Authorization: Bearer <jwt_token>`.

---

### 1. Public & Auth Endpoints

#### `GET /api/health`
- **Description:** Server health check.
- **Auth:** Public
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "ClinicQ API is healthy",
  "data": { "status": "ok", "environment": "development", "timestamp": "2026-11-30T18:00:00.000Z" }
}
```

#### `POST /api/auth/register`
- **Description:** Register a new patient account (public registration is strictly `patient` role).
- **Auth:** Public
- **Request Body:** `{ name, email, password, phone }`
- **Example Request:**
```json
{
  "name": "Aarav Sharma",
  "email": "aarav.new@patient.in",
  "password": "Patient@123",
  "phone": "9876543210"
}
```
- **Example Response (`201`):**
```json
{
  "success": true,
  "message": "Patient registered successfully",
  "data": {
    "user": { "_id": "674...", "name": "Aarav Sharma", "email": "aarav.new@patient.in", "phone": "9876543210", "role": "patient", "isActive": true },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### `POST /api/auth/login`
- **Description:** Authenticate any active actor (`admin`, `doctor`, `receptionist`, `patient`).
- **Auth:** Public
- **Example Request:**
```json
{
  "email": "aarav@patient.in",
  "password": "Patient@123"
}
```
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { "_id": "674...", "name": "Aarav Sharma", "email": "aarav@patient.in", "role": "patient", "isActive": true },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### `GET /api/auth/me`
- **Description:** Fetch authenticated user profile (and `doctorProfile` if `role === 'doctor'`).
- **Auth:** Any authenticated role
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Authenticated user fetched",
  "data": {
    "user": { "_id": "674...", "name": "Aarav Sharma", "email": "aarav@patient.in", "role": "patient", "isActive": true }
  }
}
```

#### `GET /api/departments`
- **Description:** List all clinical departments.
- **Auth:** Public
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Departments fetched successfully",
  "data": {
    "departments": [
      { "_id": "674d1...", "name": "Cardiology", "description": "Heart health and ECG evaluation." }
    ]
  }
}
```

#### `GET /api/doctors`
- **Description:** Search & filter active doctors with pagination.
- **Auth:** Public
- **Query Params:** `department`, `search`, `maxFee`, `page` (default `1`), `limit` (default `12`)
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Doctors fetched successfully",
  "data": {
    "doctors": [
      {
        "_id": "674doc1...",
        "user": { "_id": "674u1...", "name": "Meera Nair", "email": "meera.nair@clinicq.in" },
        "department": { "_id": "674d1...", "name": "Cardiology" },
        "specialization": "Interventional Cardiologist",
        "experienceYears": 12,
        "consultationFee": 800,
        "slotDurationMins": 15
      }
    ],
    "pagination": { "total": 4, "page": 1, "limit": 12, "totalPages": 1 }
  }
}
```

#### `GET /api/doctors/:id`
- **Description:** Get detailed doctor profile by `DoctorProfile` ID.
- **Auth:** Public
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Doctor details fetched successfully",
  "data": {
    "doctor": {
      "_id": "674doc1...",
      "user": { "name": "Meera Nair", "email": "meera.nair@clinicq.in" },
      "department": { "name": "Cardiology" },
      "consultationFee": 800,
      "weeklyAvailability": [{ "day": "Monday", "startTime": "09:00", "endTime": "20:00" }]
    }
  }
}
```

---

### 2. Patient Endpoints

#### `GET /api/doctors/:id/slots?date=YYYY-MM-DD`
- **Description:** Dynamically compute bookable slots for a doctor on a given date (excludes leave dates, active bookings, and past times).
- **Auth:** Public / Patient
- **Query Params:** `date` (`YYYY-MM-DD`, required)
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Available slots fetched successfully",
  "data": {
    "doctorId": "674doc1...",
    "date": "2026-12-05",
    "weekday": "Saturday",
    "slotDurationMins": 15,
    "isOnLeave": false,
    "slots": [
      { "slotStart": "09:00", "slotEnd": "09:15" },
      { "slotStart": "09:15", "slotEnd": "09:30" }
    ]
  }
}
```

#### `POST /api/appointments`
- **Description:** Book an online slot (returns `409 Conflict` if another request books the slot concurrently).
- **Auth:** `patient`
- **Example Request:**
```json
{
  "doctorId": "674doc1...",
  "date": "2026-12-05",
  "slotStart": "10:00",
  "reason": "Routine cardiac consultation"
}
```
- **Example Response (`201`):**
```json
{
  "success": true,
  "message": "Appointment booked. Please complete payment to confirm.",
  "data": {
    "appointment": {
      "_id": "674appt1...",
      "date": "2026-12-05T00:00:00.000Z",
      "slotStart": "10:00",
      "slotEnd": "10:15",
      "status": "BOOKED",
      "type": "ONLINE",
      "payment": { "_id": "674pay1...", "amount": 800, "method": "RAZORPAY", "status": "PENDING" }
    }
  }
}
```

#### `GET /api/appointments/my`
- **Description:** List authenticated patient's appointments (`?status=&page=&limit=`).
- **Auth:** `patient`
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Appointments fetched successfully",
  "data": {
    "appointments": [ { "_id": "674appt1...", "slotStart": "10:00", "status": "BOOKED" } ],
    "pagination": { "total": 1, "page": 1, "limit": 20, "totalPages": 1 }
  }
}
```

#### `PUT /api/appointments/:id/reschedule`
- **Description:** Reschedule a `BOOKED` appointment (>2 hours away) to a new available slot.
- **Auth:** `patient`
- **Example Request:**
```json
{ "date": "2026-12-06", "slotStart": "11:00" }
```
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Appointment rescheduled successfully",
  "data": { "appointment": { "_id": "674appt1...", "date": "2026-12-06T00:00:00.000Z", "slotStart": "11:00", "slotEnd": "11:15" } }
}
```

#### `PATCH /api/appointments/:id/cancel`
- **Description:** Cancel own appointment (enforces >2 hours before slot; sets `REFUNDED` on paid payments).
- **Auth:** `patient` (also usable by `receptionist`)
- **Example Request:**
```json
{ "cancelReason": "Unable to travel" }
```
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Appointment cancelled successfully",
  "data": { "appointment": { "_id": "674appt1...", "status": "CANCELLED" } }
}
```

#### `POST /api/payments/create-order`
- **Description:** Create a Razorpay order (or demo test order if Razorpay credentials are unset).
- **Auth:** `patient`
- **Example Request:**
```json
{ "appointmentId": "674appt1..." }
```
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Payment order created successfully",
  "data": {
    "orderId": "order_demo_1732989000_a1b2c3",
    "amount": 800,
    "amountPaise": 80000,
    "currency": "INR",
    "keyId": "rzp_test_demo",
    "isDemo": true,
    "appointmentId": "674appt1..."
  }
}
```

#### `POST /api/payments/verify`
- **Description:** Verify Razorpay HMAC-SHA256 payment signature and mark payment `PAID`.
- **Auth:** `patient`
- **Example Request:**
```json
{
  "appointmentId": "674appt1...",
  "razorpay_order_id": "order_demo_1732989000_a1b2c3",
  "razorpay_payment_id": "pay_demo_123456",
  "razorpay_signature": "9f86d081884c7d659a2feaa0c55ad015..."
}
```
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Payment verified and appointment confirmed",
  "data": {
    "payment": { "_id": "674pay1...", "status": "PAID", "method": "RAZORPAY" },
    "appointment": { "_id": "674appt1...", "status": "BOOKED" }
  }
}
```

#### `GET /api/queue/my-position`
- **Description:** Fetch patient's live queue position, current serving token, and estimated wait time for today.
- **Auth:** `patient`
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Queue position fetched successfully",
  "data": {
    "positions": [
      {
        "doctorId": "674doc1...",
        "doctorName": "Meera Nair",
        "departmentName": "Cardiology",
        "currentServingToken": 1,
        "yourToken": 2,
        "status": "CHECKED_IN",
        "isYourTurn": false,
        "positionInQueue": 1,
        "patientsAhead": 1,
        "estimatedWaitMins": 15,
        "totalWaiting": 1
      }
    ]
  }
}
```

#### `GET /api/prescriptions/my`
- **Description:** List authenticated patient's digital prescriptions.
- **Auth:** `patient`
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Prescriptions fetched successfully",
  "data": {
    "prescriptions": [
      { "_id": "674rx1...", "diagnosis": "Viral URTI", "medicines": [ { "name": "Paracetamol 650mg", "dosage": "1 tab", "frequency": "SOS", "duration": "3 days" } ] }
    ],
    "pagination": { "total": 1, "page": 1, "limit": 20, "totalPages": 1 }
  }
}
```

#### `GET /api/prescriptions/:id/pdf`
- **Description:** Download prescription as an A4 PDF binary (`Content-Type: application/pdf`).
- **Auth:** `patient` (own), `doctor` (own), or `admin`
- **Example Response (`200`):** Binary PDF stream (`clinicq-prescription-<id>.pdf`).

#### `GET /api/prescriptions/:id`
- **Description:** Get prescription JSON details.
- **Auth:** `patient` (own), `doctor` (own), or `admin`
- **Example Response (`200`):**
```json
{ "success": true, "message": "Prescription fetched successfully", "data": { "prescription": { "_id": "674rx1...", "diagnosis": "Viral URTI" } } }
```

#### `POST /api/reports`
- **Description:** Upload a medical report (`multipart/form-data` with fields `file`, `title`, optional `appointmentId`).
- **Auth:** `patient`
- **Example Response (`201`):**
```json
{
  "success": true,
  "message": "Medical report uploaded successfully",
  "data": {
    "report": { "_id": "674rep1...", "title": "CBC Blood Test", "fileUrl": "https://res.cloudinary.com/.../cbc.pdf", "publicId": "clinicq/reports/cbc" }
  }
}
```

#### `GET /api/reports/my`
- **Description:** List authenticated patient's uploaded medical reports.
- **Auth:** `patient`
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Medical reports fetched successfully",
  "data": {
    "reports": [ { "_id": "674rep1...", "title": "CBC Blood Test", "fileUrl": "https://..." } ],
    "pagination": { "total": 1, "page": 1, "limit": 20, "totalPages": 1 }
  }
}
```

#### `PUT /api/users/profile`
- **Description:** Update authenticated user's name, phone, or password.
- **Auth:** Any authenticated user
- **Example Request:**
```json
{ "name": "Aarav S.", "phone": "9876500001" }
```
- **Example Response (`200`):**
```json
{ "success": true, "message": "Profile updated successfully", "data": { "user": { "_id": "674...", "name": "Aarav S.", "phone": "9876500001" } } }
```

---

### 3. Doctor Endpoints

#### `GET /api/doctor/profile`
- **Description:** Fetch logged-in doctor's profile, weekly availability, and leave dates.
- **Auth:** `doctor`
- **Example Response (`200`):**
```json
{ "success": true, "message": "Doctor profile fetched successfully", "data": { "doctor": { "_id": "674doc1...", "slotDurationMins": 15, "weeklyAvailability": [] } } }
```

#### `GET /api/doctor/appointments?date=YYYY-MM-DD`
- **Description:** List doctor's appointments (defaults to today; optional `date`, `status`, `page`, `limit`).
- **Auth:** `doctor`
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Doctor appointments fetched successfully",
  "data": {
    "appointments": [ { "_id": "674appt...", "slotStart": "09:30", "status": "IN_PROGRESS", "tokenNumber": 1 } ],
    "pagination": { "total": 1, "page": 1, "limit": 50, "totalPages": 1 }
  }
}
```

#### `PUT /api/doctor/availability`
- **Description:** Replace weekly availability blocks and optionally update `slotDurationMins`.
- **Auth:** `doctor`
- **Example Request:**
```json
{
  "slotDurationMins": 15,
  "weeklyAvailability": [
    { "day": "Monday", "startTime": "09:00", "endTime": "13:00" },
    { "day": "Monday", "startTime": "16:00", "endTime": "19:00" }
  ]
}
```
- **Example Response (`200`):**
```json
{ "success": true, "message": "Doctor availability updated successfully", "data": { "doctor": { "_id": "674doc1...", "slotDurationMins": 15 } } }
```

#### `POST /api/doctor/leave`
- **Description:** Add or remove a planned leave date (`action`: `'add' | 'remove'`).
- **Auth:** `doctor`
- **Example Request:**
```json
{ "date": "2026-12-12", "action": "add" }
```
- **Example Response (`200`):**
```json
{ "success": true, "message": "Doctor leave schedule updated successfully", "data": { "doctor": { "_id": "674doc1...", "leaveDates": ["2026-12-12T00:00:00.000Z"] } } }
```

#### `PATCH /api/queue/call-next`
- **Description:** Transition the next `CHECKED_IN` patient in today's queue to `IN_PROGRESS` and emit `queueUpdated`. Pass `{ "completeCurrent": true }` to complete an active consultation simultaneously.
- **Auth:** `doctor`
- **Example Request:**
```json
{ "completeCurrent": true }
```
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Queue advanced to next patient",
  "data": { "currentAppointment": { "_id": "674appt...", "status": "IN_PROGRESS", "tokenNumber": 2 } }
}
```

#### `GET /api/queue/doctor/:doctorId`
- **Description:** Fetch a doctor's live queue snapshot (supports `doctorId = "me"` for logged-in doctor).
- **Auth:** Any authenticated user
- **Example Response (`200`):**
```json
{ "success": true, "message": "Live queue fetched successfully", "data": { "doctorId": "674doc1...", "currentServing": null, "waitingQueue": [], "stats": { "waitingCount": 0 } } }
```

#### `PATCH /api/appointments/:id/status`
- **Description:** Update status of doctor's own appointment (`IN_PROGRESS`, `COMPLETED`, `NO_SHOW`, `CANCELLED`).
- **Auth:** `doctor`
- **Example Request:**
```json
{ "status": "COMPLETED" }
```
- **Example Response (`200`):**
```json
{ "success": true, "message": "Appointment status updated successfully", "data": { "appointment": { "_id": "674appt...", "status": "COMPLETED" } } }
```

#### `POST /api/prescriptions`
- **Description:** Issue a digital prescription for an appointment belonging to the logged-in doctor.
- **Auth:** `doctor`
- **Example Request:**
```json
{
  "appointmentId": "674appt...",
  "diagnosis": "Hypertension Stage 1",
  "medicines": [
    { "name": "Amlodipine 5mg", "dosage": "1 tablet", "frequency": "Once daily", "duration": "30 days", "notes": "Morning" }
  ],
  "advice": "Low-sodium diet and 30 min daily walk.",
  "followUpDate": "2026-12-30"
}
```
- **Example Response (`201`):**
```json
{
  "success": true,
  "message": "Prescription created successfully",
  "data": { "prescription": { "_id": "674rx1...", "diagnosis": "Hypertension Stage 1" } }
}
```

#### `GET /api/doctor/patients/:id/history`
- **Description:** View medical history, past prescriptions, and uploaded lab reports for a patient (enforces that the doctor has treated that patient).
- **Auth:** `doctor`
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Patient medical history fetched successfully",
  "data": {
    "patient": { "_id": "674pat1...", "name": "Aarav Sharma", "phone": "9876500001" },
    "appointments": [],
    "prescriptions": [],
    "reports": []
  }
}
```

---

### 4. Receptionist Endpoints

#### `POST /api/reception/walk-in`
- **Description:** Register or match a walk-in patient, assign an immediate slot + daily token number, and optionally mark cash payment `PAID`.
- **Auth:** `receptionist`
- **Example Request:**
```json
{
  "name": "Vikram Rao",
  "phone": "9876598765",
  "doctorId": "674doc1...",
  "reason": "Sudden chest discomfort",
  "markPaidCash": true
}
```
- **Example Response (`201`):**
```json
{
  "success": true,
  "message": "Walk-in registered with Token #3",
  "data": { "appointment": { "_id": "674appt...", "type": "WALK_IN", "status": "CHECKED_IN", "tokenNumber": 3 } }
}
```

#### `GET /api/reception/queue?date=YYYY-MM-DD`
- **Description:** View live queue boards across all active doctors (or filter with `&doctorId=`).
- **Auth:** `receptionist`
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Reception queue fetched successfully",
  "data": {
    "date": "2026-11-30",
    "queues": [ { "doctorId": "674doc1...", "doctorName": "Meera Nair", "currentServing": {}, "waitingQueue": [] } ]
  }
}
```

#### `PATCH /api/appointments/:id/check-in`
- **Description:** Check in a pre-booked patient, transition status to `CHECKED_IN`, assign next sequential doctor token, and broadcast `queueUpdated`.
- **Auth:** `receptionist`
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Patient checked in with Token #4",
  "data": { "appointment": { "_id": "674appt...", "status": "CHECKED_IN", "tokenNumber": 4 } }
}
```

#### `POST /api/payments/cash`
- **Description:** Record cash payment as `PAID` at the reception desk.
- **Auth:** `receptionist`
- **Example Request:**
```json
{ "appointmentId": "674appt..." }
```
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Cash payment recorded successfully",
  "data": { "payment": { "_id": "674pay...", "method": "CASH", "status": "PAID", "amount": 800 } }
}
```

#### `PATCH /api/appointments/:id/cancel`
- **Description:** Cancel an appointment from reception desk (marks paid payments as `REFUNDED` and emits `queueUpdated`).
- **Auth:** `receptionist`
- **Example Request:**
```json
{ "cancelReason": "Patient requested reschedule at desk" }
```
- **Example Response (`200`):**
```json
{ "success": true, "message": "Appointment cancelled successfully", "data": { "appointment": { "_id": "674appt...", "status": "CANCELLED" } } }
```

---

### 5. Admin Endpoints

#### `POST /api/admin/doctors`
- **Description:** Create a new doctor user account and linked `DoctorProfile`.
- **Auth:** `admin`
- **Example Request:**
```json
{
  "name": "Neha Kapoor",
  "email": "neha.kapoor@clinicq.in",
  "password": "Doctor@123",
  "phone": "9845066666",
  "department": "674d1...",
  "specialization": "Pediatric Cardiologist",
  "experienceYears": 8,
  "consultationFee": 700,
  "slotDurationMins": 15,
  "weeklyAvailability": [{ "day": "Monday", "startTime": "09:00", "endTime": "17:00" }]
}
```
- **Example Response (`201`):**
```json
{ "success": true, "message": "Doctor created successfully", "data": { "doctor": { "_id": "674doc2...", "specialization": "Pediatric Cardiologist" } } }
```

#### `POST /api/admin/receptionists`
- **Description:** Create a new receptionist staff account.
- **Auth:** `admin`
- **Example Request:**
```json
{ "name": "Karan Joshi", "email": "karan@clinicq.in", "password": "Reception@123", "phone": "9845077777" }
```
- **Example Response (`201`):**
```json
{ "success": true, "message": "Receptionist created successfully", "data": { "user": { "_id": "674u...", "role": "receptionist" } } }
```

#### `GET /api/admin/users`
- **Description:** List all users with filters (`?role=&isActive=&search=&page=&limit=`).
- **Auth:** `admin`
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Users fetched successfully",
  "data": { "users": [ { "_id": "674u...", "name": "Meera Nair", "role": "doctor", "isActive": true } ], "pagination": { "total": 8, "page": 1, "limit": 20, "totalPages": 1 } }
}
```

#### `PATCH /api/admin/users/:id/status`
- **Description:** Activate or block a user account.
- **Auth:** `admin`
- **Example Request:**
```json
{ "isActive": false }
```
- **Example Response (`200`):**
```json
{ "success": true, "message": "User status updated successfully", "data": { "user": { "_id": "674u...", "isActive": false } } }
```

#### `POST /api/admin/departments`
- **Description:** Create a clinic department.
- **Auth:** `admin`
- **Example Request:**
```json
{ "name": "Orthopedics", "description": "Bone, joint, and sports injury care." }
```
- **Example Response (`201`):**
```json
{ "success": true, "message": "Department created successfully", "data": { "department": { "_id": "674d...", "name": "Orthopedics" } } }
```

#### `PUT /api/admin/departments/:id`
- **Description:** Update department name or description.
- **Auth:** `admin`
- **Example Request:**
```json
{ "description": "Joint replacement, fractures, and physiotherapy." }
```
- **Example Response (`200`):**
```json
{ "success": true, "message": "Department updated successfully", "data": { "department": { "_id": "674d...", "name": "Orthopedics" } } }
```

#### `DELETE /api/admin/departments/:id`
- **Description:** Delete a department (blocked with `409` if doctors are still assigned).
- **Auth:** `admin`
- **Example Response (`200`):**
```json
{ "success": true, "message": "Department deleted successfully", "data": { "department": { "_id": "674d...", "name": "Orthopedics" } } }
```

#### `GET /api/admin/appointments`
- **Description:** Query all clinic appointments (`?date=&doctorId=&status=&type=&page=&limit=`).
- **Auth:** `admin`
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Appointments fetched successfully",
  "data": { "appointments": [], "pagination": { "total": 5, "page": 1, "limit": 20, "totalPages": 1 } }
}
```

#### `GET /api/admin/analytics`
- **Description:** Aggregated clinic metrics (total revenue, appointments/day, revenue/month, top doctors, status breakdown).
- **Auth:** `admin`
- **Example Response (`200`):**
```json
{
  "success": true,
  "message": "Analytics fetched successfully",
  "data": {
    "summary": { "totalAppointments": 5, "totalRevenue": 3150, "paidTransactions": 5, "totalDoctors": 4, "totalPatients": 2, "totalReceptionists": 1 },
    "appointmentsByDay": [ { "date": "2026-11-30", "count": 2, "completed": 0, "cancelled": 0 } ],
    "revenueByMonth": [ { "month": "2026-11", "revenue": 3150, "transactions": 5 } ],
    "topDoctors": [ { "doctorId": "674doc1...", "name": "Meera Nair", "department": "Cardiology", "appointments": 2 } ],
    "statusBreakdown": [ { "status": "BOOKED", "count": 2 }, { "status": "CHECKED_IN", "count": 1 } ]
  }
}
```

---

## Screenshots

- *Landing Page & Specialist Finder:* `[Add screenshot here]`
- *Patient Slot Booking & Razorpay Checkout:* `[Add screenshot here]`
- *Live Socket.io Queue Tracker & Reception Board:* `[Add screenshot here]`
- *Doctor Consultation & PDF Digital Prescription:* `[Add screenshot here]`
- *Admin Recharts Analytics Dashboard:* `[Add screenshot here]`

---

## Deployment Links

- **Frontend (Vercel):** `[Add Vercel URL after deployment]`
- **Backend API (Render):** `[Add Render URL after deployment]`
- **Swagger Docs (Render):** `[Add Render URL + /api/docs]`
- **Database:** MongoDB Atlas

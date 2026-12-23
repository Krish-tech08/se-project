# Online Doctor Appointment System

A hospital website where patients find a doctor, book a slot and pay the consultation fee. Doctors manage their availability and requests, and an administrator verifies doctors and oversees records. Built from our SRS v1.0 for the Software Engineering lab at KIET Group of Institutions.

"Nirog Hospital" and every doctor in the demo data are fictional.

**Contents:** [Run it](#run-it-on-your-computer) · [Demo script](#demo-script-for-the-practical) · [How it works](#how-it-works) · [Deploy](#deploy) · [API](#api) · [SRS coverage](#srs-coverage) · [Troubleshooting](#troubleshooting)

## Tech stack

| Part | Technology |
| --- | --- |
| Website (`apps/web`) | React, Vite, Tailwind CSS |
| API (`apps/api`) | Node.js, Express, Zod for validation |
| Login | Firebase Authentication |
| Database | Cloud Firestore |
| Hosting | Firebase Hosting, with the API on Cloud Functions or any Node host |
| Payments | Simulated gateway, no real money |

```
apps/
  api/
    src/routes/       accounts, doctors, appointments, payments, admin
    src/gateway.js    the simulated payment gateway
    src/index.js      entry point for Cloud Functions
    src/server.js     entry point for local use and other hosts
    scripts/          demo data and administrator creation
    test/             API tests
  web/
    src/pages/        one file per screen
    src/components/   shared interface pieces
    src/lib/          API calls, login state, formatting
firebase.json         Firebase setup with the API on Cloud Functions
firebase.free.json    Firebase setup without Cloud Functions
firestore.rules       blocks direct database access from browsers
```

## Run it on your computer

You need [Node.js 22 or newer](https://nodejs.org) and [Java 21 or newer](https://adoptium.net) (the Firebase emulators use Java). You do **not** need a Firebase account.

```
npm install
npm run dev
```

Open http://localhost:5173. The first start downloads the emulators, so it takes longer. Press Ctrl+C to stop.

| Role | Email | Password |
| --- | --- | --- |
| Patient | patient@nirog.example | demo1234 |
| Doctor | doctor@nirog.example | demo1234 |
| Administrator | admin@nirog.example | demo1234 |

The login page also has buttons that fill these in.

**The local database resets every time you restart**, so each demo starts from the same data. You can look inside the database at http://localhost:4000.

Run the tests with `npm test`. Stop `npm run dev` first, because both use the same ports.

## Demo script for the practical

Use two browser windows, one of them private, so that two people can be logged in at once.

1. **Patient:** open Find a doctor, choose Dr. Anita Rao, pick a time and request it. The status is Pending.
2. **Doctor:** log in, open Appointments and accept the request.
3. **Patient:** refresh, choose Pay, then "Payment fails". The appointment stays Pending. Try again with "Payment succeeds" and it becomes Confirmed.
4. **Doctor:** open Availability and show that the booked slot cannot be removed.
5. **Doctor:** mark Arjun Mehta's appointment from yesterday as completed.
6. **Administrator:** approve Dr. Aditi Verma, then show that patients can now find her department.
7. **Patient:** cancel the confirmed appointment. The administrator's Payments tab now shows "Refund due".

## How it works

The browser logs in with Firebase Authentication and sends its login token with each API request. The API checks the token, the account's status and its role before doing anything. Browsers cannot read or write Firestore directly.

```
Browser ── login ──> Firebase Authentication
   │
   └── request + token ──> Express API ──> Firestore
```

An appointment moves through these statuses:

```
Pending ── doctor accepts ──> Pending (payment open) ── payment succeeds ──> Confirmed ──> Completed
   │                                  │                                          │
   └── Rejected or Cancelled <────────┘                                          └──> Cancelled
```

Rules worth knowing for the viva:

- **No double booking.** Each slot is one document named after its date and time. Booking happens in a Firestore transaction, so if two patients book together, exactly one succeeds.
- **No confirmation without payment.** Only the payment route can set Confirmed.
- **Cancellation.** A pending request can be cancelled at any time, and a confirmed one up to 2 hours before it starts. Change `CANCEL_CUTOFF_HOURS` in `apps/api/src/config.js`.
- **Refunds** are flagged for the administrator, not sent automatically.
- **Passwords** are hashed by Firebase Authentication. The app never stores them, and never asks for card details.

### Database

| Collection | Holds |
| --- | --- |
| `users/{uid}` | Role, name, contact details, account status |
| `doctors/{uid}` | Professional profile and verification status |
| `doctors/{uid}/slots/{date_time}` | One 30-minute slot, open or booked |
| `appointments/{APT-...}` | Patient, doctor, slot, status, payment status |
| `payments/{TXN-...}` | One payment attempt, linked to its appointment |

## Deploy

There are two ways. Both use Firebase for login, the database and the website. They differ in where the API runs.

| | Option A: all on Firebase | Option B: free plan |
| --- | --- | --- |
| API runs on | Cloud Functions | Render, or another Node host |
| Firebase plan | Blaze (needs a billing card) | Spark (free) |
| Command | `npm run deploy` | `npm run deploy:free` |

### Step 1: Create the Firebase project (both options)

1. Create a project in the [Firebase console](https://console.firebase.google.com).
2. **Authentication** > Get started > enable **Email/Password**.
3. **Firestore Database** > Create database > choose `asia-south1 (Mumbai)` > **production mode**.
4. **Project settings** > General > Your apps > add a **Web app**. Keep the config values it shows.
5. Copy `apps/web/.env.example` to `apps/web/.env.production` and fill in those values.
6. Connect this folder to the project:

```
npx firebase login
npx firebase use --add
```

### Step 2, option A: everything on Firebase

1. Upgrade the project to the **Blaze** plan. Set a budget alert while you are there.
2. Leave `VITE_API_URL` empty in `.env.production`.
3. Run:

```
npm run deploy
```

The command prints the website address when it finishes. Continue with step 3.

### Step 2, option B: free plan with Render

1. In Firebase, open **Project settings** > **Service accounts** > **Generate new private key**. This file gives full access to the project. **Never commit or share it.**
2. Push this repository to GitHub.
3. On [Render](https://render.com), create a **Web Service** from the repository:

| Setting | Value |
| --- | --- |
| Root directory | leave empty |
| Build command | `npm ci --omit=dev -w apps/api` |
| Start command | `npm start -w apps/api` |
| Health check path | `/api/health` |
| `NODE_VERSION` | `22` |
| `FIREBASE_SERVICE_ACCOUNT` | the full contents of the private key file |
| `WEB_ORIGIN` | `https://YOUR-PROJECT.web.app,https://YOUR-PROJECT.firebaseapp.com` |

4. Put the Render address in `apps/web/.env.production`, without a slash at the end:

```
VITE_API_URL=https://your-api.onrender.com
```

5. Publish the website and database rules:

```
npm run deploy:free
```

Free Render services sleep when idle, so the first request can be slow. Open the site a few minutes before presenting.

### Step 3: Create the administrator (both options)

Administrators cannot sign up on the website. Generate a private key as in option B, save it outside this folder, and run this in PowerShell with the file's **full path**:

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS = "C:\keys\service-account.json"
$env:ADMIN_EMAIL = "you@example.com"
$env:ADMIN_PASSWORD = "choose-a-strong-password"
npm run create-admin
```

To add the demo doctors and patients to the live site as well, choose a password for the demo accounts. This also creates `admin@nirog.example` with that password, so do not publish it.

```powershell
$env:SEED_PASSWORD = "another-strong-password"
npm run seed
```

Running the seed again resets the demo records.

### Step 4: Check the live site

- [ ] The home page lists departments, or says no doctors are taking bookings yet
- [ ] A new patient can register, log out and log in
- [ ] A new doctor appears in the administrator's "To verify" tab
- [ ] Refreshing a page such as `/doctors` works
- [ ] One booking works from request to payment

### Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_FIREBASE_*` | `apps/web/.env.production` | Web app config. These values are public by design |
| `VITE_API_URL` | `apps/web/.env.production` | API address, option B only |
| `FIREBASE_SERVICE_ACCOUNT` | API host | Private key contents, option B only. **Secret** |
| `WEB_ORIGIN` | API host | Websites allowed to call the API, option B only |
| `PORT` | API host | Set by the host. 5055 locally |

## API

All paths start with `/api`. Everything except the first four needs a login.

| Method and path | Who | What it does |
| --- | --- | --- |
| `GET /health` | Anyone | Health check |
| `POST /auth/register` | Anyone | Register a patient or doctor |
| `GET /doctors?specialization=` | Anyone | List verified doctors |
| `GET /doctors/:id` | Anyone | Doctor profile and open slots |
| `GET /me`, `PATCH /me` | Any role | View or update own profile |
| `GET /doctor/slots` | Doctor | Own upcoming slots |
| `PUT /doctor/slots/:date` | Doctor | Set the open times for one day |
| `GET /appointments` | Any role | Own appointments, or all for the administrator |
| `POST /appointments` | Patient | Request a slot |
| `POST /appointments/:id/accept`, `reject`, `complete` | Assigned doctor | Handle an appointment |
| `POST /appointments/:id/cancel` | Patient who booked | Cancel |
| `POST /appointments/:id/pay` | Patient who booked | Start a payment |
| `POST /payments/:id/settle` | Patient who paid | Finish the simulated payment |
| `GET /payments` | Patient, administrator | Payment records |
| `GET /admin/users` | Administrator | All patients and doctors |
| `PATCH /admin/doctors/:id/verification` | Administrator | Approve or reject a doctor |
| `PATCH /admin/users/:id/status` | Administrator | Enable or disable an account |

## SRS coverage

| Requirements | Where |
| --- | --- |
| FR-01 to FR-04, registration and roles | `routes/accounts.js`, `middleware.js` |
| FR-05 to FR-09, profiles and availability | `routes/accounts.js`, `routes/doctors.js` |
| FR-10 to FR-14, search and booking | `routes/doctors.js`, `routes/appointments.js` |
| FR-15 to FR-19, appointment lifecycle | `routes/appointments.js` |
| FR-20 to FR-24, payments | `routes/appointments.js`, `routes/payments.js`, `gateway.js` |
| FR-25 to FR-28, administration | `routes/admin.js`, `scripts/create-admin.js` |
| Section 2.6, user guide | Help page on the website |

The SRS left three items open (Appendix C). We decided:

- **TBD-01, stack:** React, Express and Firebase.
- **TBD-02, payment gateway:** simulated. To use Razorpay or Stripe test mode, change `gateway.js` and the payment screen, `Pay.jsx`.
- **TBD-03, hosting:** Firebase Hosting.

**Difference from the SRS:** it asks for a relational database, but this project uses Firestore, which is a document database. The API keeps records consistent with transactions instead of foreign keys. Update sections 2.1, 2.4 and 3.3 of the SRS, or be ready to explain the choice.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Port ... is not open` or `EADDRINUSE` | Another program is using the port. Close it, or change the port in `firebase.json`, or for the API in `apps/api/src/server.js` and `apps/web/vite.config.js` |
| Java error when starting | Install Java 21 or newer and reopen the terminal |
| `Firebase keys are missing` when building | Create `apps/web/.env.production` (step 1) |
| Live site says it cannot reach the server | Option B: check `VITE_API_URL` and `WEB_ORIGIN`, then deploy again |
| Registration fails on the live site with option A | In Google Cloud IAM, give the function's service account the roles Firebase Authentication Admin and Cloud Datastore User |
| Login fails on the live site | Check that Email/Password is enabled in Authentication |

## Team

Komal Singh, Kratika Gupta, Krish Gupta, Krish Kumar Chaurasia

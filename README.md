# Smart Attendance System (QR Lab Attendance)

A web application for taking lab attendance with QR codes.

* **Faculty** start a lab session. The screen shows a QR code that changes every 30 seconds.
* **Students** scan it with their phone (or type the code) and are marked present.
* **Admin** manages students, faculty, subjects and labs.

Built with **React** (frontend), **Node.js + Express** (backend API) and **MySQL** (database).
Login uses **JWT** tokens and passwords are stored with **bcrypt**.

---

## 1. Features

| Area | What you can do |
|------|-----------------|
| **Login / security** | JWT login, bcrypt password hashing, role based access (admin / faculty / student), login rate limit, change password, disabled accounts cannot log in |
| **Admin** | Dashboard with live numbers · add / edit / delete / disable **students** and **faculty** · manage **subjects** (assign a faculty, auto-enroll students by department + semester) · manage **labs** · generate a printable **lab-door QR** · view any running session's live QR |
| **Faculty** | Dashboard with own subjects and per-subject attendance report · **start / end a lab session** · live rotating QR + live list of who has checked in · **mark attendance manually** (present / late / absent) · **upload attendance from a CSV file** |
| **Student** | Dashboard with overall and subject-wise attendance (% and progress bars) · **scan QR with the phone camera** (or type the code) · full attendance history with filter · warning when below 75% |
| **Attendance rules** | Only enrolled students can mark attendance · one record per student per session · scanning later than 15 minutes after start = **late** · only one active session per lab (enforced by the database) · forgotten sessions close automatically after 4 hours · QR codes expire after about 60 seconds (rotation 30 s + 30 s grace) |

---

## 2. Project structure

```
smart-attendance-system/
├── backend/                 Node.js + Express API
│   ├── config/              env.js (reads .env) and db.js (MySQL connection pool)
│   ├── controllers/         auth, student, faculty, subject, lab, attendance, admin
│   ├── middleware/          auth.js (JWT + roles), errorHandler.js
│   ├── models/              all SQL queries (user, student, faculty, subject, lab, attendance)
│   ├── routes/              URL -> controller mapping
│   ├── scripts/             setupDb.js, seedAdmin.js, seedDemo.js
│   ├── tests/               automated API tests
│   ├── utils/               validation, QR token helpers, small helpers
│   ├── app.js / server.js   Express app / server start
│   └── .env.example         example settings (copy to .env)
├── database/
│   └── schema.sql           all tables (no passwords inside)
├── frontend/                React app (create-react-app)
│   ├── public/
│   └── src/
│       ├── components/      Navbar, Sidebar, Layout, ProtectedRoute, QRCodeBox, ui helpers
│       ├── context/         AuthContext (login state)
│       ├── pages/           auth/, admin/, faculty/, student/, common/, Home.js
│       ├── services/        api.js (axios) + authService, adminService, labService, attendanceService
│       └── styles/          Home.css, Login.css, App.css
└── package.json             optional shortcuts (npm run setup, ...)
```

---

## 3. Run it on Windows (step by step)

### Step 1 – Install the programs (one time only)

1. **Node.js (LTS version)** – download from <https://nodejs.org> and install with all default options.
2. **MySQL Community Server 8** – download "MySQL Installer" from <https://dev.mysql.com/downloads/installer/> and install.
   * Choose **"Server only"** (or "Developer Default" if you also want MySQL Workbench).
   * When it asks for a **root password**, choose one and **write it down**. You need it in Step 3.
   * Leave the port as **3306**.
3. Restart your computer if the installers ask for it.

Check that Node works: open **Command Prompt** (press the Windows key, type `cmd`, press Enter) and type:

```
node -v
npm -v
```

You should see version numbers. If you see "not recognized", restart the PC and try again.

### Step 2 – Unzip the project

Unzip `smart-attendance-system.zip`, for example to `C:\smart-attendance-system`.

### Step 3 – Set up the backend

Open Command Prompt and run these lines one by one (change the folder if you unzipped somewhere else):

```
cd C:\smart-attendance-system\backend
npm install
copy .env.example .env
notepad .env
```

Notepad opens the `.env` file. Change **these values** and save the file:

| Setting | What to write |
|---------|---------------|
| `DB_PASSWORD` | the MySQL root password from Step 1 |
| `JWT_SECRET` | a long random text. To create one, run `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` in Command Prompt and paste the result |
| `SEED_ADMIN_EMAIL` | the email you want to use to log in as admin |
| `SEED_ADMIN_PASSWORD` | the admin password (at least 8 characters, with a letter and a number) |

Leave the other values as they are.

Now create the database and the admin account:

```
npm run db:setup
npm run db:seed
```

You should see `Database "attendance_system" is ready` and `Admin account created`.

*(Optional)* Add sample students, faculty, subjects and labs so you can try everything straight away:

```
npm run db:seed-demo
```

Start the backend:

```
npm start
```

You should see `MySQL connected` and `API running on http://localhost:5000`.
**Leave this window open.**

### Step 4 – Start the frontend

Open a **second** Command Prompt window:

```
cd C:\smart-attendance-system\frontend
npm install
npm start
```

After a minute your browser opens <http://localhost:3000>. (If not, open that address yourself.)
Click **Get Started** and log in with the admin email and password from Step 3.

> You do **not** need to create `frontend\.env` – the default backend address (`http://localhost:5000/api`) works. Copy `.env.example` to `.env` only if you change the backend port.

### Step 5 – Try it

1. **As admin:** add a lab (Labs), a faculty member (Faculty), a subject assigned to that faculty (Subjects) and a few students in the same department and semester as the subject (Students).
2. **As faculty:** log in → **Lab Session** → choose subject and lab → **Start session**. A QR code appears.
3. **As student:** log in on a phone or another browser tab → **Scan QR**. Scan the code, or copy the code text and paste it in the box. You are marked present, and the faculty screen updates within 5 seconds.
4. **As faculty:** press **End session**. Use **Mark Attendance** or **Upload CSV** to correct records.
5. **As student:** open **My Attendance** to see percentages and history.

If you used `npm run db:seed-demo`, these accounts exist (password for all: `Demo@12345`):
`faculty1@demo.test`, `faculty2@demo.test`, `student1@demo.test` … `student5@demo.test`.
**Never use the demo data on a real server.**

### Stopping and starting again later

Press `Ctrl + C` in each window to stop. To start again, only run `npm start` in `backend` and `npm start` in `frontend`. (No need to repeat the database steps.)

---

## 4. Using a phone on the same Wi-Fi

1. Find your PC's IP address (`ipconfig` → "IPv4 Address", e.g. `192.168.1.20`).
2. In `backend\.env` set `CLIENT_URL=http://localhost:3000,http://192.168.1.20:3000` and restart the backend.
3. Create `frontend\.env` with `REACT_APP_API_URL=http://192.168.1.20:5000/api`, then restart the frontend.
4. Allow Node.js through Windows Firewall if Windows asks.
5. Open `http://192.168.1.20:3000` on the phone.

**Camera note:** browsers only allow camera access on **HTTPS** pages (or on `localhost`). Over plain `http://192.168...` the camera button will show an error – use the "type or paste the code" box, or put the app behind HTTPS (see Deployment).

---

## 5. Database

* Name: `attendance_system` (change `DB_NAME` in `.env` if you like).
* Created by `database/schema.sql`. You can run it with `npm run db:setup`, or open it in MySQL Workbench and run it.
* **Starting from scratch?** `npm run db:reset` deletes the whole database and recreates it. **This erases all data.** If you already had an old `attendance_system` database from the earlier version of this project, run this once (the old `users` table has a different layout), then `npm run db:seed` again.

| Table | Purpose |
|-------|---------|
| `users` | everyone who can log in (name, email, bcrypt password hash, role, active flag) |
| `students` | roll number, department, semester (linked to `users`) |
| `faculty` | employee ID, department (linked to `users`) |
| `subjects` | code, name, department, semester, assigned faculty |
| `enrollments` | which student belongs to which subject (filled automatically) |
| `labs` | name, code, location, capacity, active flag |
| `lab_sessions` | one class in one lab: subject, lab, faculty, start/end time, status, QR secret |
| `attendance` | one row per student per session: present / late / absent, and how it was marked (qr / manual / csv) |

---

## 6. Settings (`backend/.env`)

| Name | Meaning | Default |
|------|---------|---------|
| `PORT` | API port | `5000` |
| `CLIENT_URL` | address(es) of the React app allowed to call the API (comma separated) | `http://localhost:3000` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection | – |
| `JWT_SECRET` | secret used to sign login tokens (**required**, min 32 characters) | – |
| `JWT_EXPIRES_IN` | how long a login lasts | `1d` |
| `BCRYPT_ROUNDS` | password hashing cost | `10` |
| `LOGIN_RATE_LIMIT` | max login attempts per IP per 15 minutes | `20` |
| `QR_ROTATE_SECONDS` | how often the live QR changes | `30` |
| `LATE_AFTER_MINUTES` | scans after this many minutes count as late | `15` |
| `SESSION_MAX_HOURS` | sessions never ended are closed after this long | `4` |
| `ALLOW_STATIC_LAB_QR` | allow the fixed lab-door QR to mark attendance | `true` |
| `SEED_ADMIN_*` | first admin account, used only by `npm run db:seed` | – |

The server refuses to start if a required value is missing, so mistakes show up immediately.

---

## 7. API overview

All routes start with `/api`. Everything except `POST /auth/login` needs the header `Authorization: Bearer <token>`.

| Method & path | Who | What |
|---------------|-----|------|
| `POST /auth/login` | anyone | log in, returns token + user |
| `GET /auth/me` | any user | current user |
| `POST /auth/change-password` | any user | change own password |
| `GET/POST/PUT/DELETE /students` | admin | manage students |
| `GET/POST/PUT/DELETE /faculty` | admin | manage faculty |
| `GET /faculty/me/dashboard`, `GET /faculty/me/subjects` | faculty | own dashboard data |
| `GET /subjects` | all | admin: all · faculty: own · student: enrolled |
| `POST/PUT/DELETE /subjects`, `POST /subjects/:id/sync-enrollment` | admin | manage subjects |
| `GET /labs` | all | list labs |
| `POST/PUT/DELETE /labs`, `GET /labs/:id/qr` | admin | manage labs, fixed lab QR |
| `POST /labs/sessions/start` | faculty | start session |
| `POST /labs/sessions/:id/end` | faculty (owner) / admin | end session |
| `GET /labs/sessions`, `GET /labs/sessions/:id` | faculty (own) / admin | list / details |
| `GET /labs/sessions/:id/qr` | faculty (owner) / admin | current rotating QR |
| `POST /attendance/scan` | student | mark attendance from a QR |
| `GET /attendance/my/summary`, `/my/history`, `/my/active-sessions` | student | own attendance |
| `GET/PUT /attendance/session/:id` | faculty (owner) / admin | roster / manual marking |
| `POST /attendance/session/:id/upload` | faculty (owner) / admin | CSV upload |
| `GET /attendance/subject/:id/report` | faculty (own subject) / admin | per-student percentages |
| `GET /admin/stats` | admin | dashboard numbers |

### CSV format for attendance upload

```
roll_no,status
CS101,present
CS102,absent
CS103,late
```

`status` is optional (blank = present). Only students of the session's subject are accepted; bad rows are listed after the upload.

---

## 8. Testing – what was actually run

These checks were run on the finished project (Linux sandbox, Node 22, **MariaDB 10.11**):

| Check | Result |
|-------|--------|
| Backend API tests (`cd backend && npm test`): login, wrong passwords, role permissions, creating users / subjects / labs, enrollment rules, sessions, QR scan (valid, tampered, duplicate, not enrolled, fixed lab QR), manual marking, CSV upload, summaries and reports, protected deletes, disabled accounts, password change, bcrypt storage | 7 test groups, all passed |
| Frontend unit tests (`cd frontend && npm test`) | 2 tests passed |
| Frontend production build (`npm run build`) | compiles with no warnings |
| Browser end-to-end test (real Chromium, production build, real API and database): login/logout, role redirects, admin adding a lab and a student, auto-enrollment, faculty starting a session, student marking by typing the code, **student marking by camera scan** (fake camera video showing a QR), live update on the faculty screen, ending a session, manual marking, CSV upload, reports, student history, password change, 404 page | 23 of 23 steps passed (run twice) |

**Not tested – please be aware:**

* **MySQL 8 itself.** Tests ran on MariaDB, which is MySQL-compatible. The SQL uses standard features that both support, but it was not run on a real MySQL 8 server. If `npm run db:setup` shows an error on your MySQL, please send me the message.
* **Real phones and real cameras**, Windows, Firefox/Safari, and a deployment with HTTPS.
* Load / many students scanning at the same moment.

To run the backend tests yourself: `cd backend && npm test`. They use a **separate** database named `<DB_NAME>_test` (created and deleted automatically), so your real data is never touched. The MySQL user in `.env` must be allowed to create databases (the `root` user is).

---

## 9. Security notes

* Passwords are hashed with bcrypt (never stored or logged in plain text). Login errors are generic ("Invalid email or password").
* Database password and JWT secret live only in `backend/.env`, which is git-ignored. **Never upload `.env` to GitHub.**
* **Important:** the original project contained a real-looking MySQL password inside `backend/config/db.js` and the JWT secret `"secretkey"`. Both are removed, but if that old code was ever shared or pushed anywhere, **change that MySQL password** now.
* Every query uses parameters (no SQL injection), inputs are validated, JSON bodies are limited to 100 KB, `helmet` adds safe headers, CORS only allows `CLIENT_URL`, login and scan endpoints are rate limited.
* CSV uploads are limited to 1 MB, `.csv` only, and are processed in memory (nothing is saved to disk).
* The QR secret of a session is never sent to the browser. QR tokens are HMAC signed and expire in about a minute, so a photo of the screen sent to a friend soon stops working.
* The login token is kept in the browser's `localStorage` (simple, but readable by any script running on the page). That is acceptable for this project; for a bigger deployment consider httpOnly cookies.

Known limitations: the fixed lab-door QR never changes, so someone could share a photo of it – set `ALLOW_STATIC_LAB_QR=false` to disable it. There is no "forgot password" email flow (the admin can reset a password from the Students / Faculty page). There is no GPS or face check, so a student physically outside the lab could still be handed a live code by a friend inside.

---

## 10. Deployment tips

* Use **HTTPS** (needed for the phone camera). Put the app behind a reverse proxy such as Nginx or Caddy.
* Backend: set `NODE_ENV=production`, a strong `JWT_SECRET`, a dedicated MySQL user (not `root`) that only has rights on this database, and `CLIENT_URL` = your website address.
* Frontend: set `REACT_APP_API_URL` to your API address, run `npm run build` and serve the `build` folder with any static web server.
* Do not run `db:seed-demo` or `db:reset` in production.

---

## 11. Troubleshooting

| Problem | Fix |
|---------|-----|
| `'npm' is not recognized` | Install Node.js, then close and reopen Command Prompt (or restart the PC). |
| PowerShell says *"running scripts is disabled"* | Use **Command Prompt** instead, or run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. |
| `Missing environment variable JWT_SECRET` / `JWT_SECRET is too weak` | You did not create `backend\.env`, or still have the example text. See Step 3. |
| `Access denied for user 'root'` | `DB_PASSWORD` in `.env` is wrong. |
| `connect ECONNREFUSED 127.0.0.1:3306` | MySQL is not running. Open *Services* (Windows key → "Services") and start **MySQL80**. |
| `Unknown database 'attendance_system'` | Run `npm run db:setup` in `backend`. |
| `Unknown column ... in field list` / odd SQL errors after upgrading from the old project | The old tables have a different layout: run `npm run db:reset`, then `npm run db:seed`. |
| Login page says *"Cannot reach the server"* | The backend is not running (Step 3) or `REACT_APP_API_URL` is wrong. |
| Browser console shows a **CORS** error | Put the exact address you use in the browser into `CLIENT_URL` in `backend\.env` and restart the backend. |
| Port 3000 or 5000 already in use | Close the other program, or change `PORT` in `backend\.env` (and `REACT_APP_API_URL` in the frontend). |
| Camera does not open | Allow camera permission; it needs `localhost` or HTTPS. Use the paste-code box as a fallback. |
| "This QR code has expired" | Scan the code that is currently on the faculty screen. Check the phone/PC clocks are roughly correct. |
| Logo on the home page is missing | The home page loads a placeholder logo from the internet; it only needs Wi-Fi. |

---

## 12. What was changed from the original ZIP

* Kept: folder structure, React + Express + MySQL, bcryptjs, jsonwebtoken, multer, csv-parser, dotenv, the Home / Login look, the `/api/auth/login` route and the `users` table idea.
* Implemented all empty files: 5 admin pages, 3 faculty pages, 3 student pages, `NotFound`, components, auth context, services, and all backend controllers / models / routes. Added `ManageLabs`, `ChangePassword`, subject / admin routes and middleware, which the planned features needed.
* Fixed: hardcoded DB password and JWT secret (now `.env`), passwords written to the console on login, missing `axios` dependency, `Login.css` rules that restyled every button/input in the app (now scoped to the login box), the default failing React test, single MySQL connection (now a pool).
* `backend/hash.js` now takes the password as an argument instead of a fixed `admin123`.

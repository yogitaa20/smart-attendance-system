// Integration tests: they start the real API and talk to a real MySQL database.
// SAFETY: tests use a SEPARATE database called "<DB_NAME>_test" (created and wiped automatically).
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { execFileSync } = require("child_process");

require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
process.env.DB_NAME = `${process.env.DB_NAME || "attendance_system"}_test`.replace(/_test_test$/, "_test");
process.env.LOGIN_RATE_LIMIT = "1000";
process.env.QR_ROTATE_SECONDS = "30";
process.env.JWT_SECRET = process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32 && !process.env.JWT_SECRET.startsWith("REPLACE_WITH")
  ? process.env.JWT_SECRET : "test-only-secret-test-only-secret-1234567890";

let server, base;
const ctx = {};

async function api(method, url, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
  const res = await fetch(base + url, { method, headers, body: payload });
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }
  return { status: res.status, data };
}

const login = async (email, password) => (await api("POST", "/api/auth/login", { body: { email, password } }));

before(async () => {
  assert.ok(process.env.DB_NAME.endsWith("_test"));
  execFileSync(process.execPath, [path.join(__dirname, "..", "scripts", "setupDb.js"), "--reset"], {
    env: process.env, stdio: "inherit",
  });
  const bcrypt = require("bcryptjs");
  const User = require("../models/userModel");
  await User.createUser({ name: "Admin", email: "admin@test.local", password: await bcrypt.hash("Admin@12345", 4), role: "admin" });
  const app = require("../app");
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((r) => server.close(r));
  const pool = require("../config/db");
  await pool.query(`DROP DATABASE IF EXISTS \`${process.env.DB_NAME}\``);
  await pool.end();
});

test("health check and auth basics", async () => {
  assert.equal((await api("GET", "/api/health")).status, 200);
  assert.equal((await api("GET", "/api/students")).status, 401);
  assert.equal((await login("admin@test.local", "wrong-pass1")).status, 401);
  assert.equal((await login("nobody@test.local", "Admin@12345")).status, 401);
  assert.equal((await login("", "")).status, 400);
  const ok = await login("ADMIN@test.local", "Admin@12345"); // email is case-insensitive
  assert.equal(ok.status, 200);
  assert.ok(ok.data.token);
  assert.equal(ok.data.user.role, "admin");
  assert.equal(ok.data.user.password, undefined);
  ctx.admin = ok.data.token;
  assert.equal((await api("GET", "/api/auth/me", { token: ctx.admin })).data.user.email, "admin@test.local");
  assert.equal((await api("GET", "/api/auth/me", { token: "garbage" })).status, 401);
});

test("admin creates faculty, students, subject and lab", async () => {
  const t = ctx.admin;
  const f = await api("POST", "/api/faculty", { token: t, body: { name: "Fac One", email: "f1@test.local", password: "Faculty@123", employee_id: "F1", department: "CS" } });
  assert.equal(f.status, 201);
  ctx.faculty1 = f.data;
  const f2 = await api("POST", "/api/faculty", { token: t, body: { name: "Fac Two", email: "f2@test.local", password: "Faculty@123", employee_id: "F2", department: "CS" } });
  assert.equal(f2.status, 201);

  // validation + duplicates
  assert.equal((await api("POST", "/api/faculty", { token: t, body: { name: "X", email: "f1@test.local", password: "Faculty@123", employee_id: "F9", department: "CS" } })).status, 409);
  assert.equal((await api("POST", "/api/students", { token: t, body: { name: "X", email: "x@test.local", password: "short", roll_no: "R0", department: "CS", semester: 5 } })).status, 400);
  assert.equal((await api("POST", "/api/students", { token: t, body: { name: "X", email: "not-an-email", password: "Student@123", roll_no: "R0", department: "CS", semester: 5 } })).status, 400);

  ctx.students = [];
  for (const [i, sem] of [[1, 5], [2, 5], [3, 5], [4, 3]]) {
    const s = await api("POST", "/api/students", { token: t, body: { name: `Student ${i}`, email: `s${i}@test.local`, password: "Student@123", roll_no: `R${i}`, department: "CS", semester: sem } });
    assert.equal(s.status, 201, JSON.stringify(s.data));
    assert.equal(s.data.password, undefined);
    ctx.students.push(s.data);
  }
  assert.equal((await api("POST", "/api/students", { token: t, body: { name: "Dup", email: "x2@test.local", password: "Student@123", roll_no: "R1", department: "CS", semester: 5 } })).status, 409);

  const sub = await api("POST", "/api/subjects", { token: t, body: { code: "cs501", name: "DB Lab", department: "CS", semester: 5, faculty_id: ctx.faculty1.id } });
  assert.equal(sub.status, 201);
  assert.equal(sub.data.code, "CS501");
  assert.equal(sub.data.student_count, 3, "only semester-5 CS students are enrolled");
  ctx.subject = sub.data;
  const sub2 = await api("POST", "/api/subjects", { token: t, body: { code: "CS999", name: "Other", department: "CS", semester: 5, faculty_id: f2.data.id } });
  ctx.otherSubject = sub2.data;

  const lab = await api("POST", "/api/labs", { token: t, body: { name: "Lab 1", code: "LAB1", location: "Block A", capacity: 40 } });
  assert.equal(lab.status, 201);
  ctx.lab = lab.data;
  assert.equal((await api("POST", "/api/labs", { token: t, body: { name: "Bad", code: "bad code!", capacity: 10 } })).status, 400);
  assert.equal((await api("POST", "/api/labs", { token: t, body: { name: "Dup", code: "LAB1" } })).status, 409);

  // updating a student's semester changes enrollment
  const upd = await api("PUT", `/api/students/${ctx.students[3].id}`, { token: t, body: { name: "Student 4", email: "s4@test.local", roll_no: "R4", department: "CS", semester: 5, is_active: true } });
  assert.equal(upd.status, 200);
  assert.equal((await api("GET", `/api/subjects`, { token: t })).data.find((x) => x.id === ctx.subject.id).student_count, 4);
  assert.equal((await api("PUT", `/api/students/${ctx.students[3].id}`, { token: t, body: { name: "Student 4", email: "s4@test.local", roll_no: "R4", department: "CS", semester: 3, is_active: true } })).status, 200);
  assert.equal((await api("GET", `/api/subjects`, { token: t })).data.find((x) => x.id === ctx.subject.id).student_count, 3);
});

test("role based access control", async () => {
  ctx.fac1 = (await login("f1@test.local", "Faculty@123")).data.token;
  ctx.fac2 = (await login("f2@test.local", "Faculty@123")).data.token;
  ctx.stu = [];
  for (let i = 1; i <= 4; i++) ctx.stu.push((await login(`s${i}@test.local`, "Student@123")).data.token);

  assert.equal((await api("GET", "/api/students", { token: ctx.stu[0] })).status, 403);
  assert.equal((await api("GET", "/api/students", { token: ctx.fac1 })).status, 403);
  assert.equal((await api("POST", "/api/subjects", { token: ctx.fac1, body: {} })).status, 403);
  assert.equal((await api("POST", "/api/labs/sessions/start", { token: ctx.admin, body: {} })).status, 403);
  assert.equal((await api("GET", "/api/admin/stats", { token: ctx.fac1 })).status, 403);
  assert.equal((await api("POST", "/api/attendance/scan", { token: ctx.fac1, body: { qr: "x" } })).status, 403);
  assert.equal((await api("GET", "/api/faculty/me/dashboard", { token: ctx.stu[0] })).status, 403);
});

test("faculty starts a session and students scan the rotating QR", async () => {
  // faculty 1 may not start a session for faculty 2's subject
  assert.equal((await api("POST", "/api/labs/sessions/start", { token: ctx.fac1, body: { subject_id: ctx.otherSubject.id, lab_id: ctx.lab.id } })).status, 403);

  const start = await api("POST", "/api/labs/sessions/start", { token: ctx.fac1, body: { subject_id: ctx.subject.id, lab_id: ctx.lab.id } });
  assert.equal(start.status, 201, JSON.stringify(start.data));
  assert.equal(start.data.qr_secret, undefined, "QR secret must never be sent to the browser");
  ctx.session = start.data;
  // second session in the same lab is blocked
  assert.equal((await api("POST", "/api/labs/sessions/start", { token: ctx.fac1, body: { subject_id: ctx.subject.id, lab_id: ctx.lab.id } })).status, 409);

  // other faculty cannot see this session's QR
  assert.equal((await api("GET", `/api/labs/sessions/${ctx.session.id}/qr`, { token: ctx.fac2 })).status, 403);
  const q = await api("GET", `/api/labs/sessions/${ctx.session.id}/qr`, { token: ctx.fac1 });
  assert.equal(q.status, 200);
  assert.match(q.data.payload, /^SAS\|S\|\d+\|[0-9a-f]{20}$/);

  // student 1: good scan, then duplicate
  const ok = await api("POST", "/api/attendance/scan", { token: ctx.stu[0], body: { qr: q.data.payload } });
  assert.equal(ok.status, 201, JSON.stringify(ok.data));
  assert.equal(ok.data.status, "present");
  assert.equal((await api("POST", "/api/attendance/scan", { token: ctx.stu[0], body: { qr: q.data.payload } })).status, 409);

  // tampered token / garbage / wrong session id
  const bad = q.data.payload.replace(/.$/, (c) => (c === "0" ? "1" : "0"));
  assert.equal((await api("POST", "/api/attendance/scan", { token: ctx.stu[1], body: { qr: bad } })).status, 400);
  assert.equal((await api("POST", "/api/attendance/scan", { token: ctx.stu[1], body: { qr: "hello" } })).status, 400);
  assert.equal((await api("POST", "/api/attendance/scan", { token: ctx.stu[1], body: { qr: "SAS|S|99999|abc" } })).status, 400);
  assert.equal((await api("POST", "/api/attendance/scan", { token: ctx.stu[1], body: {} })).status, 400);

  // fixed lab QR also works (student 2)
  const labQr = await api("GET", `/api/labs/${ctx.lab.id}/qr`, { token: ctx.admin });
  assert.equal(labQr.data.payload, "SAS|L|LAB1");
  const viaLab = await api("POST", "/api/attendance/scan", { token: ctx.stu[1], body: { qr: labQr.data.payload } });
  assert.equal(viaLab.status, 201, JSON.stringify(viaLab.data));

  // student 4 is not enrolled (semester 3) -> rejected. Student with no enrollment gets 403
  const notEnrolled = await api("POST", "/api/attendance/scan", { token: ctx.stu[3], body: { qr: q.data.payload } });
  assert.equal(notEnrolled.status, 403);

  // a student sees the active session
  const act = await api("GET", "/api/attendance/my/active-sessions", { token: ctx.stu[2] });
  assert.equal(act.data.length, 1);
  assert.equal(act.data[0].my_status, null);
});

test("faculty roster, manual marking and CSV upload", async () => {
  const sid = ctx.session.id;
  assert.equal((await api("GET", `/api/attendance/session/${sid}`, { token: ctx.fac2 })).status, 403);
  const roster = await api("GET", `/api/attendance/session/${sid}`, { token: ctx.fac1 });
  assert.equal(roster.status, 200);
  assert.equal(roster.data.students.length, 3);
  assert.deepEqual(roster.data.students.map((s) => s.status), ["present", "present", null]);

  // manual: mark student 3 late, student 1 absent (override)
  const s3 = roster.data.students[2].student_id, s1 = roster.data.students[0].student_id;
  const m = await api("PUT", `/api/attendance/session/${sid}`, { token: ctx.fac1, body: { records: [{ student_id: s3, status: "late" }, { student_id: s1, status: "absent" }] } });
  assert.equal(m.status, 200, JSON.stringify(m.data));
  // invalid status / student outside the session
  assert.equal((await api("PUT", `/api/attendance/session/${sid}`, { token: ctx.fac1, body: { records: [{ student_id: s3, status: "maybe" }] } })).status, 400);
  assert.equal((await api("PUT", `/api/attendance/session/${sid}`, { token: ctx.fac1, body: { records: [{ student_id: ctx.students[3].id, status: "present" }] } })).status, 400);

  // student 1 was marked absent manually -> may scan again and become present
  const q = await api("GET", `/api/labs/sessions/${sid}/qr`, { token: ctx.fac1 });
  assert.equal((await api("POST", "/api/attendance/scan", { token: ctx.stu[0], body: { qr: q.data.payload } })).status, 201);

  // CSV upload
  const csv = "roll_no,status\nR1,present\nR2,absent\nR3,L\nR4,present\nR77,present\nR1,present\n";
  const fd = new FormData();
  fd.append("file", new Blob([csv], { type: "text/csv" }), "attendance.csv");
  const up = await api("POST", `/api/attendance/session/${sid}/upload`, { token: ctx.fac1, form: fd });
  assert.equal(up.status, 200, JSON.stringify(up.data));
  assert.equal(up.data.saved, 3);
  assert.equal(up.data.errors.length, 2); // R4 (not in subject) and R77 (unknown)

  const fd2 = new FormData();
  fd2.append("file", new Blob(["hello"], { type: "text/plain" }), "x.txt");
  assert.equal((await api("POST", `/api/attendance/session/${sid}/upload`, { token: ctx.fac1, form: fd2 })).status, 400);
  const fd3 = new FormData();
  fd3.append("file", new Blob(["name,x\na,b\n"], { type: "text/csv" }), "x.csv");
  assert.equal((await api("POST", `/api/attendance/session/${sid}/upload`, { token: ctx.fac1, form: fd3 })).status, 400);

  const after = await api("GET", `/api/attendance/session/${sid}`, { token: ctx.fac1 });
  assert.deepEqual(after.data.students.map((s) => s.status), ["present", "absent", "late"]);
});

test("ending a session, summaries and reports", async () => {
  const sid = ctx.session.id;
  assert.equal((await api("POST", `/api/labs/sessions/${sid}/end`, { token: ctx.fac2 })).status, 403);
  const end = await api("POST", `/api/labs/sessions/${sid}/end`, { token: ctx.fac1 });
  assert.equal(end.status, 200);
  assert.equal(end.data.status, "ended");
  assert.equal((await api("POST", `/api/labs/sessions/${sid}/end`, { token: ctx.fac1 })).status, 400);
  // QR of an ended session is no longer available and scanning fails
  assert.equal((await api("GET", `/api/labs/sessions/${sid}/qr`, { token: ctx.fac1 })).status, 400);
  assert.equal((await api("POST", "/api/attendance/scan", { token: ctx.stu[2], body: { qr: "SAS|L|LAB1" } })).status, 400);

  // second session so percentages are not trivially 100 / 0
  const s2 = await api("POST", "/api/labs/sessions/start", { token: ctx.fac1, body: { subject_id: ctx.subject.id, lab_id: ctx.lab.id } });
  const q = await api("GET", `/api/labs/sessions/${s2.data.id}/qr`, { token: ctx.fac1 });
  assert.equal((await api("POST", "/api/attendance/scan", { token: ctx.stu[0], body: { qr: q.data.payload } })).status, 201);
  assert.equal((await api("POST", `/api/labs/sessions/${s2.data.id}/end`, { token: ctx.fac1 })).status, 200);

  const sum = await api("GET", "/api/attendance/my/summary", { token: ctx.stu[0] });
  assert.equal(sum.status, 200);
  assert.equal(sum.data.subjects[0].total_sessions, 2);
  assert.equal(sum.data.subjects[0].attended, 2);
  assert.equal(sum.data.overall.percentage, 100);
  const sum2 = await api("GET", "/api/attendance/my/summary", { token: ctx.stu[1] });
  assert.equal(sum2.data.subjects[0].attended, 0); // absent in session 1 (CSV), none in session 2
  assert.equal(sum2.data.subjects[0].percentage, 0);

  const hist = await api("GET", "/api/attendance/my/history", { token: ctx.stu[1] });
  assert.equal(hist.data.length, 2);
  assert.ok(hist.data.every((h) => h.status === "absent"));

  const rep = await api("GET", `/api/attendance/subject/${ctx.subject.id}/report`, { token: ctx.fac1 });
  assert.equal(rep.status, 200);
  assert.equal(rep.data.total_sessions, 2);
  assert.equal(rep.data.students.length, 3);
  assert.equal((await api("GET", `/api/attendance/subject/${ctx.subject.id}/report`, { token: ctx.fac2 })).status, 403);

  const dash = await api("GET", "/api/faculty/me/dashboard", { token: ctx.fac1 });
  assert.equal(dash.data.stats.sessions, 2);
  assert.equal(dash.data.active_session, null);

  const stats = await api("GET", "/api/admin/stats", { token: ctx.admin });
  assert.equal(stats.data.stats.students, 4);
  assert.equal(stats.data.stats.faculty, 2);
  assert.ok(stats.data.stats.attendance_today >= 1);
});

test("protected deletes and account management", async () => {
  const t = ctx.admin;
  // a lab / subject / faculty with session history cannot be deleted
  assert.equal((await api("DELETE", `/api/labs/${ctx.lab.id}`, { token: t })).status, 409);
  assert.equal((await api("DELETE", `/api/subjects/${ctx.subject.id}`, { token: t })).status, 409);
  assert.equal((await api("DELETE", `/api/faculty/${ctx.faculty1.id}`, { token: t })).status, 409);
  // deleting a student works and removes their data
  assert.equal((await api("DELETE", `/api/students/${ctx.students[3].id}`, { token: t })).status, 200);
  assert.equal((await api("DELETE", `/api/students/${ctx.students[3].id}`, { token: t })).status, 404);

  // disabling an account blocks login and existing tokens
  const sId = ctx.students[2].id;
  assert.equal((await api("PUT", `/api/students/${sId}`, { token: t, body: { name: "Student 3", email: "s3@test.local", roll_no: "R3", department: "CS", semester: 5, is_active: false } })).status, 200);
  assert.equal((await login("s3@test.local", "Student@123")).status, 403);
  assert.equal((await api("GET", "/api/attendance/my/summary", { token: ctx.stu[2] })).status, 401);

  // admin resets a password, user changes it
  assert.equal((await api("PUT", `/api/students/${ctx.students[0].id}`, { token: t, body: { name: "Student 1", email: "s1@test.local", roll_no: "R1", department: "CS", semester: 5, is_active: true, password: "NewPass@123" } })).status, 200);
  assert.equal((await login("s1@test.local", "Student@123")).status, 401);
  const re = await login("s1@test.local", "NewPass@123");
  assert.equal(re.status, 200);
  assert.equal((await api("POST", "/api/auth/change-password", { token: re.data.token, body: { currentPassword: "wrong", newPassword: "Another@123" } })).status, 400);
  assert.equal((await api("POST", "/api/auth/change-password", { token: re.data.token, body: { currentPassword: "NewPass@123", newPassword: "weak" } })).status, 400);
  assert.equal((await api("POST", "/api/auth/change-password", { token: re.data.token, body: { currentPassword: "NewPass@123", newPassword: "Another@123" } })).status, 200);
  assert.equal((await login("s1@test.local", "Another@123")).status, 200);

  // passwords are stored as bcrypt hashes
  const pool = require("../config/db");
  const [[row]] = await pool.query("SELECT password FROM users WHERE email = 's1@test.local'");
  assert.match(row.password, /^\$2[aby]\$/);
});

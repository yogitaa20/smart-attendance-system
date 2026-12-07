const { Readable } = require("stream");
const csv = require("csv-parser");
const env = require("../config/env");
const Attendance = require("../models/attendanceModel");
const Lab = require("../models/labModel");
const Student = require("../models/studentModel");
const Subject = require("../models/subjectModel");
const { HttpError, parseId } = require("../utils/http");
const { requireFaculty, getSessionForUser } = require("../utils/access");
const qr = require("../utils/qr");

const STATUSES = ["present", "late", "absent"];

/* ----------------------- student scans a QR ----------------------- */

exports.scan = async (req, res) => {
  const raw = (req.body || {}).qr;
  if (typeof raw !== "string" || raw.length > 200) throw new HttpError(400, "Invalid QR code");
  const parsed = qr.parsePayload(raw);
  if (!parsed) throw new HttpError(400, "This is not a valid attendance QR code");

  const student = await Student.getByUserId(req.user.id);
  if (!student) throw new HttpError(403, "Only students can mark attendance by QR");

  await Lab.expireStaleSessions();
  let session;
  if (parsed.type === "session") {
    session = await Lab.getSession(parsed.sessionId);
    if (!session || session.status !== "active") throw new HttpError(400, "This session is not active (it may have ended)");
    if (!qr.verifySessionToken(session, parsed.token)) {
      throw new HttpError(400, "This QR code has expired. Please scan the latest code shown on the screen.");
    }
  } else {
    if (!env.allowStaticLabQr) throw new HttpError(400, "Fixed lab QR codes are disabled. Scan the live code shown by your faculty.");
    const lab = await Lab.getLabByCode(parsed.labCode);
    session = lab && (await Lab.getActiveByLab(lab.id));
    if (!session) throw new HttpError(400, "There is no active session in this lab right now");
  }

  if (!(await Subject.isEnrolled(session.subject_id, student.id))) {
    throw new HttpError(403, `You are not enrolled in ${session.subject_code} - ${session.subject_name}`);
  }

  const existing = await Attendance.getRecord(session.id, student.id);
  if (existing && existing.status !== "absent") {
    throw new HttpError(409, "Your attendance is already marked for this session");
  }

  const now = new Date();
  const minutesLate = (now - new Date(session.start_time)) / 60000;
  const status = minutesLate > env.lateAfterMinutes ? "late" : "present";
  await Attendance.upsertMany([
    { session_id: session.id, student_id: student.id, status, method: "qr", marked_at: now, marked_by: req.user.id },
  ]);

  res.status(201).json({
    message: status === "late" ? "Attendance marked (late)" : "Attendance marked successfully",
    status,
    subject: `${session.subject_code} - ${session.subject_name}`,
    lab: session.lab_name,
    marked_at: now,
  });
};

/* ---------------- faculty / admin: roster + manual ---------------- */

exports.sessionRoster = async (req, res) => {
  const session = await getSessionForUser(req.user, parseId(req.params.id));
  const students = await Attendance.getRoster(session.id, session.subject_id);
  res.json({ session: Lab.publicSession(session), students });
};

exports.markManual = async (req, res) => {
  const session = await getSessionForUser(req.user, parseId(req.params.id));
  const records = (req.body || {}).records;
  if (!Array.isArray(records) || records.length === 0 || records.length > 1000) {
    throw new HttpError(400, "Send a list of records (1 to 1000)");
  }
  const roster = await Attendance.getRoster(session.id, session.subject_id);
  const allowed = new Set(roster.map((s) => s.student_id));
  const now = new Date();
  const clean = records.map((r) => {
    const studentId = Number(r && r.student_id);
    if (!allowed.has(studentId)) throw new HttpError(400, `Student ${r && r.student_id} does not belong to this session`);
    if (!STATUSES.includes(r.status)) throw new HttpError(400, "Status must be present, late or absent");
    return { session_id: session.id, student_id: studentId, status: r.status, method: "manual", marked_at: now, marked_by: req.user.id };
  });
  await Attendance.upsertMany(clean);
  res.json({ message: `Saved attendance for ${clean.length} student(s)`, saved: clean.length });
};

/* -------------------------- CSV upload -------------------------- */

function normalizeStatus(value) {
  const s = String(value === undefined ? "present" : value).trim().toLowerCase();
  if (s === "") return "present";
  if (["present", "p", "yes", "y", "1", "true"].includes(s)) return "present";
  if (["absent", "a", "no", "n", "0", "false"].includes(s)) return "absent";
  if (["late", "l"].includes(s)) return "late";
  return null;
}

function parseCsv(buffer) {
  return new Promise((resolve, reject) => {
    const rows = [];
    Readable.from([buffer])
      .pipe(csv({ mapHeaders: ({ header }) => header.replace(/^\uFEFF/, "").trim().toLowerCase() }))
      .on("data", (row) => {
        if (rows.length >= 2000) return;
        rows.push(row);
      })
      .on("end", () => resolve(rows))
      .on("error", reject);
  });
}

exports.uploadCsv = async (req, res) => {
  const session = await getSessionForUser(req.user, parseId(req.params.id));
  if (!req.file) throw new HttpError(400, "Please choose a CSV file");
  let rows;
  try {
    rows = await parseCsv(req.file.buffer);
  } catch {
    throw new HttpError(400, "Could not read the CSV file");
  }
  if (rows.length === 0) throw new HttpError(400, "The CSV file has no data rows");
  if (!("roll_no" in rows[0])) throw new HttpError(400, 'The CSV needs a "roll_no" column (and optionally a "status" column)');

  const roster = await Attendance.getRoster(session.id, session.subject_id);
  const byRoll = new Map(roster.map((s) => [String(s.roll_no).toLowerCase(), s.student_id]));
  const errors = [];
  const latest = new Map(); // last row wins if a roll number is repeated
  const now = new Date();

  rows.forEach((row, i) => {
    const line = i + 2; // +1 header, +1 for 1-based
    const roll = String(row.roll_no || "").trim();
    if (!roll) return errors.push({ line, roll_no: "", reason: "Empty roll number" });
    const studentId = byRoll.get(roll.toLowerCase());
    if (!studentId) return errors.push({ line, roll_no: roll, reason: "Not a student of this subject" });
    const status = normalizeStatus(row.status);
    if (!status) return errors.push({ line, roll_no: roll, reason: `Unknown status "${row.status}"` });
    latest.set(studentId, { session_id: session.id, student_id: studentId, status, method: "csv", marked_at: now, marked_by: req.user.id });
  });

  await Attendance.upsertMany([...latest.values()]);
  res.json({
    message: `Saved attendance for ${latest.size} student(s)`,
    saved: latest.size,
    rows_read: rows.length,
    errors,
  });
};

/* ------------------------- student views ------------------------- */

async function currentStudent(req) {
  const s = await Student.getByUserId(req.user.id);
  if (!s) throw new HttpError(403, "Student profile not found for this account");
  return s;
}

exports.mySummary = async (req, res) => {
  const s = await currentStudent(req);
  const subjects = await Attendance.studentSummary(s.id);
  const total = subjects.reduce((n, x) => n + x.total_sessions, 0);
  const attended = subjects.reduce((n, x) => n + x.attended, 0);
  res.json({
    student: s,
    subjects,
    overall: { total_sessions: total, attended, percentage: total ? Math.round((attended / total) * 1000) / 10 : null },
  });
};

exports.myHistory = async (req, res) => {
  const s = await currentStudent(req);
  const subjectId = req.query.subject_id ? parseId(req.query.subject_id, "subject") : null;
  res.json(await Attendance.studentHistory(s.id, subjectId));
};

exports.myActiveSessions = async (req, res) => {
  const s = await currentStudent(req);
  await Lab.expireStaleSessions();
  res.json(await Attendance.activeSessionsForStudent(s.id));
};

/* --------------------------- reports --------------------------- */

exports.subjectReport = async (req, res) => {
  const subjectId = parseId(req.params.id, "subject");
  const subject = await Subject.getById(subjectId);
  if (!subject) throw new HttpError(404, "Subject not found");
  if (req.user.role === "faculty") {
    const me = await requireFaculty(req.user.id);
    if (subject.faculty_id !== me.id) throw new HttpError(403, "This is not your subject");
  }
  res.json({ subject, ...(await Attendance.subjectReport(subjectId)) });
};

const bcrypt = require("bcryptjs");
const env = require("../config/env");
const Faculty = require("../models/facultyModel");
const User = require("../models/userModel");
const Subject = require("../models/subjectModel");
const Lab = require("../models/labModel");
const { HttpError, parseId } = require("../utils/http");
const { requireFaculty } = require("../utils/access");
const v = require("../utils/validate");

function readFields(body, { passwordRequired }) {
  return {
    name: v.text(body, "name", "Name"),
    email: v.email(body),
    password: v.password(body, "password", { required: passwordRequired }),
    employee_id: v.text(body, "employee_id", "Employee ID", { max: 30 }),
    department: v.text(body, "department", "Department", { max: 80 }),
  };
}

exports.list = async (req, res) => {
  res.json(await Faculty.list((req.query.search || "").toString().trim()));
};

exports.create = async (req, res) => {
  const f = readFields(req.body || {}, { passwordRequired: true });
  const id = await Faculty.create({ ...f, passwordHash: await bcrypt.hash(f.password, env.bcryptRounds) });
  res.status(201).json(await Faculty.getById(id));
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  const body = req.body || {};
  const f = readFields(body, { passwordRequired: false });
  const existing = await Faculty.getById(id);
  if (!existing) throw new HttpError(404, "Faculty not found");
  const other = await User.findByEmail(f.email);
  if (other && other.id !== existing.user_id) throw new HttpError(409, "That email is already registered.");
  await Faculty.update(id, {
    ...f,
    is_active: v.bool(body, "is_active", true),
    passwordHash: f.password ? await bcrypt.hash(f.password, env.bcryptRounds) : null,
  });
  res.json(await Faculty.getById(id));
};

exports.remove = async (req, res) => {
  const ok = await Faculty.remove(parseId(req.params.id));
  if (!ok) throw new HttpError(404, "Faculty not found");
  res.json({ message: "Faculty deleted" });
};

// Faculty's own dashboard data
exports.myDashboard = async (req, res) => {
  const me = await requireFaculty(req.user.id);
  await Lab.expireStaleSessions();
  const subjects = await Subject.listForFaculty(me.id);
  const recent = await Lab.listSessions({ facultyId: me.id, limit: 10 });
  const active = await Lab.listSessions({ facultyId: me.id, status: "active", limit: 1 });
  const total = await Lab.listSessions({ facultyId: me.id, limit: 200 });
  res.json({
    profile: me,
    subjects,
    active_session: active[0] ? Lab.publicSession(active[0]) : null,
    recent_sessions: recent.map(Lab.publicSession),
    stats: { subjects: subjects.length, sessions: total.length },
  });
};

exports.mySubjects = async (req, res) => {
  const me = await requireFaculty(req.user.id);
  res.json(await Subject.listForFaculty(me.id));
};

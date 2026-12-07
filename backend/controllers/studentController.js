const bcrypt = require("bcryptjs");
const env = require("../config/env");
const Student = require("../models/studentModel");
const User = require("../models/userModel");
const { HttpError, parseId } = require("../utils/http");
const v = require("../utils/validate");

function readFields(body, { passwordRequired }) {
  return {
    name: v.text(body, "name", "Name"),
    email: v.email(body),
    password: v.password(body, "password", { required: passwordRequired }),
    roll_no: v.text(body, "roll_no", "Roll number", { max: 30 }),
    department: v.text(body, "department", "Department", { max: 80 }),
    semester: v.semester(body),
  };
}

exports.list = async (req, res) => {
  res.json(await Student.list((req.query.search || "").toString().trim()));
};

exports.create = async (req, res) => {
  const f = readFields(req.body || {}, { passwordRequired: true });
  const id = await Student.create({ ...f, passwordHash: await bcrypt.hash(f.password, env.bcryptRounds) });
  res.status(201).json(await Student.getById(id));
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  const body = req.body || {};
  const f = readFields(body, { passwordRequired: false });
  const existing = await Student.getById(id);
  if (!existing) throw new HttpError(404, "Student not found");
  const other = await User.findByEmail(f.email);
  if (other && other.id !== existing.user_id) throw new HttpError(409, "That email is already registered.");
  await Student.update(id, {
    ...f,
    is_active: v.bool(body, "is_active", true),
    passwordHash: f.password ? await bcrypt.hash(f.password, env.bcryptRounds) : null,
  });
  res.json(await Student.getById(id));
};

exports.remove = async (req, res) => {
  const ok = await Student.remove(parseId(req.params.id));
  if (!ok) throw new HttpError(404, "Student not found");
  res.json({ message: "Student deleted" });
};

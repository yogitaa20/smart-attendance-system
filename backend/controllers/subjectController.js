const Subject = require("../models/subjectModel");
const Faculty = require("../models/facultyModel");
const Student = require("../models/studentModel");
const { HttpError, parseId } = require("../utils/http");
const { requireFaculty } = require("../utils/access");
const v = require("../utils/validate");

async function readFields(body) {
  const fields = {
    code: v.text(body, "code", "Subject code", { max: 20 }).toUpperCase(),
    name: v.text(body, "name", "Subject name", { max: 120 }),
    department: v.text(body, "department", "Department", { max: 80 }),
    semester: v.semester(body),
    faculty_id: null,
  };
  if (body.faculty_id !== undefined && body.faculty_id !== null && body.faculty_id !== "") {
    fields.faculty_id = parseId(body.faculty_id, "faculty");
    if (!(await Faculty.getById(fields.faculty_id))) throw new HttpError(400, "Selected faculty does not exist");
  }
  return fields;
}

exports.list = async (req, res) => {
  const { role, id } = req.user;
  if (role === "admin") return res.json(await Subject.listAll());
  if (role === "faculty") return res.json(await Subject.listForFaculty((await requireFaculty(id)).id));
  const student = await Student.getByUserId(id);
  res.json(student ? await Subject.listForStudent(student.id) : []);
};

exports.create = async (req, res) => {
  const id = await Subject.create(await readFields(req.body || {}));
  res.status(201).json(await Subject.getById(id));
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  if (!(await Subject.getById(id))) throw new HttpError(404, "Subject not found");
  await Subject.update(id, await readFields(req.body || {}));
  res.json(await Subject.getById(id));
};

exports.remove = async (req, res) => {
  const ok = await Subject.remove(parseId(req.params.id));
  if (!ok) throw new HttpError(404, "Subject not found");
  res.json({ message: "Subject deleted" });
};

exports.syncEnrollment = async (req, res) => {
  const id = parseId(req.params.id);
  if (!(await Subject.getById(id))) throw new HttpError(404, "Subject not found");
  await Subject.syncSubjectEnrollments(id);
  res.json(await Subject.getById(id));
};

exports.students = async (req, res) => {
  const id = parseId(req.params.id);
  const subject = await Subject.getById(id);
  if (!subject) throw new HttpError(404, "Subject not found");
  if (req.user.role === "faculty") {
    const me = await requireFaculty(req.user.id);
    if (subject.faculty_id !== me.id) throw new HttpError(403, "This is not your subject");
  }
  res.json(await Subject.listStudents(id));
};

const crypto = require("crypto");
const Lab = require("../models/labModel");
const Subject = require("../models/subjectModel");
const { HttpError, parseId } = require("../utils/http");
const { requireFaculty, getSessionForUser } = require("../utils/access");
const qr = require("../utils/qr");
const v = require("../utils/validate");

function readLab(body) {
  const code = v.text(body, "code", "Lab code", { max: 30 });
  if (!/^[A-Za-z0-9_-]+$/.test(code)) {
    throw new HttpError(400, "Lab code may contain only letters, numbers, - and _");
  }
  const capacity = Number(body.capacity === undefined || body.capacity === "" ? 30 : body.capacity);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000) {
    throw new HttpError(400, "Capacity must be a number from 1 to 1000");
  }
  return {
    name: v.text(body, "name", "Lab name", { max: 100 }),
    code,
    location: v.text(body, "location", "Location", { max: 150, required: false }),
    capacity,
    is_active: v.bool(body, "is_active", true),
  };
}

/* ------------------------------ labs ------------------------------ */

exports.listLabs = async (req, res) => {
  // Faculty and students only need the usable labs.
  res.json(await Lab.listLabs({ onlyActive: req.user.role !== "admin" }));
};

exports.createLab = async (req, res) => {
  const id = await Lab.createLab(readLab(req.body || {}));
  res.status(201).json(await Lab.getLab(id));
};

exports.updateLab = async (req, res) => {
  const id = parseId(req.params.id);
  if (!(await Lab.getLab(id))) throw new HttpError(404, "Lab not found");
  await Lab.updateLab(id, readLab(req.body || {}));
  res.json(await Lab.getLab(id));
};

exports.deleteLab = async (req, res) => {
  const ok = await Lab.deleteLab(parseId(req.params.id));
  if (!ok) throw new HttpError(404, "Lab not found");
  res.json({ message: "Lab deleted" });
};

// Fixed QR for the lab door (admin)
exports.labQr = async (req, res) => {
  const lab = await Lab.getLab(parseId(req.params.id));
  if (!lab) throw new HttpError(404, "Lab not found");
  res.json({ lab: { id: lab.id, name: lab.name, code: lab.code }, payload: qr.labPayload(lab.code) });
};

/* ---------------------------- sessions ---------------------------- */

exports.startSession = async (req, res) => {
  const body = req.body || {};
  const subjectId = parseId(body.subject_id, "subject");
  const labId = parseId(body.lab_id, "lab");
  const me = await requireFaculty(req.user.id);

  await Lab.expireStaleSessions();
  const subject = await Subject.getById(subjectId);
  if (!subject) throw new HttpError(404, "Subject not found");
  if (subject.faculty_id !== me.id) throw new HttpError(403, "You can only start sessions for your own subjects");
  const lab = await Lab.getLab(labId);
  if (!lab || !lab.is_active) throw new HttpError(400, "Selected lab is not available");
  if (await Lab.getActiveByLab(labId)) throw new HttpError(409, "That lab already has an active session");

  const id = await Lab.startSession({
    subject_id: subjectId,
    lab_id: labId,
    faculty_id: me.id,
    qr_secret: crypto.randomBytes(32).toString("hex"),
  });
  res.status(201).json(Lab.publicSession(await Lab.getSession(id)));
};

exports.endSession = async (req, res) => {
  const session = await getSessionForUser(req.user, parseId(req.params.id));
  if (session.status !== "active") throw new HttpError(400, "Session has already ended");
  await Lab.endSession(session.id);
  res.json(Lab.publicSession(await Lab.getSession(session.id)));
};

exports.listSessions = async (req, res) => {
  await Lab.expireStaleSessions();
  const opts = { limit: req.query.limit };
  if (req.query.status === "active" || req.query.status === "ended") opts.status = req.query.status;
  if (req.query.subject_id) opts.subjectId = parseId(req.query.subject_id, "subject");
  if (req.user.role === "faculty") opts.facultyId = (await requireFaculty(req.user.id)).id;
  res.json((await Lab.listSessions(opts)).map(Lab.publicSession));
};

exports.getSession = async (req, res) => {
  await Lab.expireStaleSessions();
  const session = await getSessionForUser(req.user, parseId(req.params.id));
  res.json(Lab.publicSession(await Lab.getSession(session.id)));
};

// Current rotating QR of an active session (faculty owner or admin)
exports.sessionQr = async (req, res) => {
  await Lab.expireStaleSessions();
  const session = await getSessionForUser(req.user, parseId(req.params.id));
  if (session.status !== "active") throw new HttpError(400, "This session has ended");
  res.json(qr.currentSessionQr(session));
};

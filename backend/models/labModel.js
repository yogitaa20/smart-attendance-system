const pool = require("../config/db");
const env = require("../config/env");

/* ------------------------------ labs ------------------------------ */

exports.listLabs = async ({ onlyActive = false } = {}) => {
  const [rows] = await pool.query(
    `SELECT l.*,
            (SELECT COUNT(*) FROM lab_sessions s WHERE s.lab_id = l.id AND s.status = 'active') AS active_sessions
     FROM labs l ${onlyActive ? "WHERE l.is_active = 1" : ""} ORDER BY l.name`
  );
  return rows;
};

exports.getLab = async (id) => {
  const [rows] = await pool.query("SELECT * FROM labs WHERE id = ?", [id]);
  return rows[0] || null;
};

exports.getLabByCode = async (code) => {
  const [rows] = await pool.query("SELECT * FROM labs WHERE code = ?", [code]);
  return rows[0] || null;
};

exports.createLab = async ({ name, code, location, capacity, is_active }) => {
  const [r] = await pool.query(
    "INSERT INTO labs (name, code, location, capacity, is_active) VALUES (?, ?, ?, ?, ?)",
    [name, code, location, capacity, is_active ? 1 : 0]
  );
  return r.insertId;
};

exports.updateLab = async (id, { name, code, location, capacity, is_active }) => {
  const [r] = await pool.query(
    "UPDATE labs SET name = ?, code = ?, location = ?, capacity = ?, is_active = ? WHERE id = ?",
    [name, code, location, capacity, is_active ? 1 : 0, id]
  );
  return r.affectedRows;
};

exports.deleteLab = async (id) => {
  const [r] = await pool.query("DELETE FROM labs WHERE id = ?", [id]);
  return r.affectedRows;
};

/* ---------------------------- sessions ---------------------------- */

const SESSION_SQL = `
  SELECT ls.id, ls.subject_id, ls.lab_id, ls.faculty_id, ls.start_time, ls.end_time, ls.status, ls.qr_secret,
         sub.code AS subject_code, sub.name AS subject_name,
         l.name AS lab_name, l.code AS lab_code,
         fu.name AS faculty_name,
         (SELECT COUNT(*) FROM attendance a WHERE a.session_id = ls.id AND a.status IN ('present','late')) AS present_count,
         (SELECT COUNT(*) FROM enrollments e WHERE e.subject_id = ls.subject_id) AS enrolled_count
  FROM lab_sessions ls
  JOIN subjects sub ON sub.id = ls.subject_id
  JOIN labs l ON l.id = ls.lab_id
  JOIN faculty f ON f.id = ls.faculty_id
  JOIN users fu ON fu.id = f.user_id`;

// Never send the QR secret to the browser.
exports.publicSession = (s) => {
  if (!s) return s;
  const { qr_secret, ...rest } = s; // eslint-disable-line no-unused-vars
  return rest;
};

// Sessions that were never ended are closed automatically after SESSION_MAX_HOURS.
exports.expireStaleSessions = async () => {
  const cutoff = new Date(Date.now() - env.sessionMaxHours * 3600 * 1000);
  await pool.query(
    `UPDATE lab_sessions SET status = 'ended',
       end_time = DATE_ADD(start_time, INTERVAL ? HOUR)
     WHERE status = 'active' AND start_time < ?`,
    [env.sessionMaxHours, cutoff]
  );
};

exports.getSession = async (id) => {
  const [rows] = await pool.query(`${SESSION_SQL} WHERE ls.id = ?`, [id]);
  return rows[0] || null;
};

exports.listSessions = async ({ facultyId, status, subjectId, limit = 50 } = {}) => {
  const where = [];
  const params = [];
  if (facultyId) { where.push("ls.faculty_id = ?"); params.push(facultyId); }
  if (status) { where.push("ls.status = ?"); params.push(status); }
  if (subjectId) { where.push("ls.subject_id = ?"); params.push(subjectId); }
  params.push(Math.min(Number(limit) || 50, 200));
  const [rows] = await pool.query(
    `${SESSION_SQL} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ls.start_time DESC LIMIT ?`,
    params
  );
  return rows;
};

exports.getActiveByLab = async (labId) => {
  const [rows] = await pool.query(`${SESSION_SQL} WHERE ls.lab_id = ? AND ls.status = 'active'`, [labId]);
  return rows[0] || null;
};

exports.startSession = async ({ subject_id, lab_id, faculty_id, qr_secret }) => {
  const [r] = await pool.query(
    "INSERT INTO lab_sessions (subject_id, lab_id, faculty_id, start_time, status, qr_secret) VALUES (?, ?, ?, ?, 'active', ?)",
    [subject_id, lab_id, faculty_id, new Date(), qr_secret]
  );
  return r.insertId;
};

exports.endSession = async (id) => {
  const [r] = await pool.query(
    "UPDATE lab_sessions SET status = 'ended', end_time = ? WHERE id = ? AND status = 'active'",
    [new Date(), id]
  );
  return r.affectedRows;
};

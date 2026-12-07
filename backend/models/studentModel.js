const pool = require("../config/db");
const userModel = require("./userModel");
const subjectModel = require("./subjectModel");

const BASE = `
  SELECT s.id, s.user_id, u.name, u.email, u.is_active, s.roll_no, s.department, s.semester, u.created_at
  FROM students s JOIN users u ON u.id = s.user_id`;

exports.list = async (search) => {
  if (search) {
    const like = `%${search}%`;
    const [rows] = await pool.query(
      `${BASE} WHERE u.name LIKE ? OR u.email LIKE ? OR s.roll_no LIKE ? OR s.department LIKE ? ORDER BY s.roll_no`,
      [like, like, like, like]
    );
    return rows;
  }
  const [rows] = await pool.query(`${BASE} ORDER BY s.roll_no`);
  return rows;
};

exports.getById = async (id) => {
  const [rows] = await pool.query(`${BASE} WHERE s.id = ?`, [id]);
  return rows[0] || null;
};

exports.getByUserId = async (userId) => {
  const [rows] = await pool.query(`${BASE} WHERE s.user_id = ?`, [userId]);
  return rows[0] || null;
};

exports.getByRollNo = async (rollNo) => {
  const [rows] = await pool.query(`${BASE} WHERE s.roll_no = ?`, [rollNo]);
  return rows[0] || null;
};

exports.create = async ({ name, email, passwordHash, roll_no, department, semester }) =>
  pool.withTransaction(async (conn) => {
    const userId = await userModel.createUser({ name, email, password: passwordHash, role: "student" }, conn);
    const [r] = await conn.query(
      "INSERT INTO students (user_id, roll_no, department, semester) VALUES (?, ?, ?, ?)",
      [userId, roll_no, department, semester]
    );
    await subjectModel.syncStudentEnrollments(r.insertId, conn);
    return r.insertId;
  });

exports.update = async (id, { name, email, passwordHash, is_active, roll_no, department, semester }) =>
  pool.withTransaction(async (conn) => {
    const [rows] = await conn.query("SELECT user_id FROM students WHERE id = ?", [id]);
    if (!rows[0]) return false;
    const userId = rows[0].user_id;
    await conn.query("UPDATE users SET name = ?, email = ?, is_active = ? WHERE id = ?", [name, email, is_active ? 1 : 0, userId]);
    if (passwordHash) await userModel.updatePassword(userId, passwordHash, conn);
    await conn.query(
      "UPDATE students SET roll_no = ?, department = ?, semester = ? WHERE id = ?",
      [roll_no, department, semester, id]
    );
    await subjectModel.syncStudentEnrollments(id, conn);
    return true;
  });

// Deleting the user row also deletes the student and all of their attendance (ON DELETE CASCADE).
exports.remove = async (id) => {
  const [rows] = await pool.query("SELECT user_id FROM students WHERE id = ?", [id]);
  if (!rows[0]) return false;
  await pool.query("DELETE FROM users WHERE id = ?", [rows[0].user_id]);
  return true;
};

exports.count = async () => {
  const [rows] = await pool.query("SELECT COUNT(*) AS n FROM students");
  return rows[0].n;
};

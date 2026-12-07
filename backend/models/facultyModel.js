const pool = require("../config/db");
const userModel = require("./userModel");

const BASE = `
  SELECT f.id, f.user_id, u.name, u.email, u.is_active, f.employee_id, f.department, u.created_at,
         (SELECT COUNT(*) FROM subjects s WHERE s.faculty_id = f.id) AS subject_count
  FROM faculty f JOIN users u ON u.id = f.user_id`;

exports.list = async (search) => {
  if (search) {
    const like = `%${search}%`;
    const [rows] = await pool.query(
      `${BASE} WHERE u.name LIKE ? OR u.email LIKE ? OR f.employee_id LIKE ? OR f.department LIKE ? ORDER BY u.name`,
      [like, like, like, like]
    );
    return rows;
  }
  const [rows] = await pool.query(`${BASE} ORDER BY u.name`);
  return rows;
};

exports.getById = async (id) => {
  const [rows] = await pool.query(`${BASE} WHERE f.id = ?`, [id]);
  return rows[0] || null;
};

exports.getByUserId = async (userId) => {
  const [rows] = await pool.query(`${BASE} WHERE f.user_id = ?`, [userId]);
  return rows[0] || null;
};

exports.create = async ({ name, email, passwordHash, employee_id, department }) =>
  pool.withTransaction(async (conn) => {
    const userId = await userModel.createUser({ name, email, password: passwordHash, role: "faculty" }, conn);
    const [r] = await conn.query(
      "INSERT INTO faculty (user_id, employee_id, department) VALUES (?, ?, ?)",
      [userId, employee_id, department]
    );
    return r.insertId;
  });

exports.update = async (id, { name, email, passwordHash, is_active, employee_id, department }) =>
  pool.withTransaction(async (conn) => {
    const [rows] = await conn.query("SELECT user_id FROM faculty WHERE id = ?", [id]);
    if (!rows[0]) return false;
    const userId = rows[0].user_id;
    await conn.query("UPDATE users SET name = ?, email = ?, is_active = ? WHERE id = ?", [name, email, is_active ? 1 : 0, userId]);
    if (passwordHash) await userModel.updatePassword(userId, passwordHash, conn);
    await conn.query("UPDATE faculty SET employee_id = ?, department = ? WHERE id = ?", [employee_id, department, id]);
    return true;
  });

// Fails with ER_ROW_IS_REFERENCED_2 if the faculty member already ran sessions.
exports.remove = async (id) => {
  const [rows] = await pool.query("SELECT user_id FROM faculty WHERE id = ?", [id]);
  if (!rows[0]) return false;
  await pool.query("DELETE FROM users WHERE id = ?", [rows[0].user_id]);
  return true;
};

exports.count = async () => {
  const [rows] = await pool.query("SELECT COUNT(*) AS n FROM faculty");
  return rows[0].n;
};

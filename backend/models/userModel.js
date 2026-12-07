const pool = require("../config/db");

// All functions accept an optional "db" (a pool or a transaction connection).

exports.findByEmail = async (email, db = pool) => {
  const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
  return rows[0] || null;
};

exports.findById = async (id, db = pool) => {
  const [rows] = await db.query(
    "SELECT id, name, email, role, is_active FROM users WHERE id = ?",
    [id]
  );
  return rows[0] || null;
};

exports.getWithPassword = async (id, db = pool) => {
  const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [id]);
  return rows[0] || null;
};

// "password" must already be a bcrypt hash.
exports.createUser = async ({ name, email, password, role }, db = pool) => {
  const [result] = await db.query(
    "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
    [name, email, password, role]
  );
  return result.insertId;
};

exports.updatePassword = async (id, passwordHash, db = pool) => {
  await db.query("UPDATE users SET password = ? WHERE id = ?", [passwordHash, id]);
};

exports.countByRole = async (role, db = pool) => {
  const [rows] = await db.query("SELECT COUNT(*) AS n FROM users WHERE role = ?", [role]);
  return rows[0].n;
};

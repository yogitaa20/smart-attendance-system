const pool = require("../config/db");

const LIST_SQL = `
  SELECT sub.id, sub.code, sub.name, sub.department, sub.semester, sub.faculty_id,
         fu.name AS faculty_name,
         (SELECT COUNT(*) FROM enrollments e WHERE e.subject_id = sub.id) AS student_count,
         (SELECT COUNT(*) FROM lab_sessions ls WHERE ls.subject_id = sub.id) AS session_count
  FROM subjects sub
  LEFT JOIN faculty f ON f.id = sub.faculty_id
  LEFT JOIN users fu ON fu.id = f.user_id`;

exports.listAll = async () => {
  const [rows] = await pool.query(`${LIST_SQL} ORDER BY sub.semester, sub.code`);
  return rows;
};

exports.listForFaculty = async (facultyId) => {
  const [rows] = await pool.query(`${LIST_SQL} WHERE sub.faculty_id = ? ORDER BY sub.semester, sub.code`, [facultyId]);
  return rows;
};

exports.listForStudent = async (studentId) => {
  const [rows] = await pool.query(
    `${LIST_SQL} WHERE sub.id IN (SELECT subject_id FROM enrollments WHERE student_id = ?) ORDER BY sub.code`,
    [studentId]
  );
  return rows;
};

exports.getById = async (id, db = pool) => {
  const [rows] = await db.query(`${LIST_SQL} WHERE sub.id = ?`, [id]);
  return rows[0] || null;
};

exports.isEnrolled = async (subjectId, studentId) => {
  const [rows] = await pool.query(
    "SELECT 1 FROM enrollments WHERE subject_id = ? AND student_id = ?",
    [subjectId, studentId]
  );
  return rows.length > 0;
};

exports.listStudents = async (subjectId) => {
  const [rows] = await pool.query(
    `SELECT st.id, st.roll_no, u.name, u.email
     FROM enrollments e
     JOIN students st ON st.id = e.student_id
     JOIN users u ON u.id = st.user_id
     WHERE e.subject_id = ? ORDER BY st.roll_no`,
    [subjectId]
  );
  return rows;
};

// Enrollment rule: a student belongs to every subject of the same department + semester.
exports.syncSubjectEnrollments = async (subjectId, db = pool) => {
  await db.query(
    `DELETE e FROM enrollments e
     JOIN subjects sub ON sub.id = e.subject_id
     JOIN students st ON st.id = e.student_id
     WHERE e.subject_id = ? AND (st.department <> sub.department OR st.semester <> sub.semester)`,
    [subjectId]
  );
  await db.query(
    `INSERT IGNORE INTO enrollments (subject_id, student_id)
     SELECT sub.id, st.id FROM subjects sub
     JOIN students st ON st.department = sub.department AND st.semester = sub.semester
     WHERE sub.id = ?`,
    [subjectId]
  );
};

exports.syncStudentEnrollments = async (studentId, db = pool) => {
  await db.query(
    `DELETE e FROM enrollments e
     JOIN subjects sub ON sub.id = e.subject_id
     JOIN students st ON st.id = e.student_id
     WHERE e.student_id = ? AND (st.department <> sub.department OR st.semester <> sub.semester)`,
    [studentId]
  );
  await db.query(
    `INSERT IGNORE INTO enrollments (subject_id, student_id)
     SELECT sub.id, st.id FROM students st
     JOIN subjects sub ON sub.department = st.department AND sub.semester = st.semester
     WHERE st.id = ?`,
    [studentId]
  );
};

exports.create = async ({ code, name, department, semester, faculty_id }) =>
  pool.withTransaction(async (conn) => {
    const [r] = await conn.query(
      "INSERT INTO subjects (code, name, department, semester, faculty_id) VALUES (?, ?, ?, ?, ?)",
      [code, name, department, semester, faculty_id]
    );
    await exports.syncSubjectEnrollments(r.insertId, conn);
    return r.insertId;
  });

exports.update = async (id, { code, name, department, semester, faculty_id }) =>
  pool.withTransaction(async (conn) => {
    const [r] = await conn.query(
      "UPDATE subjects SET code = ?, name = ?, department = ?, semester = ?, faculty_id = ? WHERE id = ?",
      [code, name, department, semester, faculty_id, id]
    );
    await exports.syncSubjectEnrollments(id, conn);
    return r.affectedRows;
  });

exports.remove = async (id) => {
  const [r] = await pool.query("DELETE FROM subjects WHERE id = ?", [id]);
  return r.affectedRows;
};

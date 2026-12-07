const pool = require("../config/db");

// Everyone who belongs to the session's subject (plus anyone who already has a record).
exports.getRoster = async (sessionId, subjectId) => {
  const [rows] = await pool.query(
    `SELECT st.id AS student_id, st.roll_no, u.name, a.status, a.method, a.marked_at
     FROM students st
     JOIN users u ON u.id = st.user_id
     LEFT JOIN enrollments e ON e.student_id = st.id AND e.subject_id = ?
     LEFT JOIN attendance a ON a.student_id = st.id AND a.session_id = ?
     WHERE e.student_id IS NOT NULL OR a.id IS NOT NULL
     ORDER BY st.roll_no`,
    [subjectId, sessionId]
  );
  return rows;
};

exports.getRecord = async (sessionId, studentId) => {
  const [rows] = await pool.query(
    "SELECT * FROM attendance WHERE session_id = ? AND student_id = ?",
    [sessionId, studentId]
  );
  return rows[0] || null;
};

// Insert or overwrite one record per (session, student).
exports.upsertMany = async (records, db = pool) => {
  if (!records.length) return 0;
  const values = records.map((r) => [r.session_id, r.student_id, r.status, r.method, r.marked_at, r.marked_by]);
  const [res] = await db.query(
    `INSERT INTO attendance (session_id, student_id, status, method, marked_at, marked_by) VALUES ?
     ON DUPLICATE KEY UPDATE status = VALUES(status), method = VALUES(method),
       marked_at = VALUES(marked_at), marked_by = VALUES(marked_by)`,
    [values]
  );
  return res.affectedRows;
};

/* ------------------------- student views ------------------------- */

// Percentages only count sessions that have ended.
exports.studentSummary = async (studentId) => {
  const [rows] = await pool.query(
    `SELECT sub.id AS subject_id, sub.code, sub.name,
       (SELECT COUNT(*) FROM lab_sessions ls WHERE ls.subject_id = sub.id AND ls.status = 'ended') AS total_sessions,
       (SELECT COUNT(*) FROM attendance a JOIN lab_sessions ls ON ls.id = a.session_id
          WHERE ls.subject_id = sub.id AND ls.status = 'ended' AND a.student_id = ? AND a.status IN ('present','late')) AS attended
     FROM enrollments e JOIN subjects sub ON sub.id = e.subject_id
     WHERE e.student_id = ? ORDER BY sub.code`,
    [studentId, studentId]
  );
  return rows.map((r) => ({
    ...r,
    percentage: r.total_sessions ? Math.round((r.attended / r.total_sessions) * 1000) / 10 : null,
  }));
};

// One row per ended session of the student's subjects; "absent" if no record exists.
exports.studentHistory = async (studentId, subjectId) => {
  const params = [studentId, studentId];
  let filter = "";
  if (subjectId) { filter = "AND ls.subject_id = ?"; params.push(subjectId); }
  const [rows] = await pool.query(
    `SELECT ls.id AS session_id, ls.start_time, ls.status AS session_status,
            sub.id AS subject_id, sub.code AS subject_code, sub.name AS subject_name, l.name AS lab_name,
            COALESCE(a.status, 'absent') AS status, a.method, a.marked_at
     FROM lab_sessions ls
     JOIN subjects sub ON sub.id = ls.subject_id
     JOIN labs l ON l.id = ls.lab_id
     LEFT JOIN attendance a ON a.session_id = ls.id AND a.student_id = ?
     WHERE (ls.subject_id IN (SELECT subject_id FROM enrollments WHERE student_id = ?) ${filter})
       AND (ls.status = 'ended' OR a.id IS NOT NULL)
     ORDER BY ls.start_time DESC LIMIT 500`,
    params
  );
  return rows;
};

exports.activeSessionsForStudent = async (studentId) => {
  const [rows] = await pool.query(
    `SELECT ls.id, ls.start_time, sub.code AS subject_code, sub.name AS subject_name,
            l.name AS lab_name, l.code AS lab_code, fu.name AS faculty_name,
            a.status AS my_status
     FROM lab_sessions ls
     JOIN subjects sub ON sub.id = ls.subject_id
     JOIN labs l ON l.id = ls.lab_id
     JOIN faculty f ON f.id = ls.faculty_id
     JOIN users fu ON fu.id = f.user_id
     LEFT JOIN attendance a ON a.session_id = ls.id AND a.student_id = ?
     WHERE ls.status = 'active'
       AND ls.subject_id IN (SELECT subject_id FROM enrollments WHERE student_id = ?)
     ORDER BY ls.start_time DESC`,
    [studentId, studentId]
  );
  return rows;
};

/* ------------------------ faculty / admin ------------------------ */

exports.subjectReport = async (subjectId) => {
  const [[{ total }]] = await pool.query(
    "SELECT COUNT(*) AS total FROM lab_sessions WHERE subject_id = ? AND status = 'ended'",
    [subjectId]
  );
  const [rows] = await pool.query(
    `SELECT st.id AS student_id, st.roll_no, u.name,
       (SELECT COUNT(*) FROM attendance a JOIN lab_sessions ls ON ls.id = a.session_id
          WHERE ls.subject_id = e.subject_id AND ls.status = 'ended'
            AND a.student_id = st.id AND a.status IN ('present','late')) AS attended
     FROM enrollments e JOIN students st ON st.id = e.student_id JOIN users u ON u.id = st.user_id
     WHERE e.subject_id = ? ORDER BY st.roll_no`,
    [subjectId]
  );
  return {
    total_sessions: total,
    students: rows.map((r) => ({
      ...r,
      percentage: total ? Math.round((r.attended / total) * 1000) / 10 : null,
    })),
  };
};

exports.adminStats = async (startOfToday) => {
  const [[counts]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM students) AS students,
       (SELECT COUNT(*) FROM faculty) AS faculty,
       (SELECT COUNT(*) FROM subjects) AS subjects,
       (SELECT COUNT(*) FROM labs) AS labs,
       (SELECT COUNT(*) FROM lab_sessions WHERE status = 'active') AS active_sessions`
  );
  const [[today]] = await pool.query(
    "SELECT COUNT(*) AS n FROM attendance WHERE status IN ('present','late') AND marked_at >= ?",
    [startOfToday]
  );
  return { ...counts, attendance_today: today.n };
};

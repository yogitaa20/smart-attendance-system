const { HttpError } = require("../utils/http");

function duplicateMessage(err) {
  const m = (err.sqlMessage || "").toLowerCase();
  if (m.includes("uq_users_email")) return "That email is already registered.";
  if (m.includes("uq_students_roll_no")) return "That roll number already exists.";
  if (m.includes("uq_faculty_employee_id")) return "That employee ID already exists.";
  if (m.includes("uq_subjects_code")) return "A subject with that code already exists.";
  if (m.includes("uq_labs_code")) return "A lab with that code already exists.";
  if (m.includes("uq_one_active_session_per_lab")) return "That lab already has an active session.";
  return "A record with the same value already exists.";
}

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON in request" });
  if (err.type === "entity.too.large") return res.status(413).json({ message: "Request is too large" });
  if (err.code === "LIMIT_FILE_SIZE") return res.status(400).json({ message: "File is too large (max 1 MB)" });
  if (err.name === "MulterError") return res.status(400).json({ message: err.message });
  if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ message: duplicateMessage(err) });
  if (err.code === "ER_ROW_IS_REFERENCED_2") {
    return res.status(409).json({
      message: "This record is still used by other records (for example attendance sessions), so it cannot be deleted. Deactivate it instead.",
    });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Something went wrong on the server" });
};

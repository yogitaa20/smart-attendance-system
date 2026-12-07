const { HttpError } = require("./http");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(body, field, label, { max = 100, required = true } = {}) {
  let v = body[field];
  if (v === undefined || v === null || (typeof v === "string" && v.trim() === "")) {
    if (required) throw new HttpError(400, `${label} is required`);
    return null;
  }
  if (typeof v !== "string") throw new HttpError(400, `${label} must be text`);
  v = v.trim();
  if (v.length > max) throw new HttpError(400, `${label} must be at most ${max} characters`);
  return v;
}

function email(body, field = "email") {
  const v = text(body, field, "Email", { max: 150 }).toLowerCase();
  if (!EMAIL_RE.test(v)) throw new HttpError(400, "Please enter a valid email address");
  return v;
}

// min 8 chars, at least one letter and one number, max 72 bytes (bcrypt limit)
function password(body, field = "password", { required = true } = {}) {
  const v = body[field];
  if (v === undefined || v === null || v === "") {
    if (required) throw new HttpError(400, "Password is required");
    return null;
  }
  if (typeof v !== "string") throw new HttpError(400, "Password must be text");
  if (v.length < 8) throw new HttpError(400, "Password must be at least 8 characters");
  if (Buffer.byteLength(v, "utf8") > 72) throw new HttpError(400, "Password is too long (max 72 characters)");
  if (!/[A-Za-z]/.test(v) || !/[0-9]/.test(v)) {
    throw new HttpError(400, "Password must contain at least one letter and one number");
  }
  return v;
}

function semester(body, field = "semester") {
  const n = Number(body[field]);
  if (!Number.isInteger(n) || n < 1 || n > 12) throw new HttpError(400, "Semester must be a number from 1 to 12");
  return n;
}

function bool(body, field, fallback = true) {
  const v = body[field];
  if (v === undefined || v === null) return fallback;
  return v === true || v === 1 || v === "1" || v === "true";
}

module.exports = { text, email, password, semester, bool };

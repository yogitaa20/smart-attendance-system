const { HttpError } = require("./http");
const Faculty = require("../models/facultyModel");
const Lab = require("../models/labModel");

async function requireFaculty(userId) {
  const f = await Faculty.getByUserId(userId);
  if (!f) throw new HttpError(403, "Faculty profile not found for this account");
  return f;
}

// Admin can access any session. Faculty can access only their own sessions.
async function getSessionForUser(user, sessionId) {
  const session = await Lab.getSession(sessionId);
  if (!session) throw new HttpError(404, "Session not found");
  if (user.role === "faculty") {
    const f = await requireFaculty(user.id);
    if (session.faculty_id !== f.id) throw new HttpError(403, "This is not your session");
  }
  return session;
}

module.exports = { requireFaculty, getSessionForUser };

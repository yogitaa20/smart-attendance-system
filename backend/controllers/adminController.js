const Attendance = require("../models/attendanceModel");
const Lab = require("../models/labModel");

exports.stats = async (req, res) => {
  await Lab.expireStaleSessions();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const [stats, active, recent] = await Promise.all([
    Attendance.adminStats(startOfToday),
    Lab.listSessions({ status: "active", limit: 50 }),
    Lab.listSessions({ limit: 10 }),
  ]);
  res.json({ stats, active_sessions: active.map(Lab.publicSession), recent_sessions: recent.map(Lab.publicSession) });
};

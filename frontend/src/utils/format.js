// Turn an API error into a readable message.
export const errMsg = (err, fallback = "Something went wrong") =>
  err?.response?.data?.message ||
  (err?.request && !err?.response ? "Cannot reach the server. Is the backend running?" : err?.message) ||
  fallback;

export const fmtDateTime = (v) => (v ? new Date(v).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "—");
export const fmtTime = (v) => (v ? new Date(v).toLocaleTimeString([], { timeStyle: "short" }) : "—");

export const ATTENDANCE_THRESHOLD = 75;
export const pctClass = (p) => (p === null || p === undefined ? "" : p >= ATTENDANCE_THRESHOLD ? "ok" : p >= 60 ? "warn" : "bad");
export const fmtPct = (p) => (p === null || p === undefined ? "—" : `${p}%`);

// QR code payloads and the rotating (short-lived) session token.
//
//  Live session QR : SAS|S|<sessionId>|<token>   (token changes every QR_ROTATE_SECONDS)
//  Fixed lab QR    : SAS|L|<labCode>             (printed and placed at the lab door)
const crypto = require("crypto");
const env = require("../config/env");

const windowIndex = (now = Date.now()) => Math.floor(now / 1000 / env.qrRotateSeconds);

function tokenFor(secret, sessionId, index) {
  return crypto.createHmac("sha256", secret).update(`${sessionId}:${index}`).digest("hex").slice(0, 20);
}

function currentSessionQr(session) {
  const now = Date.now();
  const index = windowIndex(now);
  const windowEnd = (index + 1) * env.qrRotateSeconds * 1000;
  return {
    payload: `SAS|S|${session.id}|${tokenFor(session.qr_secret, session.id, index)}`,
    rotateSeconds: env.qrRotateSeconds,
    expiresIn: Math.max(1, Math.ceil((windowEnd - now) / 1000)),
  };
}

// The current and the previous window are accepted, so a scan that started just
// before a refresh still works.
function verifySessionToken(session, token) {
  if (typeof token !== "string") return false;
  const index = windowIndex();
  return [index, index - 1].some((i) => {
    const expected = Buffer.from(tokenFor(session.qr_secret, session.id, i));
    const given = Buffer.from(token);
    return expected.length === given.length && crypto.timingSafeEqual(expected, given);
  });
}

const labPayload = (labCode) => `SAS|L|${labCode}`;

function parsePayload(raw) {
  if (typeof raw !== "string") return null;
  const parts = raw.trim().split("|");
  if (parts[0] !== "SAS") return null;
  if (parts[1] === "S" && parts.length === 4) {
    const sessionId = Number(parts[2]);
    if (!Number.isInteger(sessionId) || sessionId <= 0) return null;
    return { type: "session", sessionId, token: parts[3] };
  }
  if (parts[1] === "L" && parts.length === 3 && /^[A-Za-z0-9_-]{1,30}$/.test(parts[2])) {
    return { type: "lab", labCode: parts[2] };
  }
  return null;
}

module.exports = { currentSessionQr, verifySessionToken, labPayload, parsePayload };

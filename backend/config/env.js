// Loads and validates environment variables (from backend/.env).
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

function required(name) {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(
      `Missing environment variable ${name}. Copy backend/.env.example to backend/.env and fill it in.`
    );
  }
  return value;
}

function int(name, fallback, min = 1) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min) {
    throw new Error(`Environment variable ${name} must be a whole number >= ${min}.`);
  }
  return n;
}

const jwtSecret = required("JWT_SECRET");
if (jwtSecret.length < 32 || jwtSecret.startsWith("REPLACE_WITH")) {
  throw new Error(
    "JWT_SECRET is too weak. Use at least 32 random characters. Generate one with: " +
      "node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\""
  );
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: int("PORT", 5000),
  clientUrls: (process.env.CLIENT_URL || "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  db: {
    host: process.env.DB_HOST || "localhost",
    port: int("DB_PORT", 3306),
    user: required("DB_USER"),
    password: process.env.DB_PASSWORD || "",
    database: required("DB_NAME"),
  },
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  bcryptRounds: int("BCRYPT_ROUNDS", 10, 4),
  loginRateLimit: int("LOGIN_RATE_LIMIT", 20),
  qrRotateSeconds: int("QR_ROTATE_SECONDS", 30, 5),
  lateAfterMinutes: int("LATE_AFTER_MINUTES", 15, 0),
  sessionMaxHours: int("SESSION_MAX_HOURS", 4),
  allowStaticLabQr: (process.env.ALLOW_STATIC_LAB_QR || "true").toLowerCase() !== "false",
};

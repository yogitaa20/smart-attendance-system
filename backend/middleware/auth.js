const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/userModel");

// Checks the "Authorization: Bearer <token>" header and loads the user.
async function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentication required" });
  }
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    return res.status(401).json({ message: "Session expired or invalid. Please log in again." });
  }
  const user = await User.findById(payload.id);
  if (!user || !user.is_active) {
    return res.status(401).json({ message: "Account not found or disabled" });
  }
  req.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  next();
}

// Allows only the listed roles, e.g. authorize("admin", "faculty")
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "You do not have permission to do this" });
  }
  next();
};

module.exports = { authenticate, authorize };

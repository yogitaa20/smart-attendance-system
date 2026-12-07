const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/userModel");
const { HttpError } = require("../utils/http");
const validate = require("../utils/validate");

// Used so that "unknown email" takes as long as "wrong password" (prevents user guessing).
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", env.bcryptRounds);

exports.login = async (req, res) => {
  const body = req.body || {};
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) throw new HttpError(400, "Email and password are required");

  const user = await User.findByEmail(email);
  const ok = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, "Invalid email or password");
  if (!user.is_active) throw new HttpError(403, "This account has been disabled. Contact the administrator.");

  const token = jwt.sign({ id: user.id, role: user.role }, env.jwtSecret, {
    algorithm: "HS256",
    expiresIn: env.jwtExpiresIn,
  });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
};

exports.me = async (req, res) => {
  res.json({ user: req.user });
};

exports.changePassword = async (req, res) => {
  const body = req.body || {};
  const newPassword = validate.password(body, "newPassword");
  const user = await User.getWithPassword(req.user.id);
  const ok = typeof body.currentPassword === "string" && (await bcrypt.compare(body.currentPassword, user.password));
  if (!ok) throw new HttpError(400, "Current password is incorrect");
  await User.updatePassword(user.id, await bcrypt.hash(newPassword, env.bcryptRounds));
  res.json({ message: "Password changed successfully" });
};

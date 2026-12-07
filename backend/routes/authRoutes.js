const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();

const env = require("../config/env");
const authController = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.loginRateLimit,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts. Please try again in a few minutes." },
});

router.post("/login", loginLimiter, authController.login);
router.get("/me", authenticate, authController.me);
router.post("/change-password", authenticate, authController.changePassword);

module.exports = router;

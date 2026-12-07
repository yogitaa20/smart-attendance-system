const express = require("express");
const multer = require("multer");
const rateLimit = require("express-rate-limit");
const router = express.Router();
const c = require("../controllers/attendanceController");
const { authenticate, authorize } = require("../middleware/auth");
const { HttpError } = require("../utils/http");

const upload = multer({
  storage: multer.memoryStorage(), // the file is read in memory and never saved to disk
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (/\.csv$/i.test(file.originalname)) return cb(null, true);
    cb(new HttpError(400, "Only .csv files are allowed"));
  },
});

const scanLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many scan attempts. Please wait a minute." },
});

router.use(authenticate);

// student
router.post("/scan", authorize("student"), scanLimiter, c.scan);
router.get("/my/summary", authorize("student"), c.mySummary);
router.get("/my/history", authorize("student"), c.myHistory);
router.get("/my/active-sessions", authorize("student"), c.myActiveSessions);

// faculty / admin
router.get("/session/:id", authorize("admin", "faculty"), c.sessionRoster);
router.put("/session/:id", authorize("admin", "faculty"), c.markManual);
router.post("/session/:id/upload", authorize("admin", "faculty"), upload.single("file"), c.uploadCsv);
router.get("/subject/:id/report", authorize("admin", "faculty"), c.subjectReport);

module.exports = router;

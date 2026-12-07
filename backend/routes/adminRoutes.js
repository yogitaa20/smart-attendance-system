const express = require("express");
const router = express.Router();
const c = require("../controllers/adminController");
const { authenticate, authorize } = require("../middleware/auth");

router.get("/stats", authenticate, authorize("admin"), c.stats);

module.exports = router;

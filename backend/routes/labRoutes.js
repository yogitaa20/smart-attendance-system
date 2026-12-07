const express = require("express");
const router = express.Router();
const c = require("../controllers/labController");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate);

// ----- lab sessions (declared before "/:id" routes) -----
router.post("/sessions/start", authorize("faculty"), c.startSession);
router.get("/sessions", authorize("admin", "faculty"), c.listSessions);
router.get("/sessions/:id", authorize("admin", "faculty"), c.getSession);
router.post("/sessions/:id/end", authorize("admin", "faculty"), c.endSession);
router.get("/sessions/:id/qr", authorize("admin", "faculty"), c.sessionQr);

// ----- labs -----
router.get("/", c.listLabs);
router.post("/", authorize("admin"), c.createLab);
router.put("/:id", authorize("admin"), c.updateLab);
router.delete("/:id", authorize("admin"), c.deleteLab);
router.get("/:id/qr", authorize("admin"), c.labQr);

module.exports = router;

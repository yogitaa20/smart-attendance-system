const express = require("express");
const router = express.Router();
const c = require("../controllers/subjectController");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate);

router.get("/", c.list); // admin: all, faculty: own, student: enrolled
router.get("/:id/students", authorize("admin", "faculty"), c.students);
router.post("/", authorize("admin"), c.create);
router.put("/:id", authorize("admin"), c.update);
router.post("/:id/sync-enrollment", authorize("admin"), c.syncEnrollment);
router.delete("/:id", authorize("admin"), c.remove);

module.exports = router;

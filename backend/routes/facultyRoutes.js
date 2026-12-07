const express = require("express");
const router = express.Router();
const c = require("../controllers/facultyController");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate);

// Faculty's own data (must come before "/:id")
router.get("/me/dashboard", authorize("faculty"), c.myDashboard);
router.get("/me/subjects", authorize("faculty"), c.mySubjects);

// Admin manages faculty accounts
router.get("/", authorize("admin"), c.list);
router.post("/", authorize("admin"), c.create);
router.put("/:id", authorize("admin"), c.update);
router.delete("/:id", authorize("admin"), c.remove);

module.exports = router;

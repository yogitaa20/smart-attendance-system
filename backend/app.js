const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const env = require("./config/env");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.clientUrls }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/students", require("./routes/studentRoutes"));
app.use("/api/faculty", require("./routes/facultyRoutes"));
app.use("/api/subjects", require("./routes/subjectRoutes"));
app.use("/api/labs", require("./routes/labRoutes"));
app.use("/api/attendance", require("./routes/attendanceRoutes"));

app.use("/api", (req, res) => res.status(404).json({ message: "API route not found" }));
app.use(errorHandler);

module.exports = app;

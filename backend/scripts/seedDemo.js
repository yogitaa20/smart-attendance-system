// OPTIONAL: fills the database with sample data so you can try every feature.
// For learning/testing only - the demo accounts all share a well known password!
//   npm run db:seed-demo
const bcrypt = require("bcryptjs");
const env = require("../config/env");
const pool = require("../config/db");
const User = require("../models/userModel");
const Student = require("../models/studentModel");
const Faculty = require("../models/facultyModel");
const Subject = require("../models/subjectModel");
const Lab = require("../models/labModel");

const DEMO_PASSWORD = "Demo@12345";

(async () => {
  try {
    const hash = await bcrypt.hash(DEMO_PASSWORD, env.bcryptRounds);
    const skip = async (email) => !!(await User.findByEmail(email));

    if (!(await skip("faculty1@demo.test"))) {
      await Faculty.create({ name: "Dr. Asha Patil", email: "faculty1@demo.test", passwordHash: hash, employee_id: "F001", department: "Computer Science" });
    }
    if (!(await skip("faculty2@demo.test"))) {
      await Faculty.create({ name: "Prof. Rahul Deshmukh", email: "faculty2@demo.test", passwordHash: hash, employee_id: "F002", department: "Computer Science" });
    }
    const students = [
      ["Amit Kulkarni", "CS101"], ["Neha Joshi", "CS102"], ["Rohan Shinde", "CS103"],
      ["Priya More", "CS104"], ["Sagar Jadhav", "CS105"],
    ];
    for (const [i, [name, roll]] of students.entries()) {
      const email = `student${i + 1}@demo.test`;
      if (!(await skip(email))) {
        await Student.create({ name, email, passwordHash: hash, roll_no: roll, department: "Computer Science", semester: 5 });
      }
    }

    const [[f1]] = await pool.query("SELECT id FROM faculty WHERE employee_id = 'F001'");
    const [[f2]] = await pool.query("SELECT id FROM faculty WHERE employee_id = 'F002'");
    for (const [code, name, fid] of [["CS501", "Database Systems Lab", f1.id], ["CS502", "Web Technology Lab", f2.id]]) {
      const [r] = await pool.query("SELECT id FROM subjects WHERE code = ?", [code]);
      if (!r[0]) await Subject.create({ code, name, department: "Computer Science", semester: 5, faculty_id: fid });
    }
    for (const [code, name, location, capacity] of [["LAB1", "Computer Lab 1", "Block A, Room 101", 40], ["LAB2", "Computer Lab 2", "Block A, Room 102", 30]]) {
      if (!(await Lab.getLabByCode(code))) await Lab.createLab({ name, code, location, capacity, is_active: true });
    }

    console.log("Demo data ready.");
    console.log(`Demo logins (password for all: ${DEMO_PASSWORD}):`);
    console.log("  faculty1@demo.test, faculty2@demo.test");
    console.log("  student1@demo.test ... student5@demo.test");
    console.log("Do NOT use demo data in a real deployment.");
  } catch (err) {
    console.error("Demo seeding failed: " + err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();

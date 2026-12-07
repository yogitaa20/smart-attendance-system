// Creates the first admin account from SEED_ADMIN_* values in .env
//   npm run db:seed
const bcrypt = require("bcryptjs");
const env = require("../config/env");
const pool = require("../config/db");
const User = require("../models/userModel");
const v = require("../utils/validate");

(async () => {
  try {
    const name = process.env.SEED_ADMIN_NAME || "System Admin";
    const email = v.email({ email: process.env.SEED_ADMIN_EMAIL || "" });
    const password = v.password({ password: process.env.SEED_ADMIN_PASSWORD || "" });
    if (password === "choose_a_strong_password_here") throw new Error("Please set your own SEED_ADMIN_PASSWORD in .env");

    if (await User.findByEmail(email)) {
      console.log(`Admin "${email}" already exists - nothing to do.`);
    } else {
      await User.createUser({ name, email, password: await bcrypt.hash(password, env.bcryptRounds), role: "admin" });
      console.log(`Admin account created: ${email}`);
    }
  } catch (err) {
    console.error("Seeding failed: " + err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();

// Creates the database and all tables from ../database/schema.sql
//   npm run db:setup           -> creates anything that is missing
//   npm run db:reset           -> DELETES the whole database and recreates it (asks nothing, be careful!)
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const env = require("../config/env");

(async () => {
  const reset = process.argv.includes("--reset");
  let sql = fs.readFileSync(path.join(__dirname, "..", "..", "database", "schema.sql"), "utf8");
  // Use the database name from .env
  sql = sql.replace(/attendance_system/g, env.db.database.replace(/[^A-Za-z0-9_]/g, ""));

  let conn;
  try {
    conn = await mysql.createConnection({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      multipleStatements: true,
    });
    if (reset) {
      console.log(`Dropping database "${env.db.database}" ...`);
      await conn.query(`DROP DATABASE IF EXISTS \`${env.db.database}\``);
    }
    await conn.query(sql);
    console.log(`Database "${env.db.database}" is ready (all tables created).`);
  } catch (err) {
    console.error("Database setup failed: " + err.message);
    process.exitCode = 1;
  } finally {
    if (conn) await conn.end();
  }
})();

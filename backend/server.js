const env = require("./config/env");
const pool = require("./config/db");
const app = require("./app");

async function start() {
  try {
    await pool.query("SELECT 1");
    console.log(`MySQL connected (database: ${env.db.database})`);
  } catch (err) {
    console.error("\nCould not connect to MySQL: " + err.message);
    console.error("Check DB_HOST / DB_USER / DB_PASSWORD / DB_NAME in backend/.env and make sure MySQL is running.");
    console.error("If the database does not exist yet, run:  npm run db:setup\n");
    process.exit(1);
  }
  app.listen(env.port, () => console.log(`API running on http://localhost:${env.port}`));
}

start();

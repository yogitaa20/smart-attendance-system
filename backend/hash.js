// Helper: prints the bcrypt hash of a password.
// Usage:  node hash.js "MyPassword123"
const bcrypt = require("bcryptjs");

const password = process.argv[2];
if (!password) {
  console.error('Usage: node hash.js "<password>"');
  process.exit(1);
}
bcrypt.hash(password, 10, (err, hash) => {
  if (err) throw err;
  console.log(hash);
});

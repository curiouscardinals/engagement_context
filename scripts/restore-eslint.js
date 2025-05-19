const fs = require("fs");
const path = require("path");

// Path to the ESLint config file
const eslintConfigPath = path.join(process.cwd(), ".eslintrc.json");
const backupPath = `${eslintConfigPath}.backup`;

// Check if backup exists
if (fs.existsSync(backupPath)) {
  // Restore from backup
  const backupConfig = fs.readFileSync(backupPath, "utf8");
  fs.writeFileSync(eslintConfigPath, backupConfig, "utf8");
  console.log("ESLint configuration has been restored.");
} else {
  console.log("No backup found. Cannot restore ESLint configuration.");
}

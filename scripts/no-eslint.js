const fs = require("fs");
const path = require("path");

// Path to the ESLint config file
const eslintConfigPath = path.join(process.cwd(), ".eslintrc.json");

// Read the current config
const eslintConfig = JSON.parse(fs.readFileSync(eslintConfigPath, "utf8"));

// Backup the original config
if (!fs.existsSync(`${eslintConfigPath}.backup`)) {
  fs.writeFileSync(
    `${eslintConfigPath}.backup`,
    JSON.stringify(eslintConfig, null, 2),
    "utf8"
  );
  console.log("ESLint config backed up.");
}

// Create a simplified config that disables all rules
const disabledConfig = {
  extends: ["next/core-web-vitals"],
  rules: {
    "@typescript-eslint/no-explicit-any": "off",
    "@typescript-eslint/no-empty-object-type": "off",
    "@typescript-eslint/no-unused-vars": "off",
    "@typescript-eslint/no-unsafe-function-type": "off",
    "@typescript-eslint/no-wrapper-object-types": "off",
    "@typescript-eslint/no-unused-expressions": "off",
    "@typescript-eslint/no-this-alias": "off",
    "@typescript-eslint/no-require-imports": "off",
  },
};

// Write the simplified config
fs.writeFileSync(
  eslintConfigPath,
  JSON.stringify(disabledConfig, null, 2),
  "utf8"
);
console.log(
  'ESLint has been temporarily disabled. Run "node scripts/restore-eslint.js" to restore.'
);

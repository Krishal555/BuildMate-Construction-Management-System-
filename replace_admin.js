const fs = require('fs');
const path = require('path');

const directoriesToScan = [
  path.join(__dirname, 'client', 'src'),
  path.join(__dirname, 'server', 'src')
];

function replaceInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;

  // Replace role checks
  content = content.replace(/role === "admin"/g, 'role === "super_admin"');
  content = content.replace(/role === 'admin'/g, "role === 'super_admin'");
  content = content.replace(/role !== "admin"/g, 'role !== "super_admin"');
  content = content.replace(/role !== 'admin'/g, "role !== 'super_admin'");

  // Replace role assignments / arrays
  content = content.replace(/\["super_admin", "admin"\]/g, '["super_admin"]');
  content = content.replace(/\["admin", "super_admin"\]/g, '["super_admin"]');
  content = content.replace(/\["client", "project_manager", "engineer", "supplier", "contractor", "admin"\]/g, '["client", "project_manager", "engineer", "supplier", "contractor", "super_admin"]');

  // Replace middleware / logic
  content = content.replace(/if \(!\["super_admin", "admin"\]\.includes\(req\.user\.role\)\)/g, 'if (req.user.role !== "super_admin")');

  // Any explicit exact role matches
  content = content.replace(/role: "admin"/g, 'role: "super_admin"');
  content = content.replace(/role: 'admin'/g, "role: 'super_admin'");

  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated: ${filePath}`);
  }
}

function scanDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      scanDirectory(fullPath);
    } else if (fullPath.endsWith('.js') || fullPath.endsWith('.jsx')) {
      replaceInFile(fullPath);
    }
  }
}

for (const dir of directoriesToScan) {
  scanDirectory(dir);
}
console.log("Done updating 'admin' to 'super_admin'.");

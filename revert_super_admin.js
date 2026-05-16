import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();

const renames = [
  { old: 'client/src/layouts/SuperAdminLayout.jsx', new: 'client/src/layouts/AdminLayout.jsx' },
  { old: 'client/src/pages/Admin/SuperAdminDashboard.jsx', new: 'client/src/pages/Admin/AdminDashboard.jsx' },
  { old: 'server/src/routes/superAdminRoutes.js', new: 'server/src/routes/adminRoutes.js' },
  { old: 'server/src/controller/superAdminUserController.js', new: 'server/src/controller/adminUserController.js' },
];

const walk = (dir) => {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    if (file === 'node_modules' || file === '.git' || file === 'dist' || file.startsWith('.')) return;
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(filePath));
    } else {
      if (filePath.endsWith('.js') || filePath.endsWith('.jsx')) {
        results.push(filePath);
      }
    }
  });
  return results;
};

// 1. Rename files first
for (const { old: oldPath, new: newPath } of renames) {
  const fullOld = path.join(rootDir, oldPath);
  const fullNew = path.join(rootDir, newPath);
  if (fs.existsSync(fullOld)) {
    console.log(`Renaming ${oldPath} to ${newPath}`);
    fs.renameSync(fullOld, fullNew);
  }
}

// 2. Text replacements
const allFiles = walk(path.join(rootDir, 'client', 'src')).concat(walk(path.join(rootDir, 'server', 'src')));

let changedCount = 0;
for (const file of allFiles) {
  const content = fs.readFileSync(file, 'utf8');
  let newContent = content;

  // Replace occurrences
  newContent = newContent.replace(/super_admin/g, 'admin');
  newContent = newContent.replace(/Super Admin/g, 'Admin');
  newContent = newContent.replace(/superAdmin/g, 'admin');
  newContent = newContent.replace(/SuperAdmin/g, 'Admin');

  // Specific file names
  newContent = newContent.replace(/superAdminRoutes/g, 'adminRoutes');
  newContent = newContent.replace(/superAdminUserController/g, 'adminUserController');

  if (newContent !== content) {
    fs.writeFileSync(file, newContent);
    changedCount++;
  }
}

console.log(`Updated ${changedCount} files.`);

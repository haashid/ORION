const fs = require('fs');
const path = require('path');

function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (let entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

const cesiumSource = path.join(__dirname, 'node_modules', 'cesium', 'Build', 'Cesium');
const cesiumDest = path.join(__dirname, 'public', 'cesium');

try {
  console.log('Copying Cesium assets to public folder...');
  copyDir(cesiumSource, cesiumDest);
  console.log('Cesium assets copied successfully.');
} catch (err) {
  console.error('Error copying Cesium assets:', err);
  process.exit(1);
}

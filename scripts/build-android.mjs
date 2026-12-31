import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WWW_DST = path.join(ROOT, 'android', 'app', 'src', 'main', 'assets', 'www');

const COPY_FILES = [
  'index.html',
  'manifest.json',
  'icon.svg',
  'privacy.html'
];

const COPY_DIRS = ['src'];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function cleanDir(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  ensureDir(dir);
}

function copyRecursive(srcDir, dstDir) {
  ensureDir(dstDir);
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(srcPath, dstPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function main() {
  console.log('[ANDROID-SYNC] Syncing offline web bundle into android/app/src/main/assets/www ...');
  cleanDir(WWW_DST);

  for (const file of COPY_FILES) {
    const src = path.join(ROOT, file);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing required file: ${file}`);
    }
    const dst = path.join(WWW_DST, file);
    if (file === 'index.html') {
      // Android RuStore build uses native Yandex Mobile Ads bridge (window.IronBastionNative), NOT web /sdk.js
      let html = fs.readFileSync(src, 'utf8');
      html = html.replace(
        '</head>',
        '  <script>window.IB_STATIC_PORTAL = true; window.IB_ANDROID_RUSTORE = true;</script>\n</head>'
      );
      fs.writeFileSync(dst, html, 'utf8');
    } else {
      fs.copyFileSync(src, dst);
    }
  }

  for (const dir of COPY_DIRS) {
    copyRecursive(path.join(ROOT, dir), path.join(WWW_DST, dir));
  }

  console.log('[ANDROID-SYNC] Done! Ready for Gradle assembleRelease / bundleRelease.');
}

main();

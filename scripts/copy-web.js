/* Copy the static web app into www/ for Capacitor. The repo root stays the Pages root. */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'www');
const files = [
  'index.html',
  'styles.css',
  'app.js',
  'manifest.webmanifest',
  'sw.js',
  'favicon.svg',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'fonts/archivo-latin-var.woff2',
  'fonts/courier-prime-latin-400.woff2',
  'fonts/courier-prime-latin-700.woff2'
];

fs.rmSync(out, { recursive: true, force: true });
for (const rel of files) {
  const src = path.join(root, rel);
  const dest = path.join(out, rel);
  if (!fs.existsSync(src)) throw new Error(`Missing web file: ${rel}`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}
console.log(`Copied ${files.length} web files to www/`);

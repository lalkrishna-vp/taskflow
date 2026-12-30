/* Download the web fonts into www/ and point the Android copy of the page at them. */
const fs = require('node:fs');
const path = require('node:path');

const FONTS = [
  {
    file: 'archivo-latin-var.woff2',
    url: 'https://fonts.gstatic.com/s/archivo/v25/k3kPo8UDI-1M0wlSV9XAw6lQkqWY8Q82sLydOxI.woff2',
    family: 'Archivo',
    weight: '500 900',
    stretch: '100%'
  },
  {
    file: 'courier-prime-latin-400.woff2',
    url: 'https://fonts.gstatic.com/s/courierprime/v11/u-450q2lgwslOqpF_6gQ8kELawFpWg.woff2',
    family: 'Courier Prime',
    weight: '400'
  },
  {
    file: 'courier-prime-latin-700.woff2',
    url: 'https://fonts.gstatic.com/s/courierprime/v11/u-4k0q2lgwslOqpF_6gQ8kELY7pMT-Dfqw.woff2',
    family: 'Courier Prime',
    weight: '700'
  }
];

async function main() {
  const root = path.resolve(__dirname, '..');
  const www = path.join(root, 'www');
  const indexPath = path.join(www, 'index.html');
  if (!fs.existsSync(indexPath)) throw new Error('www/index.html is missing. Run "npm run build:web" first.');

  fs.mkdirSync(path.join(www, 'fonts'), { recursive: true });
  for (const font of FONTS) {
    const res = await fetch(font.url);
    if (!res.ok) throw new Error(`Could not download ${font.file}: HTTP ${res.status}`);
    const data = Buffer.from(await res.arrayBuffer());
    if (data.length < 1000) throw new Error(`Downloaded font is too small: ${font.file}`);
    fs.writeFileSync(path.join(www, 'fonts', font.file), data);
  }

  const css = `/* Bundled fonts for the offline Android app. */\n${FONTS.map((font) => `@font-face {
  font-family: "${font.family}";
  font-style: normal;
  font-weight: ${font.weight};${font.stretch ? `\n  font-stretch: ${font.stretch};` : ''}
  font-display: swap;
  src: url("fonts/${font.file}") format("woff2");
}`).join('\n')}\n`;
  fs.writeFileSync(path.join(www, 'fonts.css'), css);

  let html = fs.readFileSync(indexPath, 'utf8');
  html = html.replace(/^.*fonts\.(?:googleapis|gstatic)\.com.*\r?\n/gm, '');
  const anchor = '  <link rel="stylesheet" href="styles.css">';
  if (!html.includes(anchor)) throw new Error('Could not find the stylesheet link in www/index.html.');
  html = html.replace(anchor, `  <link rel="stylesheet" href="fonts.css">\n${anchor}`);
  fs.writeFileSync(indexPath, html);
  console.log(`Bundled ${FONTS.length} fonts into www/fonts and updated www/index.html.`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});

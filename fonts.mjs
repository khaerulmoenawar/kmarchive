// Copies the self-hosted web fonts from node_modules into ./fonts (run automatically by `npm run build`).
import fs from 'fs';
fs.mkdirSync('fonts', { recursive: true });
const cg = 'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-';
const dm = 'node_modules/@fontsource/dm-mono/files/dm-mono-latin-';
const files = [[cg + '300-normal.woff2'], [cg + '400-normal.woff2'], [cg + '500-normal.woff2'], [cg + '300-italic.woff2'], [cg + '400-italic.woff2'], [dm + '300-normal.woff2'], [dm + '400-normal.woff2']];
for (const [f] of files) { if (!fs.existsSync(f)) { console.warn('skip (not installed):', f); continue; } fs.copyFileSync(f, 'fonts/' + f.split('/').pop()); }
console.log('fonts ready');

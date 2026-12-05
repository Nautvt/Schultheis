/* Exporteert elk model als GLB naar 3d/models/, plus een overzicht in models/index.json.
   Gebruik: npm run export   (of: node tools/export-glb.mjs loveli-shampoo salon-schaar)
   Heeft Playwright met Chromium nodig: npm i -D playwright && npx playwright install chromium */
import { build } from 'esbuild';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ids = process.argv.slice(2);
const tmp = await mkdtemp(path.join(os.tmpdir(), 'schultheis-3d-'));

await build({
  entryPoints: [path.join(root, 'src/export-entry.js')], bundle: true, format: 'iife', logLevel: 'error',
  outfile: path.join(tmp, 'export.js'), loader: { '.png': 'dataurl', '.woff2': 'dataurl' },
});
await writeFile(path.join(tmp, 'export.html'), '<!doctype html><meta charset="utf-8"><script src="export.js"></script>');

let playwright;
try {
  playwright = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
} catch {
  console.error('Playwright ontbreekt. Installeer het met: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}
const { chromium } = playwright.default || playwright;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('pageerror', e => console.error(e.message));
await page.goto('file://' + path.join(tmp, 'export.html'));
const { files, manifest } = await page.evaluate(list => window.exportAll(list.length ? list : null), ids);
await browser.close();

for (const [id, b64] of Object.entries(files)) {
  const buf = Buffer.from(b64, 'base64');
  await writeFile(path.join(root, 'models', `${id}.glb`), buf);
  console.log(`${id}.glb`.padEnd(30), `${(buf.length / 1024).toFixed(0)} kB`);
}
if (!ids.length) await writeFile(path.join(root, 'models/index.json'), JSON.stringify(manifest, null, 2) + '\n');
await rm(tmp, { recursive: true, force: true });

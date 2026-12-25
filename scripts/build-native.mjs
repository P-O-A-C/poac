import { build } from 'esbuild';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const pageFiles = (await readdir(root, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html') && entry.name !== 'index.html')
  .map((entry) => entry.name);

// Rebuild only the native app output. The repository's original website files
// (including its root index.html) are never overwritten or relocated.
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const dir of ['assets', 'data', 'images']) {
  const source = path.join(root, dir);
  try {
    await cp(source, path.join(dist, dir), { recursive: true });
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

for (const file of ['manifest.webmanifest', 'sw.js']) {
  try {
    await cp(path.join(root, file), path.join(dist, file));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

// Bundle the native-only Capacitor bridge for the WebView.
await mkdir(path.join(dist, 'assets'), { recursive: true });
const bundlePath = path.join(dist, 'assets/dina-geofence.js');
const bundle = await build({
  entryPoints: [path.join(root, 'app-src/dina-geofence.js')],
  bundle: true,
  platform: 'browser',
  target: ['es2020'],
  format: 'iife',
  globalName: 'DinaGeofenceBootstrap',
  outfile: bundlePath,
  write: false,
  minify: true
});
const jsOutput = bundle.outputFiles?.[0];
if (!jsOutput) throw new Error('Could not create the Dina geofence JavaScript bundle.');
await writeFile(bundlePath, jsOutput.contents);

// Copy the site's existing HTML pages without changing their source copies.
// The app-specific entry point is generated inside dist and does not touch root index.html.
for (const file of pageFiles) {
  let html = await readFile(path.join(root, file), 'utf8');
  if (['welcome.html', 'menu.html'].includes(file) && !html.includes('assets/dina-geofence.js')) {
    const include = '\n<script src="assets/dina-geofence.js" defer></script>\n';
    if (html.includes('</body>')) html = html.replace('</body>', `${include}</body>`);
    else html += include;
  }
  await writeFile(path.join(dist, file), html);
}

await writeFile(path.join(dist, 'index.html'), `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=welcome.html"><title>Dina's Corner</title></head><body><script>location.replace('welcome.html'+location.search+location.hash);</script><a href="welcome.html">فتح Dina's Corner</a></body></html>\n`);

console.log(`Native web bundle prepared in dist. Copied ${pageFiles.length} HTML pages.`);

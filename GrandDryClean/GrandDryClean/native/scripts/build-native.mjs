import { build } from 'esbuild';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const nativeRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteRoot = path.resolve(nativeRoot, '..');
const repoRoot = path.resolve(siteRoot, '..');
const webRoot = path.join(nativeRoot, 'www');

// Build a separate native web bundle. The live GrandDryClean website files are read-only here.
await rm(webRoot, { recursive: true, force: true });
await mkdir(webRoot, { recursive: true });

for (const entry of await readdir(siteRoot, { withFileTypes: true })) {
  if (entry.name === 'native') continue;
  await cp(path.join(siteRoot, entry.name), path.join(webRoot, entry.name), { recursive: true });
}

// The original website references this shared cleanup script one directory above GrandDryClean.
const sharedCleanup = path.join(repoRoot, 'assets', 'github-only-cleanup.js');
try {
  await mkdir(path.join(webRoot, 'assets'), { recursive: true });
  await cp(sharedCleanup, path.join(webRoot, 'assets', 'github-only-cleanup.js'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const bundlePath = path.join(webRoot, 'assets', 'gdc-geofence.js');
const bundle = await build({
  entryPoints: [path.join(nativeRoot, 'app-src', 'gdc-geofence.js')],
  bundle: true,
  platform: 'browser',
  target: ['es2020'],
  format: 'iife',
  globalName: 'GdcGeofenceBootstrap',
  outfile: bundlePath,
  write: false,
  minify: true
});
const jsOutput = bundle.outputFiles?.[0];
if (!jsOutput) throw new Error('Could not create the Grand Dry Clean geofence bundle.');
await writeFile(bundlePath, jsOutput.contents);

const customerPages = new Set([
  'index.html',
  'home-zahraa.html',
  'home-mokattam.html',
  'menu-zahraa.html',
  'menu-mokattam.html',
  'menu-tagamoa.html'
]);

for (const file of await readdir(webRoot, { withFileTypes: true })) {
  if (!file.isFile() || !file.name.toLowerCase().endsWith('.html')) continue;
  const fullPath = path.join(webRoot, file.name);
  let html = await readFile(fullPath, 'utf8');

  // Resolve the shared top-level script inside the isolated app bundle.
  html = html.replaceAll('../assets/github-only-cleanup.js', 'assets/github-only-cleanup.js');

  // Inject the native-only feature into customer pages, not management pages.
  if (customerPages.has(file.name) && !html.includes('assets/gdc-geofence.js')) {
    const include = '\n<script src="assets/gdc-geofence.js" defer></script>\n';
    if (html.includes('</body>')) html = html.replace('</body>', `${include}</body>`);
    else html += include;
  }

  await writeFile(fullPath, html);
}

console.log('Grand Dry Clean native web bundle prepared in native/www. Original website pages were not modified.');

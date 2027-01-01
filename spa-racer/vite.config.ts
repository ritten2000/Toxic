import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Moment of this build, for the game to notice a newer one. */
const BUILD = Date.now();

/** Files that only the kart uses. */
const KART = /^(kart\.html|assets\/(kart|lil-gui)[-.]|models\/(kid|miner|waffles|manneke|frietkot|havenpoort|havenkraan|havenboog|bruggepoort|bruggehuizen|bruggebelfort)\.glb|audio\/(kart|belfort)\.mp3|textures\/(kasseien|manneke))/;

/** Writes the finished file list into dist/sw.js, with a version that changes whenever any file does. */
function offlineCopy(): Plugin {
  let out = '';
  return {
    name: 'offline-copy',
    apply: 'build',
    configResolved(config) {
      out = join(config.root, config.build.outDir);
    },
    closeBundle() {
      writeFileSync(join(out, 'version.json'), JSON.stringify({ build: BUILD }));
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => relative(out, join(f.parentPath, f.name)).split(sep).join('/'))
        .sort();
      const hash = createHash('sha256');
      for (const file of files) hash.update(file).update(readFileSync(join(out, file)));
      const worker = readFileSync(join(out, 'sw.js'), 'utf8');
      writeFileSync(join(out, 'sw.js'), worker.replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12))).replace("['__FILES__']", JSON.stringify(files.filter((file) => !KART.test(file)))).replace("['__KART__']", JSON.stringify(files.filter((file) => KART.test(file)))));
    },
  };
}

export default defineConfig({
  // Relative URLs so the bundle also runs from capacitor:// and file-like origins.
  base: './',
  define: { 'import.meta.env.VITE_BUILD': String(BUILD) },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, rolldownOptions: { input: ['index.html', 'kart.html'] } },
  plugins: [offlineCopy()],
});

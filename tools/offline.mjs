// Lets a phone keep the whole model and open it with no connection: writes into a build's sw.js the list of the build's files, each with the start of its SHA-256.
//   node tools/offline.mjs <build folder>    again after anything in the folder has changed (tools/pages.sh changes index.html)
// vite.config.js calls list() at the end of every build. The test is in tools/offline_check.mjs.
import { createHash } from 'node:crypto'; import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs'; import { join, relative, sep, resolve } from 'node:path'; import { pathToFileURL } from 'node:url';

const sha = (b) => createHash('sha256').update(b).digest('hex').slice(0, 12), LINE = /^const BUILD = .*$/m;
export function list(dir) {
  const sw = join(dir, 'sw.js'); if (!existsSync(sw)) throw new Error('no sw.js in ' + dir);
  const files = [], walk = (d) => { for (const f of readdirSync(d).sort()) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p !== sw) files.push(p); } }; walk(dir);
  const rows = files.map((p) => [relative(dir, p).split(sep).join('/'), sha(readFileSync(p))]), src = readFileSync(sw, 'utf8'); if (!LINE.test(src)) throw new Error('sw.js has no BUILD line');
  const build = sha(JSON.stringify(rows) + src.replace(LINE, ''));   // a new name whenever a file or the worker itself changes
  writeFileSync(sw, src.replace(LINE, () => `const BUILD = '${build}', FILES = ${JSON.stringify(rows)};`));
  return { build, files: rows.length, bytes: files.reduce((s, p) => s + statSync(p).size, 0) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const a = process.argv[2]; if (!a) { console.log('usage: node tools/offline.mjs <build folder>'); process.exit(1); }
  const r = list(resolve(a)); console.log(`offline list: ${r.files} files, ${(r.bytes / 1e6).toFixed(1)} MB, build ${r.build}`);
}

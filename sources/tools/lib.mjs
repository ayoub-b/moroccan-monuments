// Shared by the browser scripts: where the repo is, where pictures go, and how to start a page.
// REPO = another checkout to look at (default: this one). WORK = where output goes (default: shots/, which git ignores).
import { createRequire } from 'module'; import { fileURLToPath, pathToFileURL } from 'url'; import { execSync } from 'child_process'; import { mkdirSync } from 'fs'; import path from 'path';
export const ROOT = path.resolve(process.env.REPO || fileURLToPath(new URL('../..', import.meta.url)));
export const WORK = path.resolve(process.env.WORK || path.join(ROOT, 'shots')); mkdirSync(WORK, { recursive: true });
export const src = (f) => import(pathToFileURL(path.join(ROOT, f)).href);   // load a module of the site
const need = createRequire(import.meta.url), at = createRequire(path.join(ROOT, 'package.json'));
const vite = await import(pathToFileURL(path.join(ROOT, 'node_modules/vite/dist/node/index.js')).href);
export const createServer = async (o) => { const here = process.cwd(); process.chdir(ROOT); try { return await vite.createServer({ root: ROOT, ...o }); } finally { process.chdir(here); } };   // vite.config.js reads public/data from the current folder
let pw; try { pw = at('playwright'); } catch { try { pw = need('playwright'); } catch { pw = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright'); } }   // local, or installed globally
export const { chromium, devices } = pw;
export const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];   // WebGL without a graphics card

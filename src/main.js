import { World } from './world.js'; import { UI } from './ui.js';
const q = new URLSearchParams(location.search); if (q.has('shot')) document.body.classList.add('shot', q.has('ui') ? 'ui' : 'bare');
const ui = q.has('shot') && !q.has('ui') ? null : new UI();   // first, so that it can say what went wrong
const bad = (e) => { window.__bad = String(e); console.error(e); ui?.fail(e.net ? 'net' : 'gpu'); };
try { const w = new World(document.getElementById('view'), q, ui); window.__world = w; w.start().catch(bad); } catch (e) { bad(e); }

import * as THREE from 'three';
import { World } from './world.js';
const q = new URLSearchParams(location.search); if (q.has('shot')) document.body.classList.add('shot', q.has('ui') ? 'ui' : 'bare'); const w = new World(document.getElementById('view'), q); window.__world = w; w.start();

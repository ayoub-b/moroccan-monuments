import * as THREE from 'three';
import { World } from './world.js';
const q = new URLSearchParams(location.search); const w = new World(document.getElementById('view'), q); window.__world = w; w.start();

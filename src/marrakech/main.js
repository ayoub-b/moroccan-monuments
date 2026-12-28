import { boot } from '../core/boot.js'; import { World } from './world.js'; import { PLACES, TEXT, ABOUT, INNER, CITY } from './places.js';
boot(World, { PLACES, TEXT, ABOUT, INNER, CITY, keep: 'marrakech.' });

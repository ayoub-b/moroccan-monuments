import './core/guard.js'; import { World } from './world.js'; import { boot } from './core/boot.js'; import { PLACES, TEXT, ABOUT } from './places.js'; import { pocket, PARTS } from './core/pocket.js';
if (!new URLSearchParams(location.search).has('shot')) pocket('hassan', { parts: PARTS('hassan') });   // as an app, without a network. First of all, so that a fault in the rest cannot keep a newer version away
const INNER = { kasbah: () => import('./site/kasbah_spots.js'), chellah: () => import('./site/chellah_spots.js'), rouah: () => import('./site/rouah_spots.js') };
boot(World, { PLACES, TEXT, ABOUT, INNER, CITY: { en: 'Rabat', fr: 'Rabat', ar: 'الرباط' } });

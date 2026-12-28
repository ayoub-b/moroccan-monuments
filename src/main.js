import { World } from './world.js'; import { boot } from './core/boot.js'; import { PLACES, TEXT, ABOUT } from './places.js';
const INNER = { kasbah: () => import('./site/kasbah_spots.js'), chellah: () => import('./site/chellah_spots.js'), rouah: () => import('./site/rouah_spots.js') };
boot(World, { PLACES, TEXT, ABOUT, INNER, CITY: { en: 'Rabat', fr: 'Rabat', ar: 'الرباط' } });

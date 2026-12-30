import '../core/guard.js'; import { boot } from '../core/boot.js'; import { World } from './world.js'; import { PLACES, TEXT, ABOUT, INNER, CITY } from './places.js'; import { pocket, PARTS } from '../core/pocket.js';
if (!new URLSearchParams(location.search).has('shot')) pocket('bahia', { parts: PARTS('bahia') });
boot(World, { PLACES, TEXT, ABOUT, INNER, CITY, keep: 'bahia.' });

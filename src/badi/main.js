import '../core/guard.js'; import { boot } from '../core/boot.js'; import { World } from './world.js'; import { PLACES, TEXT, ABOUT, INNER, CITY } from './places.js'; import { pocket, PARTS } from '../core/pocket.js';
if (!new URLSearchParams(location.search).has('shot')) pocket('badi', { parts: PARTS('badi') });
boot(World, { PLACES, TEXT, ABOUT, INNER, CITY, keep: 'badi.' });

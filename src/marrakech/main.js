import '../core/guard.js'; import { boot } from '../core/boot.js'; import { World } from './world.js'; import { PLACES, TEXT, ABOUT, INNER, CITY } from './places.js'; import { pocket, PARTS } from '../core/pocket.js';
if (!new URLSearchParams(location.search).has('shot')) pocket('koutoubia', { parts: PARTS('koutoubia') });   // on the home screen of a phone, without a network. First of all, so that a fault in the rest cannot keep a newer version away
boot(World, { PLACES, TEXT, ABOUT, INNER, CITY, keep: 'marrakech.' });

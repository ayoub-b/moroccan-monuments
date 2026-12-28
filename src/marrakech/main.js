import { boot } from '../core/boot.js'; import { World } from './world.js'; import { PLACES, TEXT, ABOUT, INNER, CITY } from './places.js'; import { pocket } from '../core/pocket.js';
boot(World, { PLACES, TEXT, ABOUT, INNER, CITY, keep: 'marrakech.' });
if (!new URLSearchParams(location.search).has('shot')) pocket('koutoubia');   // on the home screen of a phone, without a network

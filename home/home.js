// The front page: one landscape made of two photographs of the models, at the hour it is in Morocco. The cat looks at the city that is pointed at.
const $ = (s) => document.querySelector(s), B = document.body, H = document.documentElement, q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const TEXT = {
  en: { title: 'Moroccan monuments', line: 'Eight places in two cities, to explore in 3D as a stork or as a cat.', L: ['Rabat', 'By the river and the ocean', 'Enter Rabat'], R: ['Marrakech', 'Below the High Atlas', 'Enter Marrakech'], ask: 'Where would you like to start?', both: 'Both cities', other: { L: 'Go to Marrakech', R: 'Go to Rabat' }, now: (t) => `${t} in Morocco`, light: 'Time of day', tongue: 'Language', close: 'Close', times: ['Dawn', 'Morning', 'Midday', 'Golden hour', 'Dusk', 'Night'] },
  fr: { title: 'Monuments du Maroc', line: 'Huit lieux dans deux villes, à explorer en 3D, en cigogne ou en chat.', L: ['Rabat', 'Entre fleuve et océan', 'Entrer à Rabat'], R: ['Marrakech', 'Au pied du Haut Atlas', 'Entrer à Marrakech'], ask: 'Par où voulez-vous commencer ?', both: 'Les deux villes', other: { L: 'Aller à Marrakech', R: 'Aller à Rabat' }, now: (t) => `${t} au Maroc`, light: 'Heure du jour', tongue: 'Langue', close: 'Fermer', times: ['Aube', 'Matin', 'Midi', 'Heure dorée', 'Crépuscule', 'Nuit'] },
  ar: { title: 'معالم المغرب', line: 'ثمانية أماكن في مدينتين، تُستكشف بالأبعاد الثلاثة بعين لقلق أو قطة.', L: ['الرباط', 'بين النهر والمحيط', 'ادخل الرباط'], R: ['مراكش', 'عند سفح الأطلس الكبير', 'ادخل مراكش'], ask: 'من أين تريد أن تبدأ؟', both: 'المدينتان', other: { L: 'إلى مراكش', R: 'إلى الرباط' }, now: (t) => `${t} في المغرب`, light: 'وقت اليوم', tongue: 'اللغة', close: 'إغلاق', times: ['الفجر', 'الصباح', 'الظهر', 'الساعة الذهبية', 'الغسق', 'الليل'] } };
// where one can start: name of the photograph, address (its folder is a part of the app), name and what is there. ?start= is read by src/ui.js
const DOORS = {
  L: [['hassan', 'hassan/', { en: ['Hassan Tower', 'The tower and its pillars'], fr: ['Tour Hassan', 'La tour et ses colonnes'], ar: ['صومعة حسان', 'الصومعة وأعمدتها'] }],
    ['chellah', 'hassan/?start=chellah', { en: ['Chellah', 'Ruins, gardens and storks'], fr: ['Chellah', 'Ruines, jardins et cigognes'], ar: ['شالة', 'أطلال وحدائق ولقالق'] }],
    ['kasbah', 'hassan/?start=kasbah', { en: ['Kasbah of the Udayas', 'Blue lanes above the sea'], fr: ['Kasbah des Oudayas', 'Ruelles bleues sur la mer'], ar: ['قصبة الأوداية', 'أزقة زرقاء فوق البحر'] }],
    ['rouah', 'hassan/?start=rouah', { en: ['Bab Rouah', 'The great carved gate'], fr: ['Bab Rouah', 'La grande porte sculptée'], ar: ['باب الرواح', 'الباب الكبير المنقوش'] }]],
  R: [['koutoubia', 'koutoubia/', { en: ['The Koutoubia', 'The minaret and its gardens'], fr: ['La Koutoubia', 'Le minaret et ses jardins'], ar: ['الكتبية', 'الصومعة وحدائقها'] }],
    ['jemaa', 'koutoubia/?start=jemaa', { en: ['Jemaa el-Fna', 'The great square'], fr: ['Jemaa el-Fna', 'La grande place'], ar: ['جامع الفنا', 'الساحة الكبرى'] }],
    ['bahia', 'bahia/', { en: ['Bahia Palace', 'Painted rooms and courts'], fr: ['La Bahia', 'Salles peintes et cours'], ar: ['قصر الباهية', 'قاعات مزخرفة وصحون'] }],
    ['badi', 'badi/', { en: ['El Badi', 'Ruins, and vaults below'], fr: ['El Badi', 'Des ruines et des voûtes'], ar: ['قصر البديع', 'أطلال وأقبية تحتها'] }]] };
const LANGS = { en: ['EN', 'English'], fr: ['FR', 'Français'], ar: ['ع', 'العربية'] };
// name of the photographs, colour of the button, light on the cat, how much the top of the sky is darkened behind the names
const HOURS = [['dawn', '#8f7fc4', '#8c7f9d', .25], ['morning', '#f3d9a0', '#f6ead6', .95], ['noon', '#fff6dc', '#fffaf0', .75], ['golden', '#f0a04b', '#ffe3bd', .55], ['dusk', '#b0688f', '#96809f', .25], ['night', '#1d2f6b', '#4b4a70', .1]];

// ---- the light: the height of the sun between Rabat and Marrakech
const sun = (d) => { const R = Math.PI / 180, day = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, dec = -23.44 * Math.cos((day + 10) * 2 * Math.PI / 365.25) * R, b = (day - 81) * 2 * Math.PI / 364, eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), ha = ((d.getUTCHours() + d.getUTCMinutes() / 60 + eq / 60 - 7.4 / 15) * 15 - 180), w = ((ha + 540) % 360) - 180, la = 32.8 * R; return [Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(w * R)) / R, w < 0]; };
export const light = (d) => { const [h, up] = sun(d); return h < -9 ? 5 : h < 3 ? (up ? 0 : 4) : up ? (h < 28 ? 1 : 2) : h < 18 ? 3 : 2; };
let hour = -1, own = false; const small = Math.max(innerHeight, innerWidth * .56) * devicePixelRatio < 800;
const show = (i) => {
  if (i === hour) return; hour = i; const [n, , tint, shade] = HOURS[i]; const imgs = [];
  for (const [c, a, b] of [['hassan', '#landL', '#cutL'], ['koutoubia', '#landR', '#cutR']]) for (const s of [a, b]) { const o = new Image(); o.alt = ''; o.decoding = 'async'; o.src = `pictures/${c}-${n}${small ? '-s' : ''}.webp`; o.dataset.i = i; imgs.push([$(s), o]); }
  Promise.all(imgs.map(([, o]) => o.decode().catch(() => 0))).then(() => { if (hour !== i) return; for (const [box, o] of imgs) { box.append(o); setTimeout(() => { while (box.firstChild && box.firstChild !== o && box.contains(o)) box.firstChild.remove(); }, 1500); } B.classList.add('lit'); H.style.setProperty('--shade', shade); { const [r, g, b] = [1, 3, 5].map((k) => (parseInt(tint.slice(k, k + 2), 16) / 255).toFixed(3)); $('#tint feColorMatrix').setAttribute('values', `${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0`); } });
  $('#hours').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); if (town) doors();
};

// ---- words
let lang = (q.get('lang') || keep('lang') || navigator.language || 'en').slice(0, 2); if (!TEXT[lang]) lang = 'en';
const clock = () => { const d = new Date(), t = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA' : lang === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Casablanca' }).format(d); $('#hours span').textContent = TEXT[lang].now(t); if (!own) show(light(d)); };
let town = '', online = null; const open_ = (k) => DOORS[k].filter((d) => !online || online.includes(d[1].split('/')[0]));   // only places that are online
const words = () => {
  const T = TEXT[lang]; H.lang = lang; $('h1').textContent = T.title; $('#line').textContent = T.line; $('#shut').textContent = T.close;
  for (const k of ['L', 'R']) { const [city, sub, go] = T[k]; $(`#name${k} span`).textContent = city; $(`#${k} .vh`).textContent = city + ': '; $(`#${k} b`).textContent = sub; $(`#${k} p`).innerHTML = open_(k).map((d) => `<span>${d[2][lang][0]}</span>`).join(lang === 'ar' ? '، ' : ', '); $(`#${k} i`).textContent = go; }
  if (town) doors();
  $('#lang').setAttribute('aria-label', T.tongue); $('#lang').innerHTML = Object.entries(LANGS).map(([k, [s, n]]) => `<button type="button" lang="${k}" aria-label="${n}" aria-pressed="${k === lang}">${s}</button>`).join('');
  $('#hours').setAttribute('aria-label', T.light); $('#hours').innerHTML = '<span></span>' + T.times.map((n, i) => `<button type="button" title="${n}" aria-label="${n}" aria-pressed="${i === hour}" style="--c:${HOURS[i][1]}"></button>`).join(''); document.title = town ? `${T[town][0]}, ${T.title}` : T.title; clock();
};
$('#lang').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; lang = b.lang; keep('lang', lang); words(); $(`#lang [lang=${lang}]`).focus(); };
$('#hours').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; own = true; show([...b.parentElement.querySelectorAll('button')].indexOf(b)); };
if (q.has('hour')) { own = true; show(Math.max(0, HOURS.findIndex((h) => h[0] === q.get('hour')))); } words(); setInterval(clock, 20000);

// ---- the cat: 15 drawings from left to right; the head follows the pointer with a little delay
let want = 7, at = 7, run = 0; const cat = $('#cat'), turn = () => { run = 0; const d = want - at; if (Math.abs(d) < .06) at = want; else { at += Math.sign(d) * Math.min(Math.abs(d), Math.max(.12, Math.abs(d) * .16)); run = requestAnimationFrame(turn); } cat.style.setProperty('--f', Math.round(at)); };
const look = (k) => { want = Math.max(0, Math.min(14, 7 + k * 7)); if (calm) { at = want; } if (!run) run = requestAnimationFrame(turn); };
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const r = cat.getBoundingClientRect(); look((e.clientX - r.x - r.width / 2) / innerWidth * 2.6); } });
const side = (k) => { B.classList.toggle('l', k === 'L'); B.classList.toggle('r', k === 'R'); if (k) look(k === 'L' ? -1 : 1); };
for (const k of ['L', 'R']) { const a = $('#' + k); a.addEventListener('pointerenter', () => side(k)); a.addEventListener('focus', () => side(k)); a.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !town) side(); }); }

// ---- a city chosen: its picture fills the page and its places stand in a row, each behind its own door. The address says which (#rabat, #marrakech), so that the way back is the browser's own
const HASH = { '#rabat': 'L', '#marrakech': 'R' }, LIGHT = ['golden', 'day', 'day', 'golden', 'golden', 'night'], ARCH = 'M36 300V134C10 106 14 66 50 40C72 25 90 16 100 4C110 16 128 25 150 40C186 66 190 106 164 134V300Z';
const doors = () => {
  const T = TEXT[lang], L = open_(town), pic = (n) => `pictures/door-${n}-${LIGHT[Math.max(0, hour)]}.webp`; $('#doors h2').textContent = T.ask; $('#both').textContent = T.both; const o = $('#other'); o.textContent = T.other[town]; o.href = town === 'L' ? '#marrakech' : '#rabat';
  const had = [...document.querySelectorAll('#doors li a')]; if (had.length !== L.length || had.some((a, i) => a.dataset.n !== L[i][0])) $('#doors ul').innerHTML = L.map(([n, to]) => `<li><a data-n="${n}" href="${to}"><svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><clipPath id="c-${n}"><path d="${ARCH}"/></clipPath><g clip-path="url(#c-${n})"><rect width="200" height="300"/><image width="200" height="300" preserveAspectRatio="xMidYMid slice"/></g><path class="rim" d="${ARCH}"/></svg><b></b><span></span></a></li>`).join('');
  L.forEach(([n, , W], i) => { const a = document.querySelectorAll('#doors li a')[i], g = a.querySelector('image'); if (g.getAttribute('href') !== pic(n)) g.setAttribute('href', pic(n)); a.querySelector('b').textContent = W[lang][0]; a.querySelector('span').textContent = W[lang][1]; });
};
const warm = new Set(), near = async (a) => { const r = a.getBoundingClientRect(); look((r.x + r.width / 2 - cat.getBoundingClientRect().x - cat.offsetWidth / 2) / innerWidth * 2.6); if (warm.has(a.href) || navigator.connection?.saveData) return; warm.add(a.href); if (await window.caches?.has(a.getAttribute('href').split('/')[0]).catch(() => false)) return; /* kept by the app: nothing to fetch ahead */ const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.append(l); };
for (const e of ['pointerover', 'focusin']) $('#doors ul').addEventListener(e, (v) => { const a = v.target.closest('a'); if (a) near(a); });
$('#doors ul').addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || calm) return; e.preventDefault(); a.classList.add('in'); B.classList.add('go'); setTimeout(() => { location.href = a.href; }, 620); });
const enter = (first) => { const k = HASH[location.hash] || '', was = town; if (k === was) return; const set = () => { town = k; B.classList.toggle('town', !!k); side(k); $('#doors').hidden = !k; $('main').inert = !!k; words(); if (k) look(0); };
  const then = () => { if (first) return; (k ? $('#doors h2') : $(was === 'L' ? '#L' : '#R')).focus({ preventScroll: true }); if (!k) side(); }; if (first || calm || !document.startViewTransition) { set(); then(); } else document.startViewTransition(set).ready.catch(() => {}).finally(then); };
addEventListener('hashchange', () => enter()); enter(true);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && town && !box.open) location.hash = ''; });
addEventListener('pageshow', (e) => { if (e.persisted) { B.classList.remove('go'); document.querySelector('.in')?.classList.remove('in'); if (!town) side(); clock(); } });
if (!calm && !q.has('still') && !town) { setTimeout(() => want === 7 && look(-1), 1500); setTimeout(() => want === 0 && look(1), 3200); setTimeout(() => want === 14 && !B.matches('.r') && look(0), 5000); }   // once: it looks at one, then at the other

// ---- as an app, without a network: this page and both cities. pocket.js is src/core/pocket.js, put here by tools/front.sh
const box = $('#dlg'); $('#shut').onclick = () => box.close(); box.onclick = (e) => { if (e.target === box) box.close(); };
import('./pocket.js').then(({ pocket, PARTS }) => { const parts = PARTS('home').map((p) => p[0]), doorsOpen = async () => { let L = parts; if (navigator.onLine === false) { const K = []; for (const n of parts) if (await window.caches?.has(n).catch(() => false)) K.push(n); if (K.length > 1) L = K; } online = L.length > 1 ? L : null; words(); }; doorsOpen(); addEventListener('online', doorsOpen); addEventListener('offline', doorsOpen); /* a place that is not online has no door, nor has one that is not kept when there is no network */ pocket('home', { parts: PARTS('home'), up: () => B.classList.contains('lit'), help: () => box.showModal(), small: { en: { put: 'Install', stop: 'Go on', fresh: 'Update' }, fr: { put: 'Installer', stop: 'Reprendre', fresh: 'Mettre à jour' }, ar: { put: 'ثبّت', stop: 'تابع', fresh: 'حدّث' } } }); }).catch(() => {});

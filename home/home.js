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
  $('#hours').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
};

// ---- words
let lang = (q.get('lang') || keep('lang') || navigator.language || 'en').slice(0, 2); if (!TEXT[lang]) lang = 'en';
const clock = () => { const d = new Date(), t = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-MA' : lang === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Casablanca' }).format(d); $('#hours span').textContent = TEXT[lang].now(t); if (!own) show(light(d)); };
let town = '', online = null; const open_ = (k) => DOORS[k].filter((d) => !online || online.includes(d[1].split('/')[0]));   // only places that are online
const words = (from) => {
  const T = TEXT[lang]; H.lang = lang; $('h1').textContent = T.title; $('#line').textContent = T.line; $('#shut').textContent = T.close;
  for (const k of ['L', 'R']) { const [city, sub, go] = T[k]; $(`#name${k} span`).textContent = city; $(`#${k} .vh`).textContent = city + ': '; $(`#${k} b`).textContent = sub; $(`#${k} p`).innerHTML = open_(k).map((d) => `<span>${d[2][lang][0]}</span>`).join(lang === 'ar' ? '، ' : ', '); $(`#${k} i`).textContent = go; }
  if (town) doors(from);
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
for (const k of ['L', 'R']) { const a = $('#' + k); a.addEventListener('pointerenter', () => { side(k); ahead(k); }); a.addEventListener('focus', () => side(k)); a.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !town) side(); }); }

// ---- a city chosen: the page goes dark and its places stand in a row, each a photograph in a red frame. The address says which (#rabat, #marrakech), so that the way back is the browser's own
// Movement: the dark and the title come together, the pictures follow as one wave; from one city to the other the frames stay and only what is in them changes; leaving is one short fade.
const HASH = { '#rabat': 'L', '#marrakech': 'R' }, D = $('#doors'), OUT = 'cubic-bezier(.23, 1, .32, 1)', SHEET = 'cubic-bezier(.32, .72, 0, 1)', WAVE = [0, 65, 115, 150], pic = (n, k = '') => `pictures/poster-${n}${k}.webp`, flat = ['bahia'];   // flat: no sky in the picture, so nothing stands in front of it
const move = (o, from, to, duration, easing, delay = 0) => { for (const a of o.getAnimations()) a.cancel(); return o.animate([from, to], { duration, easing, delay, fill: 'backwards' }); };
const layer = (n) => { const o = document.createElement('span'); o.className = 'shot'; o.innerHTML = `<img alt="" src="${pic(n)}">${flat.includes(n) ? '' : `<img alt="" class="front" src="${pic(n)}" style="--m:url(${pic(n, '-cut')})">`}`; return o; };
const cards = () => [...document.querySelectorAll('#doors li a')];
const doors = (from = 0) => {
  const T = TEXT[lang], L = open_(town), there = town === 'L' ? 'R' : 'L', o = $('#other'); $('#doors h2').innerHTML = `${T[town][0]}<span class="vh">. ${T.ask}</span>`; $('#both span').textContent = T.both; o.firstChild.textContent = T.other[town]; o.lastChild.textContent = T[there][0]; o.href = town === 'L' ? '#marrakech' : '#rabat';
  const ul = $('#doors ul'); while (ul.children.length > L.length) ul.lastChild.remove(); while (ul.children.length < L.length) ul.insertAdjacentHTML('beforeend', '<li><a><span class="pic"><i></i></span><b></b><span class="sub"></span></a></li>');
  cards().forEach((a, i) => { const [n, to, W] = L[i], P = a.firstChild, was = a.dataset.n; a.children[1].textContent = W[lang][0]; a.children[2].textContent = W[lang][1]; if (was === n) return; a.dataset.n = n; a.setAttribute('href', to); const old = [...P.querySelectorAll('.shot')], o = layer(n); P.insertBefore(o, P.lastChild);
    if (!was || !from || calm) { for (const x of old) x.remove(); return; }
    const t = WAVE[from > 0 ? L.length - 1 - i : i] ?? 150, e = { duration: 620, easing: SHEET, delay: t, fill: 'backwards' }, side = from > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';   // the new city comes from where it lies: Marrakech from the right, Rabat from the left
    Promise.allSettled([...o.querySelectorAll('img')].map((m) => m.decode())).then(() => { o.animate([{ clipPath: side }, { clipPath: 'inset(0)' }], e).finished.then(() => { for (const x of old) x.remove(); }, () => {}); o.animate([{ translate: `${from * 14}% 0` }, { translate: '0 0' }], e); for (const x of old) x.animate([{ translate: '0 0' }, { translate: `${from * -9}% 0` }], e); for (const x of [a.children[1], a.children[2]]) move(x, { opacity: 0 }, { opacity: 1 }, 320, OUT, t + 120); }); });
};
const ahead = (k) => { if (!navigator.connection?.saveData) for (const d of open_(k)) for (const u of [pic(d[0]), flat.includes(d[0]) ? '' : pic(d[0], '-cut')]) if (u) new Image().src = u; };   // the pictures, before they are asked for
const warm = new Set(), near = async (a) => { if (warm.has(a.href) || navigator.connection?.saveData) return; warm.add(a.href); if (await window.caches?.has(a.getAttribute('href').split('/')[0]).catch(() => false)) return; /* kept by the app: nothing to fetch ahead */ const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.append(l); };
for (const e of ['pointerover', 'focusin']) $('#doors ul').addEventListener(e, (v) => { const a = v.target.closest('a'); if (a) near(a); });

// under a mouse a card leans towards it: the monument and the sky move apart, and a light runs over the picture. One spring without a bounce for each value, so that it can change its mind at any time
const LEAN = new WeakMap(); let busy = 0, last_ = 0; const live = new Set();
const step = (now) => { const dt = Math.min(.032, (now - last_) / 1000 || .016); last_ = now; for (const [a, s] of live) { let calmed = true; for (let i = 0; i < 3; i++) { s.v[i] += ((s.to[i] - s.x[i]) * 190 - s.v[i] * 27.6) * dt; s.x[i] += s.v[i] * dt; if (Math.abs(s.to[i] - s.x[i]) > .002 || Math.abs(s.v[i]) > .01) calmed = false; }
    const [x, y, z] = s.x, P = a.firstChild, o = P.lastElementChild.previousElementSibling; P.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) scale(${(1 + z * .035).toFixed(4)})`; const [B, F] = o.children; B.style.transform = `translate(${(-x * 7).toFixed(1)}px, ${(-y * 5).toFixed(1)}px) scale(${(1 + z * .05).toFixed(4)})`; if (F) F.style.transform = `translate(${(x * 3).toFixed(1)}px, ${(y * 2).toFixed(1)}px) scale(${(1 + z * .1).toFixed(4)})`; P.lastElementChild.style.transform = `translate(${(x * 40).toFixed(1)}%, ${(y * 40).toFixed(1)}%)`; P.lastElementChild.style.opacity = z.toFixed(3);
    if (calmed && !s.to[2]) { for (const e of [P, B, F]) if (e) e.style.transform = ''; live.delete(s.pair); } } busy = live.size ? requestAnimationFrame(step) : 0; };
const lean = (a, x, y, z) => { let s = LEAN.get(a); if (!s) { s = { x: [0, 0, 0], v: [0, 0, 0], to: [0, 0, 0] }; s.pair = [a, s]; LEAN.set(a, s); } s.to = [x, y, z]; live.add(s.pair); if (!busy) { last_ = performance.now(); busy = requestAnimationFrame(step); } };
if (!calm) { $('#doors ul').addEventListener('pointermove', (e) => { const a = e.target.closest('a'); if (!a || e.pointerType !== 'mouse' || B.matches('.go')) return; const r = a.firstChild.parentElement.getBoundingClientRect(), h = a.firstChild.offsetHeight, k = (v) => Math.max(-1, Math.min(1, v)); lean(a, k((e.clientX - r.x) / r.width * 2 - 1), k((e.clientY - r.y) / h * 2 - 1), 1); });
  $('#doors ul').addEventListener('pointerout', (e) => { const a = e.target.closest('a'); if (a && !a.contains(e.relatedTarget)) lean(a, 0, 0, 0); }); $('#doors ul').addEventListener('focusin', (e) => { const a = e.target.closest('a'); if (a?.matches(':focus-visible')) lean(a, 0, 0, 1); }); $('#doors ul').addEventListener('focusout', (e) => { const a = e.target.closest('a'); if (a) lean(a, 0, 0, 0); }); }

// into a place: its picture opens until it fills the page
$('#doors ul').addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || calm) return; e.preventDefault(); if (B.matches('.go')) return; near(a); const P = a.firstChild, r = a.getBoundingClientRect(), h = P.offsetHeight, w = P.offsetWidth, k = Math.max(innerWidth / w, innerHeight / h) * 1.04; a.classList.add('in'); B.classList.add('go');
  P.animate([{}, { transform: `translate(${innerWidth / 2 - r.x - w / 2}px, ${innerHeight / 2 - r.y - h / 2}px) scale(${k})` }], { duration: 620, easing: 'cubic-bezier(.77, 0, .175, 1)', fill: 'forwards' }); setTimeout(() => { location.href = a.href; }, 560); });

let bye = null;
const enter = (first) => { const k = HASH[location.hash] || '', was = town; if (k === was) return; town = k; if (bye) { bye.cancel(); bye = null; } B.classList.toggle('town', !!k); $('main').inert = !!k; D.inert = !k; side(k);
  if (!k) { const shut = () => { bye = null; D.hidden = true; $('#doors ul').textContent = ''; }; words(); side(); if (first || calm) shut(); else { bye = D.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease', fill: 'forwards' }); const b = bye; b.onfinish = () => { shut(); b.cancel(); }; } if (!first) $(was === 'L' ? '#L' : '#R').focus({ preventScroll: true }); return; }
  D.hidden = false; words(was ? (k === 'R' ? 1 : -1) : 0); if (!first) $('#doors h2').focus({ preventScroll: true }); if (calm) return; const t = $('#towns');
  if (was) { move(t, { opacity: 0 }, { opacity: 1 }, 320, OUT); return; }
  move($('#both'), { opacity: 0 }, { opacity: 1 }, 400, OUT); move(t, { opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }, 600, OUT);
  cards().forEach((a, i) => { const d = 40 + WAVE[i], f = a.querySelector('.front'); move(a, { opacity: 0, transform: 'translateY(64px) scale(.95)' }, { opacity: 1, transform: 'none' }, 760, SHEET, d); if (f) move(f, { transform: 'translateY(9%) scale(1.02)' }, { transform: 'none' }, 1050, OUT, d); }); };
addEventListener('hashchange', () => enter()); enter(true);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && town && !box.open) location.hash = ''; });
addEventListener('pageshow', (e) => { if (e.persisted) { B.classList.remove('go'); for (const a of document.querySelectorAll('.in')) { a.classList.remove('in'); for (const m of a.firstChild.getAnimations()) m.cancel(); lean(a, 0, 0, 0); } if (!town) side(); clock(); } });
if (!calm && !q.has('still') && !town) { setTimeout(() => want === 7 && look(-1), 1500); setTimeout(() => want === 0 && look(1), 3200); setTimeout(() => want === 14 && !B.matches('.r') && look(0), 5000); }   // once: it looks at one, then at the other

// ---- as an app, without a network: this page and both cities. pocket.js is src/core/pocket.js, put here by tools/front.sh
const box = $('#dlg'); $('#shut').onclick = () => box.close(); box.onclick = (e) => { if (e.target === box) box.close(); };
import('./pocket.js').then(({ pocket, PARTS }) => { const parts = PARTS('home').map((p) => p[0]), doorsOpen = async () => { let L = parts; if (navigator.onLine === false) { const K = []; for (const n of parts) if (await window.caches?.has(n).catch(() => false)) K.push(n); if (K.length > 1) L = K; } online = L.length > 1 ? L : null; words(); }; doorsOpen(); addEventListener('online', doorsOpen); addEventListener('offline', doorsOpen); /* a place that is not online has no door, nor has one that is not kept when there is no network */ pocket('home', { parts: PARTS('home'), up: () => B.classList.contains('lit'), help: () => box.showModal(), small: { en: { put: 'Install', stop: 'Go on', fresh: 'Update' }, fr: { put: 'Installer', stop: 'Reprendre', fresh: 'Mettre à jour' }, ar: { put: 'ثبّت', stop: 'تابع', fresh: 'حدّث' } } }); }).catch(() => {});

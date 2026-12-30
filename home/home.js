// The front page: one landscape made of two photographs of the models, at the hour it is in Morocco. The cat looks at the city that is pointed at.
const $ = (s) => document.querySelector(s), B = document.body, H = document.documentElement, q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const TEXT = {
  en: { B: ['Bahia Palace', 'Bahia Palace, room by room'], D: ['El Badi', 'El Badi, above and below the ground'], title: 'Moroccan monuments', line: 'Two sister towers of the 12th century, to explore in 3D as a stork or as a cat.', L: ['Rabat', 'Hassan Tower', 'Then Chellah, the Kasbah of the Udayas and Bab Rouah.', 'Enter Rabat'], R: ['Marrakech', 'The Koutoubia', 'Then the gardens, the souks and the great square.', 'Enter Marrakech'], now: (t) => `${t} in Morocco`, light: 'Time of day', tongue: 'Language', close: 'Close', times: ['Dawn', 'Morning', 'Midday', 'Golden hour', 'Dusk', 'Night'] },
  fr: { B: ['La Bahia', 'Le palais de la Bahia, salle par salle'], D: ['El Badi', 'El Badi, sur terre et dessous'], title: 'Monuments du Maroc', line: 'Deux tours sœurs du XIIe siècle, à explorer en 3D, en cigogne ou en chat.', L: ['Rabat', 'La tour Hassan', 'Puis Chellah, la kasbah des Oudayas et Bab Rouah.', 'Entrer à Rabat'], R: ['Marrakech', 'La Koutoubia', 'Puis les jardins, les souks et la grande place.', 'Entrer à Marrakech'], now: (t) => `${t} au Maroc`, light: 'Heure du jour', tongue: 'Langue', close: 'Fermer', times: ['Aube', 'Matin', 'Midi', 'Heure dorée', 'Crépuscule', 'Nuit'] },
  ar: { B: ['الباهية', 'قصر الباهية، غرفة غرفة'], D: ['البديع', 'قصر البديع، فوق الأرض وتحتها'], title: 'معالم المغرب', line: 'صومعتان شقيقتان من القرن الثاني عشر، تُستكشفان بالأبعاد الثلاثة بعين لقلق أو قطة.', L: ['الرباط', 'صومعة حسان', 'ثم شالة وقصبة الأوداية وباب الرواح.', 'ادخل الرباط'], R: ['مراكش', 'جامع الكتبية', 'ثم الحدائق والأسواق والساحة الكبرى.', 'ادخل مراكش'], now: (t) => `${t} في المغرب`, light: 'وقت اليوم', tongue: 'اللغة', close: 'إغلاق', times: ['الفجر', 'الصباح', 'الظهر', 'الساعة الذهبية', 'الغسق', 'الليل'] } };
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
const words = () => {
  const T = TEXT[lang]; H.lang = lang; document.title = T.title; $('h1').textContent = T.title; $('#line').textContent = T.line; $('#shut').textContent = T.close; for (const k of ['B', 'D']) $('#' + k).innerHTML = `<span class="brief">${T[k][0]}</span><span class="whole">${T[k][1]}</span>`;   // only the name on a phone held upright
  for (const k of ['L', 'R']) { const [city, tower, then, go] = T[k]; $(`#name${k} span`).textContent = city; $(`#${k} .vh`).textContent = city + ': '; $(`#${k} b`).textContent = tower; $(`#${k} p`).textContent = then; $(`#${k} i`).textContent = go; }
  $('#lang').setAttribute('aria-label', T.tongue); $('#lang').innerHTML = Object.entries(LANGS).map(([k, [s, n]]) => `<button type="button" lang="${k}" aria-label="${n}" aria-pressed="${k === lang}">${s}</button>`).join('');
  $('#hours').setAttribute('aria-label', T.light); $('#hours').innerHTML = '<span></span>' + T.times.map((n, i) => `<button type="button" title="${n}" aria-label="${n}" aria-pressed="${i === hour}" style="--c:${HOURS[i][1]}"></button>`).join(''); clock();
};
$('#lang').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; lang = b.lang; keep('lang', lang); words(); $(`#lang [lang=${lang}]`).focus(); };
$('#hours').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; own = true; show([...b.parentElement.querySelectorAll('button')].indexOf(b)); };
if (q.has('hour')) { own = true; show(Math.max(0, HOURS.findIndex((h) => h[0] === q.get('hour')))); } words(); setInterval(clock, 20000);

// ---- the cat: 15 drawings from left to right; the head follows the pointer with a little delay
let want = 7, at = 7, run = 0; const cat = $('#cat'), turn = () => { run = 0; const d = want - at; if (Math.abs(d) < .06) at = want; else { at += Math.sign(d) * Math.min(Math.abs(d), Math.max(.12, Math.abs(d) * .16)); run = requestAnimationFrame(turn); } cat.style.setProperty('--f', Math.round(at)); };
const look = (k) => { want = Math.max(0, Math.min(14, 7 + k * 7)); if (calm) { at = want; } if (!run) run = requestAnimationFrame(turn); };
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const r = cat.getBoundingClientRect(); look((e.clientX - r.x - r.width / 2) / innerWidth * 2.6); } });
const side = (k) => { B.classList.toggle('l', k === 'L'); B.classList.toggle('r', k === 'R'); if (k) look(k === 'L' ? -1 : 1); };
for (const k of ['L', 'R']) {
  const a = $('#' + k); let warm = false; const near = async () => { side(k); if (!warm && !navigator.connection?.saveData) { warm = true; if (await window.caches?.has(a.getAttribute('href').replace('/', '')).catch(() => false)) return; /* kept by the app: nothing to fetch ahead */ const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.append(l); } };
  a.addEventListener('pointerenter', near); a.addEventListener('focus', near); a.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !B.classList.contains('go')) side(); });
  a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || calm) return; e.preventDefault(); side(k); B.classList.add('go'); setTimeout(() => { location.href = a.href; }, 1050); });
}
addEventListener('pageshow', (e) => { if (e.persisted) { B.classList.remove('go'); side(); clock(); } });
if (!calm && !q.has('still')) { setTimeout(() => want === 7 && look(-1), 1500); setTimeout(() => want === 0 && look(1), 3200); setTimeout(() => want === 14 && !B.matches('.r') && look(0), 5000); }   // once: it looks at one, then at the other

// ---- as an app, without a network: this page and both cities. pocket.js is src/core/pocket.js, put here by tools/front.sh
const box = $('#dlg'); $('#shut').onclick = () => box.close(); box.onclick = (e) => { if (e.target === box) box.close(); };
import('./pocket.js').then(({ pocket, PARTS }) => { for (const [k, n] of [['#B', 'bahia'], ['#D', 'badi']]) $(k).hidden = !PARTS('home').some((p) => p[0] === n); /* shown once it is online */ pocket('home', { parts: PARTS('home'), up: () => B.classList.contains('lit'), help: () => box.showModal(), small: { en: { put: 'Install', stop: 'Go on', fresh: 'Update' }, fr: { put: 'Installer', stop: 'Reprendre', fresh: 'Mettre à jour' }, ar: { put: 'ثبّت', stop: 'تابع', fresh: 'حدّث' } } }); }).catch(() => {});

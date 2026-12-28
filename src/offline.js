// A published build keeps itself on the device (public/sw.js), so that the model opens with no connection. The opening screen says when that is done.
const SAY = {
  en: ['Saving on this device', 'Saved on this device. Opens without a connection.'],
  fr: ['Enregistrement sur cet appareil', 'Enregistré sur cet appareil. S’ouvre sans connexion.'],
  ar: ['جارٍ الحفظ على هذا الجهاز', 'محفوظ على هذا الجهاز. يُفتح دون اتصال.'],
};
export function offline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker, line = document.createElement('p'); line.id = 'kept'; line.setAttribute('role', 'status'); let share = null, fresh = false;
  const show = () => { const t = SAY[document.documentElement.lang] || SAY.en; line.textContent = share === null ? '' : share < 1 ? `${t[0]} ${Math.round(share * 100)}%` : t[1]; };
  document.getElementById('wip')?.after(line); new MutationObserver(show).observe(document.documentElement, { attributeFilter: ['lang'] });
  sw.addEventListener('message', (e) => { if (typeof e.data?.kept === 'number') { share = e.data.kept; show(); } });
  sw.addEventListener('controllerchange', () => { if (fresh) location.reload(); });
  const start = async () => {
    try {
      const r = await sw.register('./sw.js'); if (r.active && !r.installing) { share = 1; show(); }
      // A newer build that arrives while the opening screen is still up is shown at once; later than that, it waits for the next visit.
      const watch = (w) => w?.addEventListener('statechange', () => {
        if (w.state === 'installed' && sw.controller && (document.body.dataset.mode || 'intro') === 'intro') { fresh = true; w.postMessage('now'); }
        if (w.state === 'redundant') { share = r.active ? 1 : null; show(); }
      });
      watch(r.installing); r.addEventListener('updatefound', () => watch(r.installing));
    } catch { /* no worker at this address, as in an archived round, or the browser refuses one: the page works as before */ }
  };
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
}

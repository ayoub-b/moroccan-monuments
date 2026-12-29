// The places team owns ui.js and rebuilds #abt on language changes.
const labels = {
  fr: ['Mixage sonore','Environnement','Animaux','Visiteurs','Interface'],
  en: ['Sound mix','Environment','Animals','Visitors','Interface'],
  ar: ['مزيج الصوت','المحيط','الحيوانات','الزوار','الواجهة']
};
export function controls(sound) {
  const panel = document.querySelector('#abt');
  if (!panel) return;
  const mount = () => {
    if (panel.querySelector('[data-mix]')) return;
    const words = labels[document.documentElement.lang] || labels.en;
    const section = document.createElement('section');
    section.dataset.mix = '';
    section.className = 'set';
    const title = document.createElement('h4');
    title.textContent = words[0];
    section.append(title);
    Object.keys(sound.levels).forEach((group,i) => {
      const row = document.createElement('label');
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:5px 0';
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.style.cssText = 'width:45%;accent-color:currentColor';
      slider.value = Math.round(sound.levels[group]*100);
      slider.oninput = () => sound.level(group,slider.valueAsNumber/100);
      row.append(document.createTextNode(words[i+1]),slider);
      section.append(row);
    });
    const phones=document.createElement('label');
    phones.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0';
    const toggle=document.createElement('input');
    toggle.type='checkbox';
    toggle.setAttribute('switch','');
    toggle.checked=sound.headphones;
    toggle.onchange=()=>{
      sound.headphones=toggle.checked;
      try {localStorage.setItem('rabat.headphones',toggle.checked?'on':'off');} catch { /* session only */ }
    };
    phones.append(document.createTextNode(({fr:'Écouteurs · relief spatial',ar:'سماعات الرأس · صوت مكاني',en:'Headphones · spatial depth'})[document.documentElement.lang] || 'Headphones'),toggle);
    section.append(phones);
    panel.append(section);
  };
  new MutationObserver(mount).observe(panel,{childList:true});
  mount();
  document.querySelector('#plc')?.addEventListener('close',() => sound.paper());
  document.querySelector('#find')?.addEventListener('click',() => sound.paper());
}

export function headphoneSetting(world) {
  const query=world?.q?.get('headphones');
  if (query==='on' || query==='off') return query==='on';
  try {return localStorage.getItem('rabat.headphones')==='on';}
  catch {return false;}
}

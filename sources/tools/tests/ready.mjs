// Waits until the city is whole. On a machine that draws in software the pictures take all the time and the building none, so nothing is drawn until then
export async function ready(p) {
  await p.waitForFunction('window.__world?.post', null, { polling: 200 }); await p.evaluate(() => { const o = __world.post; o.keep = o.render; o.render = () => {}; });
  await p.waitForFunction('window.__ready && __world.full', null, { polling: 200 }); await p.evaluate(() => { const o = __world.post; o.render = o.keep; }); await p.waitForTimeout(1500);
}

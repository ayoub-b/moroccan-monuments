// Export only collision polygons in the neighbourhood of the two listening walks.
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=await createServer({server:{host:'127.0.0.1',hmr:false,watch:null},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const result={};
try{
 for (const id of ['rouah','kasbah']) {
  const page=await browser.newPage({viewport:{width:160,height:100}});
  page.on('pageerror',console.error);
  await page.goto(server.resolvedUrls.local[0]+'?shot&q=low&only=site&at='+id);
  await page.waitForFunction(()=>window.__ready,null,{timeout:150000});
  result[id]=await page.evaluate(async id=>{
    const w=window.__world,S=w.solid,h=w.places.here;
    const [x,z]=id==='rouah'?[-1761,580]:[-805.5,-1188.1], r=id==='rouah'?26:18;
    const seen=new Set(),boxes=[];
    for(let i=-r;i<=r;i+=S.cell)for(let j=-r;j<=r;j+=S.cell)for(const o of S.near(x+i,z+j)){
      if(seen.has(o)||o.rail||o.r)continue;
      seen.add(o);
      const {x0,x1,y0,y,z0,z1,ring}=o;
      if(x0>x+r||x1<x-r||z0>z+r||z1<z-r)continue;
      boxes.push({x0,x1,y0,y,z0,z1,ring});
    }
    const names=h.ears.filter(a=>a.kind==='voices');
    const walls=[];
    for(let j=-12;j<=12;j++){
      let row='';
      for(let i=-18;i<=18;i++){
        const a=x+i*.65,b=z+j*.65;
        row+=S.inside(a,S.base(x,z)+1,b)?'#':(i===0&&j===0?'@':'.');
      }
      walls.push(row);
    }
    return {boxes,names,y:S.base(x,z),x,z,walls};
  },id);
  const a=result[id];console.log(id,a.boxes.length,a.y,a.names.slice(0,2),a.walls.join('\n'));delete a.walls;
  await page.close();
 }
 writeFileSync(process.argv[2]||'/tmp/rabat-geometry.json',JSON.stringify(result));
}finally{await browser.close();await server.close()}

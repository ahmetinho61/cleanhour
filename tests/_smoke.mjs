import { chromium } from 'playwright';
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const b = await chromium.launch(); 
for (const [w,name,loc] of [[1280,'desk','tr-TR'],[390,'mob','en-US']]) {
  const p = await b.newPage({locale:loc, viewport:{width:w,height:900}});
  const errs=[]; p.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); }); p.on('pageerror',e=>errs.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.screenshot({path:`screenshots/_${name}.png`, fullPage:true});
  console.log(name, 'errors', errs, 'scrollW', await p.evaluate(()=>document.documentElement.scrollWidth));
}
await b.close();

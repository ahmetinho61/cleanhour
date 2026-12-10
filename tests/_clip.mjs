import { chromium } from 'playwright';
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const b = await chromium.launch();
const [w, sel, out] = [+process.argv[2], process.argv[3], process.argv[4]];
const p = await b.newPage({locale:'tr-TR', viewport:{width:w,height:900}, deviceScaleFactor: w<500?2:1});
await p.goto(pathToFileURL(path.resolve('index.html')).href);
if (process.argv[5]) await p.evaluate(process.argv[5]);
await p.locator(sel).first().screenshot({path:out});
await b.close();

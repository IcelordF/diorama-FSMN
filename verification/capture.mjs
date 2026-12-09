import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const out=fileURLToPath(new URL('./renders/',import.meta.url));await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--ignore-gpu-blocklist',...(process.env.ATLAS_HW?['--use-gl=angle','--use-angle=gl','--enable-gpu','--disable-software-rasterizer']:['--enable-unsafe-swiftshader'])]});
try {
 const page=await browser.newPage({viewport:{width:1440,height:940},deviceScaleFactor:1,hasTouch:true});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e)});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,2500))}});
 await page.goto((process.env.ATLAS_URL||'http://localhost:5173')+'/?inspect',{timeout:120000});
 await page.waitForFunction(()=>window.atlasInspect&&document.querySelector('#loading').hidden,{},{timeout:120000});await page.waitForTimeout(300);
 await page.screenshot({path:out+'opening.png',timeout:120000});
 
 for(const [name,phase] of [['overview',.045],['overview',.84],['platform',.84],['gallery',.84],['overview',.38],['platform',.38],['gallery',.38],['concourse',.045],['passage',.38]]){
  await page.evaluate(([n,p])=>atlasInspect.shot(n,p),[name,phase]);const sky=phase===.045?'golden':phase===.84?'day':'night';await page.screenshot({path:out+name+'-'+sky+'.png',timeout:120000});console.log('captured',name,sky);
 }
 await page.evaluate(()=>atlasInspect.advance(51));
 for(let type of ['rock','italo','freccia','argento','etr500','vivalto','mdvc']){await page.evaluate(t=>atlasInspect.shot('platform',.045,t),type);await page.screenshot({path:out+type+'-platform.png',timeout:120000})}
 const state=()=>page.evaluate(()=>atlasInspect.state());
 await page.evaluate(()=>atlasInspect.shot('overview',.045));let st=await state();
 await page.mouse.move(770,430);await page.mouse.down();await page.mouse.move(940,458,{steps:5});await page.mouse.up();assert.notDeepEqual((await state()).camera,st.camera);
 st=await state();await page.mouse.wheel(0,-145);await page.waitForTimeout(200);assert.notDeepEqual((await state()).camera,st.camera);
 st=await state();await page.mouse.down({button:'right'});await page.mouse.move(810,505,{steps:5});await page.mouse.up({button:'right'});assert.notDeepEqual((await state()).target,st.target);
 const cdp=await page.context().newCDPSession(page);const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
 st=await state();await touch('touchStart',[[700,400,1]]);await touch('touchMove',[[815,410,1]]);await touch('touchEnd',[]);assert.notDeepEqual((await state()).camera,st.camera);
 st=await state();await touch('touchStart',[[674,410,1],[761,410,2]]);await touch('touchMove',[[660,427,1],[804,427,2]]);await touch('touchMove',[[650,437,1],[835,437,2]]);await touch('touchEnd',[]);const moved=await state();assert.notDeepEqual(moved.camera,st.camera);assert.notDeepEqual(moved.target,st.target);
 await page.click('#boardBtn');assert.equal(await page.locator('.service').count(),7);await page.click('#close');await page.click('#roof');assert.equal(await page.getAttribute('#roof','aria-pressed'),'true');await page.click('#roof');
 for(let i=0;i<30;i++){
 await page.evaluate(()=>atlasInspect.advance(20));
 const snap=await state();
 if(i===6){console.log('Overlapping movements:',snap.services.map(s=>s.type+' '+s.state));
 await page.evaluate(()=>{atlasInspect.shot('overview',.145);atlasInspect.at([105,52,-209],[0,2,-140])});
 await page.screenshot({path:out+'overlapping-departures.png',timeout:120000})}
 }
 const stages=await page.evaluate(()=>atlasInspect.director(200));console.log('Tour stops:',stages);for(const n of ['approach','platform','concourse','gallery','passage','overview'])assert.ok(stages.includes(n));
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>atlasInspect.shot('overview',.045));await page.screenshot({path:out+'mobile.png',timeout:120000});
 
 const final=await state();assert.ok(final.events.filter(e=>e.state==='departure').length>=3);assert.ok(final.events.find(e=>e.state==='held'));console.log('Controls passed. Events:',JSON.stringify(final.events));console.log('Renderer:',final.draws,'calls,',final.triangles,'triangles');
 assert.equal(errors.filter(e=>!e.includes('404')).length,0);
} finally {await browser.close()}

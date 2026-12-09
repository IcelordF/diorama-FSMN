import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const dest=(process.env.ATLAS_RENDER_DIR||fileURLToPath(new URL('./renders/',import.meta.url))).replace(/\/?$/,'/');
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--ignore-gpu-blocklist',...(process.env.ATLAS_HW?['--use-gl=angle','--use-angle=gl','--enable-gpu','--disable-software-rasterizer']:['--enable-unsafe-swiftshader'])]});
try{
 const page=await browser.newPage({hasTouch:true,viewport:{width:1366,height:850}});
 const errors=[],providers=new Set();page.on('pageerror',e=>errors.push(e.message));
 page.on('response',res=>{if(res.url().includes('trip-updates.json')&&res.ok())providers.add(new URL(res.url()).pathname.split('/')[1])});
 const url=(process.env.ATLAS_URL||'http://localhost:5173/').replace(/\/?$/,'/');
 await page.goto(url+'?inspect',{timeout:90000});await page.waitForFunction(()=>window.atlasInspect&&document.querySelector('#loading').hidden,null,{timeout:90000});
 await page.evaluate(()=>atlasInspect.shot('overview',.06));
 await page.screenshot({path:dest+'struttura-stazione.png'});
 await page.evaluate(()=>atlasInspect.shot('tickets',.06));await page.screenshot({path:dest+'salone-biglietti.png'});
 await page.evaluate(()=>atlasInspect.at([-31,2.4,57],[34,4.6,50]));await page.screenshot({path:dest+'galleria-testa.png'});
 await page.evaluate(()=>atlasInspect.at([19,2.8,53],[10,4,36]));await page.screenshot({path:dest+'tabellone-banchina.png'});
 await page.evaluate(()=>atlasInspect.shot('concourse',.145));
 const camera=()=>page.evaluate(()=>atlasInspect.state().camera);
 let before=await camera();
 await page.keyboard.down('KeyW');await page.waitForTimeout(330);await page.keyboard.up('KeyW');
 const walked=await camera();assert.ok(Math.hypot(walked[0]-before[0],walked[2]-before[2])>.4);assert.ok(Math.abs(walked[1]-before[1])<.001);
 await page.keyboard.down('PageUp');await page.waitForTimeout(330);await page.keyboard.up('PageUp');
 const higher=await camera();assert.ok(higher[1]>walked[1]+.3);
 await page.keyboard.down('PageDown');await page.waitForTimeout(330);await page.keyboard.up('PageDown');
 assert.ok((await camera())[1]<higher[1]-.3);
 await page.click('[data-view=east]');await page.evaluate(()=>atlasInspect.shot('east',.84));await page.screenshot({path:dest+'binario-16.png'});
 await page.click('#modeLive');await page.waitForFunction(()=>document.querySelector('.feedStatus')?.parentElement.textContent.includes('feed '),null,{timeout:65000});
 assert.ok(await page.locator('.service').count()>0);await page.click('[data-kind=arrival]');assert.equal(await page.locator('[data-kind=arrival]').getAttribute('aria-pressed'),'true');
 console.log('Arrivals:',(await page.locator('.service').allTextContents()).slice(0,3));
 await page.click('[data-kind=departure]');console.log('Departures:',(await page.locator('.service').allTextContents()).slice(0,3));
 console.log('Feed times:',await page.locator('.feedStatus').first().innerText());
 await page.screenshot({path:dest+'stazione-live.png'});
 const active=page.locator('.service[data-actor]');
 console.log('Treni collocati:',(await active.allTextContents()).slice(0,8));
 const preferred=page.locator('.service[data-stopped]').first();
 const choice=await preferred.count()?preferred:page.locator('.service[data-call]').first();
 const stationed=await choice.getAttribute('data-stopped');
 await choice.click();await page.waitForSelector('.stopList li.smn');
 if(stationed!==null){
  assert.equal(await page.locator('[data-view=platform]').getAttribute('aria-pressed'),'true');
  await page.waitForTimeout(1750);
  await page.click('#close');
  const view=await page.locator('#scene').boundingBox();
  await page.mouse.click(view.x+view.width/2,view.y+view.height/2);
  await page.waitForSelector('.trainCard');
 }

 const stops=await page.locator('.stopList li b').allTextContents();
 assert.ok(stops.length>=2);console.log('Scheda:',await page.locator('.trainCard h2').innerText(),stops);
 await page.screenshot({path:dest+'fermate-treno.png'});
 if(await page.locator('[data-action=follow]').count()){
  const title=await page.locator('.trainCard h2').innerText();
  await page.click('[data-action=follow]');await page.waitForTimeout(2100);
  const rect=await page.locator('#scene').boundingBox();
  await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
  await page.waitForSelector('.trainCard');assert.equal(await page.locator('.trainCard h2').innerText(),title);
 }
 await page.click('[data-action=board]');
 const saved=await page.evaluate(()=>atlasInspect.state().time);
 await page.waitForTimeout(600);assert.equal(await page.evaluate(()=>atlasInspect.state().time),saved);
 await page.click('#modeSim');await page.click('#boardBtn');assert.equal(await page.locator('button.service').count(),4);await page.click('[data-train=argento]');assert.ok(await page.locator('#drawer').isHidden());
 await page.evaluate(()=>atlasInspect.shot('platform',.84,'italo'));
 const canvas=await page.locator('#scene').boundingBox();
 const centre={x:canvas.x+canvas.width/2,y:canvas.y+canvas.height/2};
 await page.mouse.click(centre.x,centre.y);await page.waitForSelector('.trainCard',{timeout:6000});
 assert.match(await page.locator('.cardRoute').innerText(),/Italo/);
 assert.deepEqual([...providers].sort(),['italo','trenitalia']);assert.deepEqual(errors,[]);console.log('Verified',url,'and both data providers in Chromium.');
}finally{await browser.close()}

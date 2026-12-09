import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const dest=(process.env.ATLAS_RENDER_DIR||fileURLToPath(new URL('./renders/',import.meta.url))).replace(/\/?$/,'/');
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--ignore-gpu-blocklist',...(process.env.ATLAS_HW?['--use-gl=angle','--use-angle=gl','--enable-gpu','--disable-software-rasterizer']:['--enable-unsafe-swiftshader'])]});
try{
 const page=await browser.newPage({viewport:{width:1366,height:850}});
 const errors=[],providers=new Set();page.on('pageerror',e=>errors.push(e.message));
 page.on('response',res=>{if(res.url().includes('trip-updates.json')&&res.ok())providers.add(new URL(res.url()).pathname.split('/')[1])});
 const url=(process.env.ATLAS_URL||'http://localhost:5173/').replace(/\/?$/,'/');
 await page.goto(url+'?inspect',{timeout:90000});await page.waitForFunction(()=>window.atlasInspect&&document.querySelector('#loading').hidden,null,{timeout:90000});
 await page.click('[data-view=east]');await page.evaluate(()=>atlasInspect.shot('east',.84));await page.screenshot({path:dest+'binario-16.png'});
 await page.click('#modeLive');await page.waitForFunction(()=>document.querySelector('.feedStatus')?.parentElement.textContent.includes('feed '),null,{timeout:65000});
 assert.ok(await page.locator('.service').count()>0);await page.click('[data-kind=arrival]');assert.equal(await page.locator('[data-kind=arrival]').getAttribute('aria-pressed'),'true');
 console.log('Arrivals:',(await page.locator('.service').allTextContents()).slice(0,3));
 await page.click('[data-kind=departure]');console.log('Departures:',(await page.locator('.service').allTextContents()).slice(0,3));
 console.log('Feed times:',await page.locator('.feedStatus').first().innerText());
 await page.screenshot({path:dest+'stazione-live.png'});
 const saved=await page.evaluate(()=>atlasInspect.state().time);
 await page.waitForTimeout(600);assert.equal(await page.evaluate(()=>atlasInspect.state().time),saved);
 await page.click('#modeSim');await page.click('#boardBtn');assert.equal(await page.locator('button.service').count(),4);await page.click('[data-train=argento]');assert.ok(await page.locator('#drawer').isHidden());
 assert.deepEqual([...providers].sort(),['italo','trenitalia']);assert.deepEqual(errors,[]);console.log('Verified',url,'and both data providers in Chromium.');
}finally{await browser.close()}

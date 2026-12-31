/* Run with local server: node tests/piano-studio.spec.cjs (requires Playwright). */
const { chromium, webkit, devices } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const engine=process.env.PIANO_BROWSER==='webkit'?webkit:chromium;
 const browser=await engine.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,...(engine===chromium?{args:['--no-sandbox']}: {})});
 const base=process.env.TEST_URL||'http://localhost:8765';
 const errors=[];
 async function setup(options={}){
   const context=await browser.newContext(options);
   await context.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
   await context.addInitScript(()=>{
     window.pianoAudioStarts=0;
     const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...args){window.pianoAudioStarts++;return start.apply(this,args);};
   });
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
   return {context,page};
 }
 try {
   const {page,context}=await setup({viewport:{width:1280,height:900}});
   await page.goto(base+'/piano-studio.html');
   assert.equal(await page.locator('.ps-key').count(),25);
   await page.locator('[data-action=audio]').click();
   await page.waitForFunction(()=>window.pianoAudioStarts>0);
   await page.locator('[data-note="60"]').click();
   await page.keyboard.press('w');
   await page.waitForFunction(()=>document.querySelector('[data-status]').textContent.includes('C♯4'));
   await page.locator('[data-range]').selectOption('0');
   assert.equal(await page.locator('[data-note="21"]').count(),1);
   await page.locator('[data-range]').selectOption('6');
   assert.equal(await page.locator('[data-note="108"]').count(),1);
   await page.locator('[data-song]').selectOption('1');
   assert.equal(await page.locator('[data-score-note]').count(),30);
   await page.locator('[data-action=guided]').click();
   assert.equal(await page.locator('.ps-target').getAttribute('data-note'),'64');
   await page.locator('[data-note="60"]').click();
   assert.match(await page.locator('[data-status]').textContent(),/Nice try/);
   assert.match(await page.locator('[data-progress-text]').textContent(),/^0 /);
   for(const n of [64,64,65,67,67,65,64,62,60,60,62,64,64,62,62,64,64,65,67,67,65,64,62,60,60,62,64,62,60,60]){
     await page.locator('[data-note="'+n+'"]').click();
   }
   assert.match(await page.locator('[data-status]').textContent(),/played every note/);
   await page.locator('[data-speed]').fill('140');
   await page.locator('[data-action=demo]').click();
   await page.waitForSelector('.ps-demo');
   await page.waitForFunction(()=>document.querySelector('[data-progress]').value>0);
   assert.equal(await page.locator('.ps-current').count(),1);
   await page.locator('[data-action=pause]').click();
   const paused=await page.locator('[data-progress]').getAttribute('value');
   await page.waitForTimeout(550);
   assert.equal(await page.locator('[data-progress]').getAttribute('value'),paused);
   await page.locator('[data-action=pause]').click();
   await page.waitForSelector('.ps-demo');
   await page.locator('[data-action=stop]').click();
   assert.equal(await page.locator('[data-progress]').getAttribute('value'),'0');
   assert.equal(await page.locator('.ps-demo').count(),0);
   await page.locator('[data-song]').selectOption('2');
   await page.locator('[data-speed]').fill('140');
   await page.locator('[data-action=demo]').click();
   await page.waitForFunction(()=>document.querySelector('[data-status]').textContent.includes('Demonstration complete'),{},{timeout:12000});
   assert.equal(await page.locator('[data-progress]').getAttribute('value'),'16');
   await context.close();
   const tablet=await setup({...devices['iPad (gen 7)'],defaultBrowserType:undefined,viewport:{width:820,height:1180}});
   await tablet.page.goto(base+'/discovery-preview.html');
   // Existing world dashboard and other lesson remain intact.
   await tablet.page.getByRole('button',{name:/Interactive Piano Studio/}).tap();
   await tablet.page.locator('[data-action=guided]').tap();
   await tablet.page.locator('[data-note="60"]').tap();
   assert.match(await tablet.page.locator('[data-progress-text]').textContent(),/^1 /);
   await tablet.page.waitForFunction(()=>window.pianoAudioStarts>0);
   if(process.env.PIANO_SCREENSHOT)await tablet.page.screenshot({path:process.env.PIANO_SCREENSHOT,fullPage:false});
   await tablet.page.locator('[data-action=demo]').tap();
   await tablet.page.waitForSelector('.ps-demo');
   await tablet.page.locator('#academyHome').tap();
   assert.equal(await tablet.page.locator('.ps-demo').count(),0);
   await tablet.page.getByRole('button',{name:/Interactive Piano Studio/}).tap();
   assert.equal(await tablet.page.locator('.ps-key').count(),25);
   await tablet.page.locator('#academyHome').tap();
   await tablet.page.getByRole('button',{name:/Ocean aquarium/}).tap();
   assert.equal(await tablet.page.locator('.ps-studio').count(),0);
   await tablet.context.close();
   const older=await setup();
   await older.page.goto(base+'/index.html');
   await older.page.getByRole('button',{name:/Piano Studio/}).click();
   await older.page.waitForURL('**/piano-studio.html');
   assert.equal(await older.page.locator('.ps-key').count(),25);
   await older.context.close();
   assert.deepEqual(errors,[]);
   console.log('PASS: desktop sound, keyboard, full range, song score, guided completion, wrong notes, demo sync, pause/resume, stop, demo completion, iPad touch emulation, route cleanup, Aquarium navigation, legacy index, no uncaught JavaScript errors.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

/* Real browser interaction, with a deterministic native speech event double
   because headless CI has no installed human voice. */
const {chromium,webkit,devices}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const engine=process.env.PROFESSOR_BROWSER==='webkit'?webkit:chromium;
 const browser=await engine.launch({headless:true,...(engine===chromium?{args:['--no-sandbox']}: {})});
 const base=process.env.TEST_URL||'http://localhost:8765',errors=[];
 async function setup(opts={}){
   const context=await browser.newContext(opts);
   await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await context.addInitScript(()=>{
      localStorage.setItem('academy-learner-name','Alex');
      localStorage.setItem('academy-coach-muted','1');
      let timers=[],state={speaking:false,pending:false,calls:[],cancelCount:0};
      const engine=new EventTarget();
      Object.defineProperties(engine,{speaking:{get:()=>state.speaking},pending:{get:()=>state.pending}});
      engine.getVoices=()=>[{name:'Enhanced Test Voice',lang:'en-US',localService:true},{name:'Remote Test Voice',lang:'en-US',localService:false}];
      engine.cancel=()=>{timers.forEach(clearTimeout);timers=[];state.speaking=false;state.pending=false;state.cancelCount++;};
      engine.resume=()=>{};
      engine.speak=u=>{state.calls.push({text:u.text,rate:u.rate,voice:u.voice?.name});state.speaking=true;
        timers.push(setTimeout(()=>u.onstart?.(),20));
        timers.push(setTimeout(()=>u.onboundary?.({charIndex:u.text.indexOf(' ')+1}),180));
        timers.push(setTimeout(()=>{state.speaking=false;u.onend?.();},1400));};
      Object.defineProperty(window,'speechSynthesis',{configurable:true,value:engine});
      Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text;}}});
      window.professorTestState=state;
   });
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/discovery-preview.html');return {context,page};
 }
 try{
   const {page,context}=await setup({viewport:{width:1280,height:900}});
   await page.locator('#pd2-launcher').click();
   assert.ok(await page.locator('#pd2-panel').isVisible());
   assert.match(await page.locator('[data-caption]').textContent(),/Alex/);
   await page.locator('[data-pd=hear]').click();
   await page.waitForFunction(()=>document.querySelector('.pd2-face').dataset.speaking==='true');
   await page.waitForFunction(()=>document.querySelector('.pd2-word-active')?.textContent.trim()==='Alex!');
   assert.ok(await page.locator('.pd2-face').getAttribute('data-mouth')!=='rest');
   assert.equal(await page.evaluate(()=>window.professorTestState.calls.at(-1).voice),'Enhanced Test Voice');
   await page.locator('[data-pd=stop]').click();
   assert.equal(await page.locator('.pd2-face').getAttribute('data-speaking'),'false');
   await page.locator('.pd2-settings summary').click();
   assert.equal(await page.locator('[data-voice] option').count(),1);
   await page.locator('[data-rate]').fill('0.81');
   assert.equal(await page.evaluate(()=>localStorage.getItem('academy-professor-rate')),'0.81');
   await page.locator('[data-pd=close]').click();
   await page.locator('#nav button').first().click();
   await page.waitForFunction(()=>document.querySelector('[data-context]').textContent.includes('Football Math'));
   await page.locator('#pd2-launcher').click();
   await page.locator('[data-pd=explain]').click();
   await page.waitForFunction(()=>document.querySelector('[data-caption]').textContent.includes('one step at a time'));
   assert.equal(await page.evaluate(()=>assisted),true);
   await page.locator('[data-pd=quiz]').click();
   assert.ok(await page.locator('[data-quiz]').isVisible());
   await page.locator('[data-quiz] button').nth(1).click();
   assert.match(await page.locator('[data-quiz] p').textContent(),/Good try/);
   await page.locator('[data-quiz] button').first().click();
   assert.match(await page.locator('[data-quiz] p').textContent(),/Correct/);
   assert.equal(await page.locator('[data-quiz] button:disabled').count(),3);
   await page.locator('[data-pd=close]').click();
   await page.locator('#academyHome').click();
   await page.getByRole('button',{name:/Interactive Piano Studio/}).click();
   assert.equal(await page.locator('.ps-key').count(),25);
   await page.locator('#pd2-launcher').click();
   assert.match(await page.locator('[data-context]').textContent(),/Piano Studio/);
   await page.locator('[data-pd=example]').click();
   assert.match(await page.locator('[data-caption]').textContent(),/piano has higher and lower pitches/i);
   await page.locator('[data-pd=close]').click();
   await page.locator('#academyHome').click();
   await page.getByRole('button',{name:/Ocean aquarium/}).click();
   assert.ok(await page.locator('#discoveryPanel').isVisible());
   await context.close();
   const tablet=await setup({...devices['iPad (gen 7)'],defaultBrowserType:undefined,viewport:{width:820,height:1180},reducedMotion:'reduce'});
   await tablet.page.locator('#pd2-launcher').tap();
   assert.ok(await tablet.page.locator('#pd2-panel').isVisible());
   const bounds=await tablet.page.locator('#pd2-panel').boundingBox();
   assert.ok(bounds.x>=0&&bounds.x+bounds.width<=820&&bounds.y>=0&&bounds.y+bounds.height<=1180);
   await tablet.page.locator('[data-pd=hear]').tap();
   await tablet.page.waitForFunction(()=>document.querySelector('.pd2-face').dataset.speaking==='true');
   await tablet.page.locator('[data-pd=close]').tap();
   assert.equal(await tablet.page.locator('#pd2-panel').isVisible(),false);
   assert.equal(await tablet.page.locator('.pd2-face').getAttribute('data-speaking'),'false');
   await tablet.context.close();
   assert.deepEqual(errors,[]);
   console.log('PASS: real browser UI, personalization, speech event animation, local voice-only selection, settings, lesson explanation, assistance tracking, quiz, existing Piano and Aquarium, iPad-sized touch and reduced motion; no page errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

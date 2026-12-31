const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const engine=process.env.LAB_BROWSER==='webkit'?webkit:chromium;
 const browser=await engine.launch({headless:true,...(engine===chromium?{args:['--no-sandbox']}: {})});
 const base='http://localhost:8765';
 const errors=[];
 try{
 const context=await browser.newContext({viewport:{width:820,height:1180},hasTouch:true,isMobile:true});
 await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 await context.addInitScript(()=>{localStorage.setItem('academy-coach-muted','1');localStorage.setItem('academy-learner-name','Micah')});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/discovery-preview.html');
 await page.locator('button[onclick="engineeringWorkshop()"]').tap();
 assert.match(await page.locator('#clabLED').innerText(),/ON/);
 await page.getByRole('button',{name:'Open switch',exact:true}).tap();
 assert.equal(await page.locator('#clabLED').innerText(),'OFF');
 await page.getByRole('button',{name:'Close switch',exact:true}).tap();
 assert.match(await page.locator('#clabLED').innerText(),/ON/);
 await page.locator('#clabClear').tap();
 await page.locator('[data-hole="V+"]').tap();await page.locator('[data-hole="GND"]').tap();
 assert.equal(await page.locator('#clabCurrent').innerText(),'SHORT');
 await page.locator('#clabExample').tap();
 await page.locator('#clabComponent').selectOption('meter');await page.locator('[data-hole="A1"]').tap();
 assert.match(await page.locator('.clab-metrics').innerText(),/5.00 V/);
 await page.locator('[data-lab=robot]').tap();
 await page.locator('#clabRobotRun').tap();await page.getByText('Mission accomplished!').waitFor({timeout:10000});
 await page.locator('#clabRobotClear').tap();await page.locator('#clabRobotCode').fill('LEFT\nFORWARD\nFORWARD');
 await page.locator('#clabRobotRun').tap();await page.getByText('Obstacle detected!',{exact:false}).waitFor({timeout:5000});
 await page.locator('[data-lab=linux]').tap();
 await page.locator('#clabCommand').fill('echo Hello robot > robot.txt');await page.locator('#clabShellForm button').tap();
 await page.locator('#clabCommand').fill('cat robot.txt');await page.locator('#clabShellForm button').tap();
 assert.match(await page.locator('#clabTerminal').innerText(),/Hello robot/);
 await page.locator('[data-lab=iot]').tap();
 await page.locator('#clabTemp').evaluate(e=>{e.value=31;e.dispatchEvent(new Event('input'))});
 assert.equal(await page.locator('#clabIotState').innerText(),'FAN ON');
 await page.locator('#clabPublish').tap();assert.match(await page.locator('#clabTelemetry').innerText(),/"on":true/);
 await page.locator('#clabLightRule').tap();await page.locator('#clabLight').evaluate(e=>{e.value=20;e.dispatchEvent(new Event('input'))});
 assert.equal(await page.locator('#clabIotState').innerText(),'LED ON');
 // Return via existing route, not hidden DOM calls.
 await page.reload();await page.locator('button[onclick="discoveryNetwork()"]').tap();
 for(const [ep,ch] of [[0,0],[0,1],[1,0]]){
  await page.locator('[data-episode="'+ep+'"]').tap();await page.locator('[data-chapter="'+ch+'"]').tap();
  const v=page.locator('#cnetworkVideo');
  await v.waitFor();await page.locator('#cnetworkPlay').tap();
  await page.waitForFunction(()=>{let v=document.querySelector('#cnetworkVideo');return v&&v.readyState>=2&&v.videoWidth>0&&v.currentTime>0.1},{},{timeout:20000});
  assert.ok(await v.evaluate(v=>v.duration>10));
  await page.locator('#cnetworkStop').tap();assert.equal(await v.evaluate(v=>v.paused),true);
 }
 await page.locator('[data-episode="0"]').tap();await page.locator('[data-answer="1"]').tap();assert.match(await page.locator('#cnetworkFeedback').innerText(),/Not yet/);
 await page.locator('[data-answer="0"]').tap();assert.match(await page.locator('#cnetworkFeedback').innerText(),/Excellent discovery/);
 await page.locator('[data-chapter="2"]').tap();
 await page.locator('#cnetworkSlider').evaluate(e=>{e.value=1000;e.dispatchEvent(new Event('input'))});
 assert.match(await page.locator('#cnetworkReading').innerText(),/101.0 atm/);
 await page.locator('[data-episode="2"]').tap();await page.locator('#cnetworkSlider').evaluate(e=>{e.value=150;e.dispatchEvent(new Event('input'))});assert.equal(await page.locator('#cnetworkReading').innerText(),'SINKS');
 await page.reload();await page.locator('button[onclick="discoveryNetwork()"]').tap();
 assert.match(await page.locator('#cnetworkFeedback').innerText(),/Completed/);
 assert.deepEqual(errors,[]);
 await context.close();
 console.log('Tablet: virtual circuits, robotics, Linux, IoT, three real video files, science simulation, quiz and saved progress passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

/* Champion Academy: local educational simulations and Discovery Network. */
(function(global){
'use strict';
const $=id=>document.getElementById(id);
const holes=['V+','GND',...Array.from({length:10},(_,i)=>'ABCDEFGHIJ'.split('').map(r=>r+(i+1))).flat()];
function node(h){return h==='V+'||h==='GND'?h:(h.charCodeAt(0)<70?'T':'B')+h.slice(1)}
function circuit(parts){
 const nodes=[...new Set(holes.map(node))], parent=Object.fromEntries(nodes.map(n=>[n,n]));
 function root(n){while(parent[n]!==n)n=parent[n];return n}
 function join(a,b){parent[root(a)]=root(b)}
 for(const p of parts)if(p.type==='wire'||p.type==='switch'&&p.closed)join(node(p.a),node(p.b));
 const plus=root('V+'), ground=root('GND');
 if(plus===ground)return {short:true,voltage:{},currents:parts.map(()=>0),total:0};
 const free=[...new Set(nodes.map(root))].filter(n=>n!==plus&&n!==ground);
 const v={ [plus]:5,[ground]:0 };
 const leds=parts.map(p=>p.type==='led');
 let on=leds.slice(), currents=[];
 for(let iteration=0;iteration<40;iteration++){
  const n=free.length, M=free.map((_,i)=>Array.from({length:n+1},(_,j)=>i===j?1e-10:0));
  function stamp(a,b,g,drop){
   if(a===b)return;
   for(const [u,w,d] of [[a,b,drop],[b,a,-drop]]){
    const i=free.indexOf(u); if(i<0)continue; M[i][i]+=g;
    const j=free.indexOf(w); if(j>=0)M[i][j]-=g; else M[i][n]+=g*v[w];
    M[i][n]+=g*d;
   }
  }
  parts.forEach((p,i)=>{let a=root(node(p.a)),b=root(node(p.b));if(p.type==='resistor')stamp(a,b,1/p.ohms,0);if(p.type==='led'&&on[i])stamp(a,b,1/10,2);});
  for(let i=0;i<n;i++){
   let best=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[best][i]))best=j;
   [M[i],M[best]]=[M[best],M[i]];let q=M[i][i];for(let k=i;k<=n;k++)M[i][k]/=q;
   for(let j=0;j<n;j++)if(j!==i){let q=M[j][i];for(let k=i;k<=n;k++)M[j][k]-=q*M[i][k];}
  }
  free.forEach((x,i)=>v[x]=M[i][n]);
  const next=parts.map((p,i)=>leds[i]&&(v[root(node(p.a))]-v[root(node(p.b))]>(on[i]?2-1e-7:2+1e-7)));
  if(next.every((x,i)=>x===on[i]))break;on=next;
 }
 let total=0;
 currents=parts.map((p,i)=>{let a=root(node(p.a)),b=root(node(p.b)),d=v[a]-v[b],c=p.type==='resistor'?d/p.ohms:p.type==='led'?Math.max(0,(d-2)/10):0;if(a===plus)total+=c;if(b===plus)total-=c;return Math.abs(c)*1000});
 return {short:false,voltage:Object.fromEntries(holes.map(h=>[h,v[root(node(h))]])),currents,total:Math.max(0,total*1000)};
}
const sample=[{type:'wire',a:'V+',b:'A1'},{type:'resistor',a:'B1',b:'B4',ohms:220},{type:'led',a:'C4',b:'F4'},{type:'switch',a:'G4',b:'G7',closed:true},{type:'wire',a:'H7',b:'GND'}];
function robotProgram(input){
 if(input.length>4000)throw Error('Program is too long.');
 const lines=input.toUpperCase().split(/\n/).map(l=>l.split('#')[0].trim()).filter(Boolean);
 const stack=[[]];
 for(const line of lines){let m=line.match(/^REPEAT ([1-9]|10)$/);
  if(m){if(stack.length>=4)throw Error('Only three nested loops are supported.');stack.push(Object.assign([],{count:+m[1]}));}
  else if(line==='END'){if(stack.length===1)throw Error('END needs a REPEAT.');let block=stack.pop(),out=stack[stack.length-1];for(let i=0;i<block.count;i++)out.push(...block);}
  else if(/^(FORWARD|LEFT|RIGHT)$/.test(line))stack[stack.length-1].push(line);
  else throw Error('Unknown instruction: '+line);
  if(stack.some(s=>s.length>100))throw Error('Limit: 100 instructions.');
 }
 if(stack.length!==1)throw Error('Finish REPEAT with END.');
 return stack[0];
}
const walls=new Set(['2,0','2,1','3,3','4,3']);
function robotStep(state,cmd){
 let {x,y,dir}=state; if(cmd==='LEFT')dir=(dir+3)%4;else if(cmd==='RIGHT')dir=(dir+1)%4;
 else {let [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][dir];let nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=6||ny>=5||walls.has(nx+','+ny))return {...state,error:'Obstacle detected! Change your program.'};x=nx;y=ny;}
 return {x,y,dir,goal:x===5&&y===4,error:''};
}
function linuxShell(){
 const dirs=new Set(['/','/home','/home/micah']);const files=new Map([['/home/micah/readme.txt','Welcome to your virtual Linux lab!']]);let cwd='/home/micah';
 const path=p=>{let a=[];for(let s of (p.startsWith('/')?p:cwd+'/'+p).split('/')){if(s==='..')a.pop();else if(s&&s!=='.')a.push(s)}return '/'+a.join('/')};
 function run(raw){
  let line=raw.trim();if(!line)return '';if(line.length>300)return 'Command too long.';
  let [cmd,...args]=line.split(/\s+/),p=path(args[0]||'.'),parent=p.slice(0,p.lastIndexOf('/'))||'/';
  if(cmd==='help')return 'pwd, ls, cd, mkdir, touch, echo TEXT > file, cat, clear, whoami';
  if(cmd==='pwd')return cwd;
  if(cmd==='whoami')return 'micah';
  if(cmd==='ls')return dirs.has(p)?[...dirs,...files.keys()].filter(v=>v!==p&&(v.slice(0,v.lastIndexOf('/'))||'/')===p).map(v=>v.split('/').pop()+(dirs.has(v)?'/':'')).join('  ')||'(empty)': 'Directory not found.';
  if(cmd==='cd'){if(!dirs.has(p))return 'Directory not found.';cwd=p;return cwd;}
  if(cmd==='mkdir'||cmd==='touch'){if(!args[0]||!dirs.has(parent)||dirs.has(p)||files.has(p))return 'Choose a new name in an existing directory.';if(dirs.size+files.size>=100)return 'Virtual storage full.';if(cmd==='mkdir')dirs.add(p);else files.set(p,'');return 'Created '+p;}
  if(cmd==='cat')return files.has(p)?files.get(p):'File not found.';
  if(cmd==='echo'){let m=line.match(/^echo\s+(.+?)\s*>\s*([^\s>]+)$/);if(!m)return args.join(' ');let target=path(m[2]);if(!dirs.has(target.slice(0,target.lastIndexOf('/'))||'/')||dirs.has(target))return 'Invalid file path.';if(!files.has(target)&&dirs.size+files.size>=100)return 'Virtual storage full.';files.set(target,m[1].replace(/^"|"$/g,''));return 'Saved '+target;}
  return 'Unknown command. Type help.';
 }
 return {run,cwd:()=>cwd};
}
function compileRule(text,temp,light=50){
 const m=text.trim().toUpperCase().match(/^IF\s+(TEMP|LIGHT)\s*(>=|<=|>|<|==)\s*(-?\d+(?:\.\d+)?)\s+THEN\s+(LED|FAN)\s+(ON|OFF)\s+ELSE\s+\4\s+(ON|OFF)$/);
 if(!m)throw Error('Use IF TEMP >= 28 THEN FAN ON ELSE FAN OFF (or LIGHT, LED).');
 let val=m[1]==='TEMP'?temp:light,lim=+m[3],test={'>=':val>=lim,'<=':val<=lim,'>':val>lim,'<':val<lim,'==':val===lim}[m[2]];
 return {device:m[4],on:(test?m[5]:m[6])==='ON',sensor:m[1]};
}
const api={circuit,sample,robotProgram,robotStep,linuxShell,compileRule};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof document==='undefined')return;
global.ChampionEngineering=api;
const speak=t=>{if(typeof global.say==='function')global.say(t);else if(global.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(t));}};
const stopSpeech=()=>{if(global.professorDiscovery&&typeof global.professorDiscovery.stop==='function')global.professorDiscovery.stop();else if(global.speechSynthesis)global.speechSynthesis.cancel();};
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let mode='bread',parts=sample.map(p=>({...p})),selected=null,tool='wire',ohms=220,meter='B4',shell=linuxShell(),robotCode='REPEAT 4\nFORWARD\nEND\nLEFT\nREPEAT 5\nFORWARD\nEND',robot={x:0,y:0,dir:2}, program=[],pc=0,timer=null,terminalLines=['Welcome to virtual Linux. Type help.'],iotCode='IF TEMP >= 28 THEN FAN ON ELSE FAN OFF',iotTemp=22,iotLight=50,telemetry=[];
function complete(key){try{localStorage.setItem('academy-lab-'+key,'1')}catch(e){}}
function done(key){try{return localStorage.getItem('academy-lab-'+key)==='1'}catch(e){return false}}
function root(){return $('championLabStage')}
function clearRobot(){clearInterval(timer);timer=null}
function lab(){
 clearRobot();$('discoveryPanel').innerHTML='<section class="clab" id="championEngineering"><header class="clab-head"><div><span>🔧 INVENTION WORKSHOP</span><h3>Engineering &amp; Invention Laboratory</h3><p>Build it. Test it. Find out why it works.</p></div><button id="clabGuide">🔊 Professor’s guide</button></header><div class="clab-tabs" role="group" aria-label="Engineering workstations">'+[['bread','⚡ Circuits'],['robot','🤖 Robotics'],['linux','⌨ Linux'],['iot','📡 IoT & code']].map(([id,label])=>'<button data-lab="'+id+'" aria-pressed="'+(mode===id)+'">'+label+'</button>').join('')+'</div><div id="championLabStage"></div></section>';
 $('clabGuide').onclick=()=>speak('Welcome to the invention laboratory! Choose a station. Connect a circuit, write a robot program, explore Linux, or make a smart device. Experiment and see what changes.');
 document.querySelectorAll('[data-lab]').forEach(b=>b.onclick=()=>{mode=b.dataset.lab;lab()});
 ({bread:bread,robot:robotView,linux:linux,iot:iot})[mode]();
}
function bread(){
 let result=circuit(parts);
 let led=parts.map((p,i)=>p.type==='led'?result.currents[i]:0).some(i=>i>0.5),over=parts.some((p,i)=>p.type==='led'&&result.currents[i]>20);
 if(led&&!over&&!result.short)complete('circuit');
 root().innerHTML='<h4>Build a working LED circuit</h4><p>Five holes A–E in each numbered column connect under the board; F–J form a separate group. Select a component, then tap its two ends. For LEDs, select the positive end first.</p><div class="clab-toolbar"><label>Component <select id="clabComponent">'+['wire','resistor','led','switch','meter'].map(s=>'<option '+(s===tool?'selected':'')+'>'+s+'</option>').join('')+'</select></label><label>Resistor <select id="clabResistance">'+[100,220,330,470,1000,2200].map(n=>'<option value="'+n+'" '+(n===ohms?'selected':'')+'>'+n+' Ω</option>').join('')+'</select></label><button id="clabExample">Load LED circuit</button><button id="clabClear">Clear</button></div><div class="clab-board-scroll"><div id="clabBoard" class="clab-board"><canvas id="clabWires" aria-hidden="true"></canvas><div class="clab-rails"><button class="plus" data-hole="V+">+5V</button><span>POWER RAILS</span><button class="ground" data-hole="GND">GND</button></div><div class="clab-holes"><span></span>'+Array.from({length:10},(_,i)=>'<span>'+ (i+1)+'</span>').join('')+'ABCDEFGHIJ'.split('').map(r=>'<span class="'+(r==='F'?'gap':'')+'">'+r+'</span>'+Array.from({length:10},(_,i)=>{let h=r+(i+1);return '<button title="Hole '+h+'" aria-label="Hole '+h+'" data-hole="'+h+'" class="'+(r==='F'?'gap ':'')+(selected===h?'selected':'')+'"><span></span></button>'}).join('')).join('')+'</div></div></div><p id="clabHint" role="status">'+(selected?'Selected '+selected+'. Choose the second end.':tool==='meter'?'Tap a hole to read its voltage.':'Tap the first connection point.')+'</p><div class="clab-metrics"><div><small>Supply current</small><strong id="clabCurrent">'+(result.short?'SHORT':result.total.toFixed(2)+' mA')+'</strong></div><div><small>Meter '+meter+'</small><strong>'+(result.short?'—':(result.voltage[meter]||0).toFixed(2)+' V')+'</strong></div><div><small>LED status</small><strong id="clabLED" class="'+(led?'lit':'')+'">'+(result.short?'Power off':over?'⚠ Too much current':led?'💡 ON':'OFF')+'</strong></div></div><p class="clab-status" role="status">'+(result.short?'Short circuit! Remove the connection between +5V and GND.':over?'Try a larger resistor to limit the LED current.':led?'Circuit complete! Try opening the switch or changing the resistor.':'No illuminated LED. Check for a complete path and correct polarity.')+'</p><div class="clab-parts">'+parts.map((p,i)=>'<div><span class="clab-dot '+p.type+'"></span><b>'+p.type+'</b> '+p.a+' → '+p.b+(p.type==='resistor'?' · '+p.ohms+' Ω':'')+(p.type==='led'?' · '+result.currents[i].toFixed(2)+' mA':'')+(p.type==='switch'?'<button data-switch="'+i+'">'+(p.closed?'Open switch':'Close switch')+'</button>':'')+'<button data-remove="'+i+'" aria-label="Remove '+p.type+' '+(i+1)+'">Remove</button></div>').join('')+'</div><p class="clab-note">Educational 5V DC simulation: ideal wires, linear resistors and a simplified 2V LED model. Floating readings are approximate. Not a real-hardware safety or design tool. Test only virtual circuits here.</p>';
 $('clabComponent').onchange=e=>{tool=e.target.value;selected=null;bread()};$('clabResistance').onchange=e=>{ohms=+e.target.value;};
 $('clabExample').onclick=()=>{parts=sample.map(p=>({...p}));selected=null;bread()};$('clabClear').onclick=()=>{parts=[];selected=null;bread()};
 root().querySelectorAll('[data-hole]').forEach(b=>b.onclick=()=>{let h=b.dataset.hole;if(tool==='meter'){meter=h;selected=null;}else if(!selected){selected=h;}else if(h===selected){selected=null;}else{if(parts.length>=35){$('clabHint').textContent='Board full. Remove a component.';return}parts.push({type:tool,a:selected,b:h,ohms,closed:true});selected=null;}bread()});
 root().querySelectorAll('[data-switch]').forEach(b=>b.onclick=()=>{let p=parts[+b.dataset.switch];p.closed=!p.closed;bread()});
 root().querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{parts.splice(+b.dataset.remove,1);bread()});
 requestAnimationFrame(drawBoard);
}
function drawBoard(){
 const board=$('clabBoard'),canvas=$('clabWires');if(!board||!canvas)return;
 const rect=board.getBoundingClientRect(),scale=global.devicePixelRatio||1;if(!rect.width)return;
 canvas.width=rect.width*scale;canvas.height=rect.height*scale;canvas.style.width=rect.width+'px';canvas.style.height=rect.height+'px';
 const c=canvas.getContext('2d');c.scale(scale,scale);
 for(const p of parts){let ra=board.querySelector('[data-hole="'+p.a+'"]').getBoundingClientRect(),rb=board.querySelector('[data-hole="'+p.b+'"]').getBoundingClientRect();let x=ra.left+ra.width/2-rect.left,y=ra.top+ra.height/2-rect.top,X=rb.left+rb.width/2-rect.left,Y=rb.top+rb.height/2-rect.top;
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle={wire:'#2588e4',resistor:'#ab5b24',led:'#e3334f',switch:p.closed?'#21965e':'#888'}[p.type];c.lineWidth=p.type==='wire'?3:6;c.lineCap='round';c.stroke();
 if(p.type!=='wire'){c.fillStyle='#253043';c.font='bold 12px sans-serif';c.textAlign='center';c.fillText(p.type==='resistor'?p.ohms+'Ω':p.type==='led'?'LED':p.closed?'ON':'OFF',(x+X)/2,(y+Y)/2-7);}
 }
}
global.addEventListener('resize',()=>requestAnimationFrame(drawBoard));
function robotView(){
 root().innerHTML='<h4>Robot rover mission</h4><p>Guide your rover from the upper left to the flag. Avoid barriers. Use commands or type a program; loops repeat instructions.</p><div class="clab-split"><div><div class="clab-robot-grid" id="clabRobotGrid"></div><p id="clabRobotStatus" role="status"></p></div><div><label for="clabRobotCode">Robot program</label><textarea id="clabRobotCode" rows="8" spellcheck="false">'+esc(robotCode)+'</textarea><div class="clab-toolbar">'+['FORWARD','LEFT','RIGHT','REPEAT 2','END'].map(t=>'<button data-command="'+t+'">'+t+'</button>').join('')+'</div><div class="clab-toolbar"><button id="clabRobotRun">▶ Run</button><button id="clabRobotStep">Step</button><button id="clabRobotReset">Reset rover</button><button id="clabRobotClear">Clear code</button></div><p class="clab-note">Try a loop, or step one instruction at a time. Reset before editing a program already in progress.</p></div></div>';
 let editor=$('clabRobotCode');editor.oninput=()=>{robotCode=editor.value;clearRobot();program=[];pc=0;robot={x:0,y:0,dir:2};paintRobot()};
 root().querySelectorAll('[data-command]').forEach(b=>b.onclick=()=>{editor.value+=(editor.value?'\n':'')+b.dataset.command;editor.oninput()});
 $('clabRobotClear').onclick=()=>{editor.value='';editor.oninput()};$('clabRobotReset').onclick=()=>{clearRobot();robot={x:0,y:0,dir:2};program=[];pc=0;paintRobot()};
 function step(){if(!root()||!$('clabRobotGrid')){clearRobot();return false}try{if(!program.length)program=robotProgram(robotCode);if(pc>=program.length||robot.error||robot.goal){clearRobot();paintRobot();return false}robot=robotStep(robot,program[pc++]);paintRobot();if(robot.error||robot.goal||pc>=program.length)clearRobot();if(robot.goal)complete('robot');return true;}catch(e){clearRobot();$('clabRobotStatus').textContent=e.message;return false}}
 $('clabRobotStep').onclick=()=>{clearRobot();step()};$('clabRobotRun').onclick=()=>{clearRobot();if(step()&&!robot.goal&&!robot.error&&pc<program.length)timer=setInterval(step,350);};paintRobot();
}
function paintRobot(){
 const grid=$('clabRobotGrid');if(!grid)return;
 grid.innerHTML=Array.from({length:30},(_,i)=>{let x=i%6,y=Math.floor(i/6);return '<div class="'+(walls.has(x+','+y)?'wall':'')+'">'+(robot.x===x&&robot.y===y?'<span aria-label="Rover">🤖'+['↑','→','↓','←'][robot.dir]+'</span>':x===5&&y===4?'🏁':walls.has(x+','+y)?'▧':'·')+'</div>'}).join('');
 $('clabRobotStatus').textContent=robot.error||(robot.goal?'Mission accomplished!':pc&&pc>=program.length?'Program finished. Keep trying to reach the flag.':'Instruction '+pc+' / '+program.length+' · Facing '+['north','east','south','west'][robot.dir]);
}
function linux(){
 root().innerHTML='<h4>Linux terminal</h4><p>Explore a simulated filesystem. Commands run only in this browser, not on the iPad or computer.</p><div class="clab-terminal" id="clabTerminal" role="log"></div><form id="clabShellForm" class="clab-toolbar"><label for="clabCommand">Command</label><input id="clabCommand" maxlength="300" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="Type a Linux command"><button type="submit">Run</button></form><div class="clab-toolbar">'+['pwd','ls','mkdir inventions','cd inventions','touch robot.txt','echo Hello robot > robot.txt','cat robot.txt','help','clear'].map(t=>'<button data-shell="'+esc(t)+'">'+esc(t)+'</button>').join('')+'</div><p>Mission: Make a directory, enter it, create a file and read its contents.</p><button id="clabShellReset">Reset virtual machine</button>';
 function show(){let t=$('clabTerminal');t.textContent=terminalLines.join('\n')+'\nmicah:'+shell.cwd()+' $';t.scrollTop=t.scrollHeight}
 function run(s){if(!s.trim())return;if(s.trim()==='clear')terminalLines=[];else{let output=shell.run(s);terminalLines.push('micah:'+shell.cwd()+' $ '+s,output);if(s.startsWith('cat ')&&output!=='File not found.')complete('linux');}terminalLines=terminalLines.slice(-70);show();}
 $('clabShellForm').onsubmit=e=>{e.preventDefault();run($('clabCommand').value);$('clabCommand').value='';};root().querySelectorAll('[data-shell]').forEach(b=>b.onclick=()=>run(b.dataset.shell));$('clabShellReset').onclick=()=>{shell=linuxShell();terminalLines=['Virtual machine reset.'];show()};show();
}
function iot(){
 root().innerHTML='<h4>Smart device &amp; programming</h4><p>Simulate a temperature or light sensor. Write an IF / THEN / ELSE rule, and see how its output changes in real time.</p><div class="clab-split"><div class="clab-device"><div id="clabActuator" class="clab-actuator">🌀</div><strong id="clabIotState"></strong><label>Temperature <output id="clabTempVal"></output><input id="clabTemp" type="range" min="0" max="45" value="'+iotTemp+'"></label><label>Light <output id="clabLightVal"></output><input id="clabLight" type="range" min="0" max="100" value="'+iotLight+'"></label></div><div><label for="clabIoTCode">Device program</label><textarea id="clabIoTCode" rows="4" spellcheck="false">'+esc(iotCode)+'</textarea><div class="clab-toolbar"><button id="clabIoTRun">Run program</button><button id="clabFan">Smart fan</button><button id="clabLightRule">Night light</button><button id="clabPublish">Publish reading</button></div><p id="clabIoTStatus" role="status"></p></div></div><h5>Local telemetry log</h5><pre id="clabTelemetry" class="clab-terminal"></pre><p class="clab-note">This is a local rule-based programming and IoT simulator. No physical sensors, network connections or cloud accounts are used.</p>';
 function update(){iotTemp=+$('clabTemp').value;iotLight=+$('clabLight').value;$('clabTempVal').textContent=iotTemp+' °C';$('clabLightVal').textContent=iotLight+'%';let r;try{r=compileRule(iotCode,iotTemp,iotLight);$('clabIotState').textContent=r.device+' '+(r.on?'ON':'OFF');$('clabActuator').textContent=r.device==='FAN'?'🌀':'💡';$('clabActuator').classList.toggle('lit',r.on);$('clabIoTStatus').textContent='Program valid. Change the sensor and observe the output.';}catch(e){$('clabIotState').textContent='Program error';$('clabActuator').classList.remove('lit');$('clabIoTStatus').textContent=e.message;}return r;}
 $('clabTemp').oninput=$('clabLight').oninput=update;$('clabIoTRun').onclick=()=>{iotCode=$('clabIoTCode').value;update()};$('clabFan').onclick=()=>{$('clabIoTCode').value=iotCode='IF TEMP >= 28 THEN FAN ON ELSE FAN OFF';update()};$('clabLightRule').onclick=()=>{$('clabIoTCode').value=iotCode='IF LIGHT < 30 THEN LED ON ELSE LED OFF';update()};$('clabPublish').onclick=()=>{let r=update();if(!r)return;telemetry.unshift(JSON.stringify({temperature:iotTemp,light:iotLight,device:r.device,on:r.on}));telemetry=telemetry.slice(0,12);$('clabTelemetry').textContent=telemetry.join('\n');complete('iot');};$('clabTelemetry').textContent=telemetry.join('\n')||'No readings yet.';update();
}
global.engineeringWorkshop=lab;
const episodes=[
 {title:'Deep ocean explorers',icon:'🌊',description:'Meet real animals filmed by underwater robots.',chapters:[
  {title:'Octopus encounter',video:'media/discovery/octopus.mp4',poster:'media/aquarium/octopus.jpg',credit:'NOAA Ocean Exploration, 2021 ROV Shakedown · public-domain footage, audio removed',source:'https://oceanexplorer.noaa.gov/multimedia/okeanos-explorations-ex2103-gallery-media-octopus-video/',story:'Micah, welcome to the deep ocean. This octopus was filmed in Hudson Canyon by an underwater exploration vehicle. Look closely at the eight arms. An octopus can use its arms to explore and grasp objects. Scientists use cameras and lights on remotely operated vehicles to observe creatures in places where sunlight cannot reach.',question:'What helps scientists see an octopus deep underwater?',choices:['A remotely operated camera with lights','A telescope on the Moon','A football helmet'],answer:0,why:'An underwater robot carries cameras and lights so scientists can observe deep-sea life.'},
  {title:'Jellyfish in the dark',video:'media/discovery/jelly.mp4',credit:'NOAA Ocean Exploration, Gulf of Mexico 2018 · public-domain footage, audio removed',source:'https://oceanexplorer.noaa.gov/multimedia/video-shorts-ex1803-jelly/',story:'Meet a jellyfish observed more than one thousand meters beneath the ocean surface. Its soft bell and tentacles are very different from a fish. Watch the way its bell changes shape. Jellyfish can move by contracting their bells, pushing water behind them. Their bodies have no bones. What differences can you notice between the jellyfish and the octopus?',question:'How can a jellyfish move through the water?',choices:['By rolling on wheels','By contracting its bell','By flapping feathered wings'],answer:1,why:'The bell contracts and pushes water, helping the jellyfish move.'},
  {title:'The pressure experiment',demo:'pressure',story:'Water pushes on objects. As you go deeper, more water is above you, and the pressure increases. An underwater robot needs a strong design to protect sensitive equipment. Move the depth slider and watch the pressure change. At about ten meters in seawater, the water adds roughly one atmosphere of pressure.',question:'What happens to pressure as an underwater robot goes deeper?',choices:['It stays the same','It decreases','It increases'],answer:2,why:'More water above the robot means more pressure.'}
 ]},
 {title:'Wildlife in action',icon:'🦬',description:'Observe real animal behavior and discover how bodies adapt.',chapters:[
  {title:'Bison wallowing',video:'media/discovery/bison.mp4',credit:'U.S. Fish and Wildlife Service, Midwest Region · public-domain footage, audio removed',source:'https://commons.wikimedia.org/wiki/File:Bison_Wallowing_(16435120353).webm',story:'Watch this American bison roll on the ground. Scientists call this behavior wallowing. Bison use dirt to help dislodge loose hair and discourage biting insects. Observing animals carefully helps us understand why they behave the way they do. What do you see the bison doing?',question:'Why might a bison roll in the dirt?',choices:['To grow feathers','To help remove loose hair and discourage insects','To turn into a fish'],answer:1,why:'Wallowing can help remove loose hair and discourage insects.'},
  {title:'Animal adaptations',demo:'density',story:'Every animal has structures and behaviors that help it survive. Ocean animals have adaptations for life in water. Land animals have different adaptations. Let’s test an important idea about water: density. Change the object density to see whether it floats or sinks. An object that is less dense than water can float.',question:'What usually happens to an object less dense than water?',choices:['It floats','It becomes a plant','It always sinks'],answer:0,why:'An object less dense than water floats; a denser object sinks.'}
 ]},
 {title:'Science demonstration lab',icon:'🧪',description:'Predict, experiment and explain what you discover.',chapters:[
  {title:'Will it float?',demo:'density',story:'Let us investigate density! Density describes how much mass is packed into a certain volume. Our object stays the same size, but you can change its mass. Slide below the density of water and observe what happens. Now slide above it. Make a prediction before you change the slider.',question:'If an object is denser than water, what happens in this model?',choices:['It floats higher','It sinks','It disappears'],answer:1,why:'A solid object denser than water sinks in this simple model.'},
  {title:'Light and plant growth',demo:'plant',story:'Plants need light to make sugars using photosynthesis. Light is energy. Water and carbon dioxide are also needed, along with suitable conditions. Change the amount of light in this simplified model. Notice that increasing light helps growth up to a point. Real plants respond differently depending on their species and environment.',question:'What do plants use light energy for?',choices:['To make sugars through photosynthesis','To move their roots like wheels','To make sunlight'],answer:0,why:'Photosynthesis uses light energy to make sugars from water and carbon dioxide.'}
 ]}
];
let episode=0,chapter=0;
function network(){
 clearRobot();stopSpeech();
 const e=episodes[episode], ch=e.chapters[chapter],key='episode-'+episode+'-'+chapter;
 $('discoveryPanel').innerHTML='<section class="clab cnetwork" id="championDiscoveryNetwork"><header class="clab-head"><div><span>🎬 WATCH · EXPERIMENT · DISCOVER</span><h3>Champion Discovery Network</h3><p>Real wildlife adventures and interactive science lessons.</p></div></header><div class="cnetwork-series">'+episodes.map((s,i)=>'<button data-episode="'+i+'" aria-pressed="'+(i===episode)+'"><span>'+s.icon+'</span><b>'+s.title+'</b><small>'+s.description+'</small></button>').join('')+'</div><div class="cnetwork-body"><div><h4>'+ch.title+'</h4><p>Chapter '+(chapter+1)+' of '+e.chapters.length+' · '+e.title+'</p>'+ (ch.video?'<div class="cnetwork-screen"><video id="cnetworkVideo" controls playsinline preload="metadata" muted '+(ch.poster?'poster="'+ch.poster+'"':'')+' src="'+ch.video+'"></video><p id="cnetworkMediaStatus" role="status">Real expedition footage · use the video controls to watch.</p></div><small>'+ch.credit+' · <a href="'+ch.source+'" target="_blank" rel="noopener noreferrer">Source &amp; credit</a></small>':'<div id="cnetworkDemo"></div>')+'<div class="clab-toolbar"><button id="cnetworkPlay">▶ Watch / narrate</button><button id="cnetworkStop">⏸ Pause</button></div><details open><summary>Professor Discovery’s narration</summary><p>'+ch.story+'</p></details><div class="clab-toolbar"><button id="cnetworkPrevious" '+(chapter===0?'disabled':'')+'>← Previous</button><button id="cnetworkNext" '+(chapter===e.chapters.length-1?'disabled':'')+'>Next chapter →</button></div></div><aside><h4>Check your discovery</h4><p>'+ch.question+'</p><div class="cnetwork-answers">'+ch.choices.map((c,i)=>'<button data-answer="'+i+'">'+c+'</button>').join('')+'</div><p class="clab-status" id="cnetworkFeedback" role="status">'+(done(key)?'✅ Completed on this device. Practice again anytime.':'Choose an answer after watching or exploring.')+'</p><h5>Episode chapters</h5>'+e.chapters.map((c,i)=>'<button class="cnetwork-chapter" data-chapter="'+i+'" aria-current="'+(i===chapter?'step':'false')+'">'+(done('episode-'+episode+'-'+i)?'✓ ':'')+(i+1)+'. '+c.title+'</button>').join('')+'</aside></div></section>';
 document.querySelectorAll('[data-episode]').forEach(b=>b.onclick=()=>{episode=+b.dataset.episode;chapter=0;network()});document.querySelectorAll('[data-chapter]').forEach(b=>b.onclick=()=>{chapter=+b.dataset.chapter;network()});
 $('cnetworkPrevious').onclick=()=>{if(chapter>0){chapter--;network()}};$('cnetworkNext').onclick=()=>{if(chapter<e.chapters.length-1){chapter++;network()}};
 const video=$('cnetworkVideo');if(video){video.onerror=()=>{$('cnetworkMediaStatus').textContent='Footage unavailable. Read or listen to the narration and try again later.';};video.onpause=()=>stopSpeech();video.onended=()=>stopSpeech();}
 $('cnetworkPlay').onclick=()=>{if(video){video.play().catch(()=>{if($('cnetworkMediaStatus'))$('cnetworkMediaStatus').textContent='Video could not start. Try the video controls; narration is still available.';});}speak(ch.story)};
 $('cnetworkStop').onclick=()=>{if(video)video.pause();stopSpeech()};
 document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{let correct=+b.dataset.answer===ch.answer,f=$('cnetworkFeedback');if(correct){complete(key);f.textContent='✅ Excellent discovery! '+ch.why;let selected=document.querySelector('[data-chapter="'+chapter+'"]');if(!selected.textContent.startsWith('✓'))selected.textContent='✓ '+selected.textContent;speak('Excellent discovery! '+ch.why);}else{f.textContent='Not yet. Watch or explore again, then try another answer.';speak('Good effort. Look for a clue in the lesson and try again.')}});
 if(ch.demo)demonstration(ch.demo);
}
function demonstration(kind){
 const demo=$('cnetworkDemo');
 const config={pressure:{label:'Depth in meters',min:0,max:1000,initial:0,unit:' m'},density:{label:'Object density',min:20,max:180,initial:70,unit:'%'},plant:{label:'Available light',min:0,max:100,initial:30,unit:'%'}}[kind];
 demo.innerHTML='<div class="cnetwork-model" id="cnetworkModel"><div id="cnetworkObject"></div><strong id="cnetworkReading"></strong></div><label>'+config.label+' <output id="cnetworkValue"></output><input type="range" id="cnetworkSlider" min="'+config.min+'" max="'+config.max+'" value="'+config.initial+'"></label><p class="clab-note">Illustrative scientific model, not a measurement from nature.</p>';
 function update(){let v=+$('cnetworkSlider').value,o=$('cnetworkObject'),m=$('cnetworkModel'),r=$('cnetworkReading');$('cnetworkValue').textContent=v+config.unit;m.dataset.model=kind;
 if(kind==='pressure'){o.textContent='🤖';o.style.top=(8+v/1000*65)+'%';r.textContent=(1+v/10).toFixed(1)+' atm (approx.)';m.style.background='linear-gradient(#267ea6,#071c42)';}
 if(kind==='density'){o.textContent='🧊';o.style.top=(v>100?72:v===100?45:15+v/100*15)+'%';r.textContent=v<100?'FLOATS':v===100?'NEUTRAL':'SINKS';m.style.background='linear-gradient(#d9f4ff 30%,#298ac8 30%,#0b4f85)';}
 if(kind==='plant'){o.textContent='🌱';o.style.top='45%';o.style.transform='translate(-50%,-50%) scale('+(0.55+Math.min(v,75)/75*1.1)+')';r.textContent=v<15?'LOW LIGHT':v<75?'GROWTH INCREASES':'GROWTH PLATEAUS';m.style.background='linear-gradient(hsl(48 90% '+(25+v/100*63)+'%),#275b40)';}
 }
 $('cnetworkSlider').oninput=update;update();
}
global.discoveryNetwork=network;
// A route change removes the player; do not let its speech or a robot timer continue.
let hadNetwork=false;const observer=new MutationObserver(()=>{let has=!!$('championDiscoveryNetwork');if(hadNetwork&&!has)stopSpeech();hadNetwork=has;if(!$('championEngineering'))clearRobot()});
observer.observe($('discoveryPanel'),{childList:true});
})(typeof window!=='undefined'?window:globalThis);

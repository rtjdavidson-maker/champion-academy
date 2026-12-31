/* Champion Academy Piano Studio — no external audio, libraries or network requests. */
(function () {
  'use strict';
  const NAMES = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  const BLACK = new Set([1,3,6,8,10]);
  const noteName = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);
  const pitch = n => 440 * Math.pow(2, (n - 69) / 12);
  // Beginner, unornamented single-hand arrangements of the identified PD editions.
  const songs = [
    {title:'Twinkle, Twinkle, Little Star', detail:'Traditional French melody • Mozart K.265 theme',
      source:'Mozart, Variations K.265, Breitkopf & Härtel, 1878, Serie XXI, no. 6. Simplified melody in 4/4.',
      url:'https://imslp.org/wiki/12_Variations_on_%27Ah%2C_vous_dirai-je_maman%27%2C_K.265%2F300e_(Mozart%2C_Wolfgang_Amadeus)',
      bars:[[60,60,67,67],[69,69,[67,2]],[65,65,64,64],[62,62,[60,2]],
            [67,67,65,65],[64,64,[62,2]],[67,67,65,65],[64,64,[62,2]],
            [60,60,67,67],[69,69,[67,2]],[65,65,64,64],[62,62,[60,2]]]},
    {title:'Ode to Joy', detail:'Ludwig van Beethoven • Symphony No. 9, finale theme',
      source:'Beethoven, Symphony No. 9, Schott first edition, 1826, plate 2322. Opening eight measures, transposed to C, simplified rhythm.',
      url:'https://imslp.org/wiki/Symphony_No.9,_Op.125_(Beethoven,_Ludwig_van)',
      bars:[[64,64,65,67],[67,65,64,62],[60,60,62,64],[64,62,[62,2]],
            [64,64,65,67],[67,65,64,62],[60,60,62,64],[62,60,[60,2]]]},
    {title:'C Major Explorer', detail:'Warm-up • ascending and descending scale',
      source:'Basic educational scale exercise.', url:'',
      bars:[[60,62,64,65],[67,69,71,72],[72,71,69,67],[65,64,62,60]]}
  ];
  const ranges = [[21,47],[24,48],[36,60],[48,72],[60,84],[72,96],[84,108]];
  const shortcuts = ['a','w','s','e','d','f','t','g','y','h','u','j','k','o','l','p',';'];
  let cleanup = null;
  function mount(host) {
    if (cleanup) cleanup();
    host.innerHTML = '<div class="ps-studio">'+
      '<div class="ps-intro"><div><h2>🎹 Piano Studio</h2><p>Listen, follow the glowing keys, then play the song yourself.</p></div><button type="button" data-action="audio">🔊 Enable piano sound</button></div>'+
      '<div class="ps-controls"><label>Choose a song<select data-song></select></label><label>Speed <output data-bpm>80 BPM</output><input data-speed type="range" min="40" max="140" step="5" value="80"></label><label>Volume <output data-volume-label>60%</output><input data-volume type="range" min="0" max="100" value="60"></label></div>'+
      '<div class="ps-modes"><button type="button" data-action="demo">▶ Watch &amp; listen</button><button type="button" data-action="guided">🎯 Guided practice</button><button type="button" data-action="free">♫ Free play</button><button type="button" data-action="pause" disabled>Pause</button><button type="button" data-action="stop">Stop / reset</button></div>'+
      '<div class="ps-feedback"><div><strong data-status role="status">Choose a mode to begin.</strong><p data-detail></p></div><div class="ps-counter"><span data-progress-text>0 / 0 notes</span><progress data-progress max="1" value="0"></progress></div></div>'+
      '<div class="ps-scorehead"><h3>Sheet music</h3><span>Treble clef · 4/4 · right hand</span></div><div class="ps-score" data-score aria-label="Synchronized sheet music"></div>'+
      '<div class="ps-keyhead"><label>Keyboard range<select data-range></select></label><span><i class="ps-dot demo"></i> Follow the teacher <i class="ps-dot target"></i> Your turn</span></div>'+
      '<div class="ps-keyscroll" data-keyscroll><div class="ps-keyboard" data-keys role="group" aria-label="Playable piano keys"></div></div>'+
      '<p class="ps-help">Tap or click any key. On a computer, use A W S E D F T G Y H U J K O L P ; (shown on the keys). Choose a different range for lower or higher notes.</p>'+
      '<p class="ps-source" data-source></p></div>';
    const root = host.firstElementChild;
    const $ = s => root.querySelector(s);
    const songSelect=$('[data-song]'), speed=$('[data-speed]'), volume=$('[data-volume]'), range=$('[data-range]');
    const score=$('[data-score]'), keyboard=$('[data-keys]'), status=$('[data-status]'), detail=$('[data-detail]');
    const progress=$('[data-progress]'), progressText=$('[data-progress-text]'), pauseButton=$('[data-action=pause]'), enableButton=$('[data-action=audio]');
    let selected=0, rangeIndex=4, events=[], cursor=0, mode='free', timer=null, session=0, ctx=null, master=null, disposed=false;
    let misses=0, paused=false;
    const voices=new Set(), held=new Map(), keyMap=new Map(), scoreMap=new Map();
    songs.forEach((s,i)=>songSelect.add(new Option(s.title,i)));
    ranges.forEach(([a,b],i)=>range.add(new Option(noteName(a)+' – '+noteName(b),i)));
    range.value=rangeIndex;
    function active() {return !disposed && root.isConnected && !root.closest('[hidden],[data-academy-hidden]');}
    function announce(s) {status.textContent=s;}
    function unlock() {
      if(disposed) return Promise.resolve(false);
      try {
        if(!ctx) {
          const Audio=window.AudioContext||window.webkitAudioContext;
          if(!Audio) throw Error('Web Audio is not supported');
          ctx=new Audio();
          master=ctx.createGain(); master.gain.value=Number(volume.value)/100*.72;
          const compressor=ctx.createDynamicsCompressor();
          master.connect(compressor); compressor.connect(ctx.destination);
        }
        // Called synchronously from a user gesture; Safari requires it before playback.
        const ready=ctx.state==='running'?Promise.resolve():ctx.resume();
        return ready.then(()=>{if(disposed)return false; if(ctx.state!=='running')throw Error('Audio is suspended');
          enableButton.textContent='🔊 Piano sound enabled';return true;})
          .catch(()=>{if(!disposed)announce('Sound is blocked. Tap Enable piano sound and turn up device volume.');return false;});
      } catch(e) {announce('Piano audio is unavailable on this browser. You can still practice the notes.');return Promise.resolve(false);}
    }
    function sound(n,seconds=.55) {
      if(!ctx||ctx.state!=='running'||!master)return;
      if(voices.size>=24) {const old=voices.values().next().value;old.stop();}
      const now=ctx.currentTime, end=now+Math.max(.12,seconds)+.18;
      const gain=ctx.createGain(), f=pitch(n), oscillators=[];
      gain.gain.setValueAtTime(0.0001,now);
      gain.gain.linearRampToValueAtTime(.15,now+.009);
      gain.gain.exponentialRampToValueAtTime(.065,now+.09);
      gain.gain.exponentialRampToValueAtTime(.012,end-.13);
      gain.gain.exponentialRampToValueAtTime(.0001,end);
      gain.connect(master);
      // Additive struck-string synthesis: strong fundamental, rapidly decaying upper partials.
      [1,2,3,4,5].forEach((harmonic,i)=>{
        if(f*harmonic>ctx.sampleRate/2-100)return;
        const o=ctx.createOscillator(), partial=ctx.createGain();
        o.type='sine';o.frequency.value=f*harmonic*Math.sqrt(1+.00014*harmonic*harmonic);
        partial.gain.setValueAtTime([1,.42,.24,.12,.065][i],now);
        if(i)partial.gain.exponentialRampToValueAtTime(.0001,now+Math.min(seconds+.08,.44-.06*i));
        o.connect(partial);partial.connect(gain);o.start(now);o.stop(end);
        oscillators.push(o);
        o.onended=()=>{o.disconnect();partial.disconnect();};
      });
      const voice={stop(){oscillators.forEach(o=>{try{o.stop();}catch(e){}});gain.disconnect();voices.delete(voice);}};
      voices.add(voice);
      if(oscillators.length) {
        const last=oscillators[oscillators.length-1], original=last.onended;
        last.onended=()=>{original();gain.disconnect();voices.delete(voice);};
      } else voice.stop();
    }
    function stopVoices(){Array.from(voices).forEach(v=>v.stop());}
    function buildKeys(){
      keyboard.innerHTML='';keyMap.clear();held.clear();
      const [lo,hi]=ranges[rangeIndex];
      const whites=[];for(let n=lo;n<=hi;n++)if(!BLACK.has(n%12))whites.push(n);
      keyboard.style.setProperty('--white-count',whites.length);
      keyboard.style.minWidth=(whites.length*35)+'px';
      for(let n=lo;n<=hi;n++){
        const black=BLACK.has(n%12), b=document.createElement('button');
        b.type='button';b.className='ps-key '+(black?'ps-black':'ps-white');b.dataset.note=n;
        b.setAttribute('aria-label',noteName(n));
        const label=document.createElement('span');label.textContent=noteName(n);b.append(label);
        const shortcut=shortcuts[n-lo];
        if(shortcut){const hint=document.createElement('small');hint.textContent=shortcut.toUpperCase();b.append(hint);}
        if(black){const before=whites.filter(w=>w<n).length;b.style.left=(before/whites.length*100)+'%';}
        keyboard.append(b);keyMap.set(n,b);
      }
    }
    function setRange(i){rangeIndex=i;range.value=i;buildKeys();if(mode!=='free'&&cursor<events.length)mark(cursor,mode==='guided'?'target':mode==='demo'&&!paused?'demo':'');}
    function svgEl(tag,attrs={},value=''){
      const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
      Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));
      if(value)el.textContent=value;return el;
    }
    function drawScore(){
      score.innerHTML='';scoreMap.clear();events=[];
      const song=songs[selected];let ix=0;
      for(let start=0;start<song.bars.length;start+=2){
        const bars=song.bars.slice(start,start+2), svg=svgEl('svg',{viewBox:'0 0 440 116',role:'img','aria-label':'Measures '+(start+1)+' to '+(start+bars.length)});
        for(let y=20;y<=68;y+=12)svg.append(svgEl('line',{x1:8,x2:432,y1:y,y2:y,stroke:'#6a7890','stroke-width':1}));
        svg.append(svgEl('text',{x:10,y:65,'font-size':52,fill:'#182b49'},'𝄞'));
        svg.append(svgEl('text',{x:51,y:43,'font-size':19,'font-weight':'bold',fill:'#182b49'},'4'));
        svg.append(svgEl('text',{x:51,y:63,'font-size':19,'font-weight':'bold',fill:'#182b49'},'4'));
        bars.forEach((bar,bi)=>{
          const left=76+bi*178;let beats=0;
          svg.append(svgEl('text',{x:left,y:13,'font-size':10,fill:'#65758b'},String(start+bi+1)));
          bar.forEach(raw=>{
            const [n,d]=Array.isArray(raw)?raw:[raw,1], x=left+18+beats*41;
            const diatonic=[0,0,1,1,2,3,3,4,4,5,5,6];
            const steps=(Math.floor(n/12)-5)*7+diatonic[n%12];
            const y=80-steps*6, g=svgEl('g',{'data-score-note':ix,class:'ps-note'});
            g.append(svgEl('rect',{x:x-16,y:4,width:32,height:108,rx:8,class:'ps-note-bg'}));
            if(y>=80)for(let ly=80;ly<=y;ly+=12)g.append(svgEl('line',{x1:x-10,x2:x+10,y1:ly,y2:ly,stroke:'currentColor','stroke-width':1.5}));
            if(y<=8)for(let ly=8;ly>=y;ly-=12)g.append(svgEl('line',{x1:x-10,x2:x+10,y1:ly,y2:ly,stroke:'currentColor','stroke-width':1.5}));
            g.append(svgEl('ellipse',{cx:x,cy:y,rx:6.5,ry:4.5,transform:'rotate(-15 '+x+' '+y+')',class:d===2?'ps-half':'ps-quarter'}));
            const up=y>=44, sx=x+(up?6:-6);
            g.append(svgEl('line',{x1:sx,x2:sx,y1:y,y2:y+(up?-31:31),stroke:'currentColor','stroke-width':1.7}));
            g.append(svgEl('text',{x,y:105,'text-anchor':'middle','font-size':12,'font-weight':'bold',fill:'currentColor'},noteName(n)));
            svg.append(g);scoreMap.set(ix,g);events.push({n,d});ix++;beats+=d;
          });
          svg.append(svgEl('line',{x1:left+172,x2:left+172,y1:20,y2:68,stroke:'#53617a','stroke-width':1.4}));
        });score.append(svg);
      }
      const src=$('[data-source]');src.textContent=song.source+' ';
      if(song.url){const a=document.createElement('a');a.href=song.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Historical score';src.append(a);}
      detail.textContent=song.detail;
    }
    function updateProgress(){progress.max=events.length||1;progress.value=cursor;progressText.textContent=cursor+' / '+events.length+' notes';}
    function clearMarks(){
      keyMap.forEach(b=>b.classList.remove('ps-demo','ps-target'));
      scoreMap.forEach(g=>g.classList.remove('ps-current','ps-guide','ps-done'));
    }
    function mark(i,type){
      clearMarks();scoreMap.forEach((g,j)=>{if(j<i)g.classList.add('ps-done');});
      if(i>=events.length||!type)return;
      const event=events[i], g=scoreMap.get(i), k=keyMap.get(event.n);
      if(k){k.classList.add('ps-'+type);const viewport=$('[data-keyscroll]');if(k.offsetLeft<viewport.scrollLeft||k.offsetLeft+k.offsetWidth>viewport.scrollLeft+viewport.clientWidth)viewport.scrollLeft=Math.max(0,k.offsetLeft-viewport.clientWidth/3);}
      if(g){
        g.classList.add(type==='target'?'ps-guide':'ps-current');
        const box=g.getBoundingClientRect(), bounds=score.getBoundingClientRect();
        if(box.top<bounds.top||box.bottom>bounds.bottom)score.scrollTop+=box.top-bounds.top-10;
      }
    }
    function cancel(){session++;clearTimeout(timer);timer=null;paused=false;pauseButton.disabled=true;pauseButton.textContent='Pause';stopVoices();}
    function reset(newMode='free'){
      cancel();mode=newMode;cursor=0;misses=0;clearMarks();updateProgress();score.scrollTop=0;
    }
    function finish(){
      clearTimeout(timer);timer=null;paused=false;pauseButton.disabled=true;pauseButton.textContent='Pause';
      mark(cursor,'');updateProgress();
      announce(mode==='guided'?'🏆 Champion! You played every note! '+(misses?'Great persistence!':'Perfect note matching!'):'Demonstration complete! Try Guided practice.');
      mode='free';
    }
    function showTarget(){
      if(cursor>=events.length){finish();return;}
      mark(cursor,'target');announce('Your turn: play '+noteName(events[cursor].n));
    }
    function input(n){
      if(!active())return;
      const currentSession=session;
      unlock().then(ok=>{if(ok&&active()&&session===currentSession)sound(n,.48);});
      if(mode==='guided'){
        if(n===events[cursor]?.n){
          cursor++;updateProgress();showTarget();
        }else{misses++;announce('Nice try! Find '+noteName(events[cursor].n)+' — the gold key.');}
      }else if(mode==='free'){
        announce('You played '+noteName(n));
      }
    }
    function startDemo(token){
      if(!active()||session!==token||mode!=='demo'||paused)return;
      if(cursor===events.length){finish();return;}
      const event=events[cursor], duration=60/Number(speed.value)*event.d;
      mark(cursor,'demo');announce('Listen and follow: '+noteName(event.n));
      sound(event.n,duration*.86);
      timer=setTimeout(()=>{if(session!==token||!active())return;cursor++;updateProgress();startDemo(token);},duration*1000);
    }
    function beginDemo(){
      reset('demo');setRange(4);pauseButton.disabled=false;
      const token=session;announce('Starting the demonstration…');
      unlock().then(()=>{if(session===token&&active())startDemo(token);});
    }
    function pauseDemo(){
      if(mode!=='demo')return;
      if(!paused){session++;clearTimeout(timer);timer=null;stopVoices();paused=true;pauseButton.textContent='Resume';mark(cursor,'');announce('Paused. Resume to continue.');}
      else{paused=false;pauseButton.textContent='Pause';const token=++session;unlock().then(()=>{if(session===token&&active())startDemo(token);});}
    }
    function changeSong(){reset();selected=Number(songSelect.value);drawScore();updateProgress();announce('Choose Watch & listen or Guided practice.');}
    function press(b,id){
      if(held.has(id))return;held.set(id,b);b.classList.add('ps-pressed');input(Number(b.dataset.note));
    }
    function release(id){const b=held.get(id);if(!b)return;held.delete(id);if(!Array.from(held.values()).includes(b))b.classList.remove('ps-pressed');}
    function releaseAll(){Array.from(held.keys()).forEach(release);}
    keyboard.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-note]');if(!b||e.button!==0)return;e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch(err){}press(b,'p'+e.pointerId);});
    ['pointerup','pointercancel','lostpointercapture'].forEach(type=>keyboard.addEventListener(type,e=>release('p'+e.pointerId)));
    keyboard.addEventListener('click',e=>{const b=e.target.closest('[data-note]');if(b&&e.detail===0)input(Number(b.dataset.note));});
    function keydown(e){
      if(!active()||e.repeat||e.altKey||e.ctrlKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.target.isContentEditable)return;
      const i=shortcuts.indexOf(e.key.toLowerCase());if(i<0)return;
      const b=keyMap.get(ranges[rangeIndex][0]+i);if(b){e.preventDefault();press(b,'k'+e.code);}
    }
    function keyup(e){release('k'+e.code);}
    document.addEventListener('keydown',keydown);document.addEventListener('keyup',keyup);
    window.addEventListener('blur',releaseAll);
    function leave(){reset();releaseAll();announce('Choose a mode to begin.');}
    function visibility(){if(document.hidden)leave();}
    window.addEventListener('pagehide',leave);document.addEventListener('visibilitychange',visibility);
    const observer=new MutationObserver(()=>{if(!root.isConnected)dispose();else if(!active()&&(mode!=='free'||held.size||voices.size))leave();});
    observer.observe(host,{childList:true});
    observer.observe(host,{attributes:true,attributeFilter:['hidden','data-academy-hidden']});
    if(host.parentElement)observer.observe(host.parentElement,{attributes:true,attributeFilter:['hidden','data-academy-hidden']});
    function dispose(){
      if(disposed)return;disposed=true;cancel();releaseAll();observer.disconnect();
      document.removeEventListener('keydown',keydown);document.removeEventListener('keyup',keyup);
      window.removeEventListener('blur',releaseAll);window.removeEventListener('pagehide',leave);document.removeEventListener('visibilitychange',visibility);
      if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
    }
    cleanup=dispose;
    root.addEventListener('click',e=>{
      const button=e.target.closest('[data-action]');if(!button)return;
      switch(button.dataset.action){
        case 'audio':unlock().then(ok=>{if(ok&&active()&&mode==='free'){sound(60,.3);announce('Piano sound is ready!');}});break;
        case 'demo':beginDemo();break;
        case 'guided':reset('guided');setRange(4);unlock();showTarget();break;
        case 'free':reset();announce('Free play — make your own music!');unlock();break;
        case 'pause':pauseDemo();break;
        case 'stop':leave();break;
      }
    });
    songSelect.addEventListener('change',changeSong);
    speed.addEventListener('input',()=>{$('[data-bpm]').textContent=speed.value+' BPM';});
    volume.addEventListener('input',()=>{$('[data-volume-label]').textContent=volume.value+'%';if(master)master.gain.setTargetAtTime(Number(volume.value)/100*.72,ctx.currentTime,.025);});
    range.addEventListener('change',()=>{if(mode!=='free'){reset();announce('Keyboard range changed. Restart the song when ready.');}setRange(Number(range.value));});
    buildKeys();changeSong();
  }
  window.ChampionPianoStudio={mount};
  const standalone=document.getElementById('pianoStudioRoot');
  if(standalone)mount(standalone);
  // Override the old eight-tone lesson only if the new module has loaded.
  if(document.getElementById('discoveryPanel')){
    const fallback=window.championMusic;
    window.championMusic=function(){try{mount(document.getElementById('discoveryPanel'));}catch(e){console.error('Piano Studio could not open',e);if(fallback)fallback();}};
  }
})();

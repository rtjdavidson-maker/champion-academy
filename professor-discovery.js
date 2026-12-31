/* Professor Discovery 2.0 — device speech and curriculum-aware coaching.
   No external model, microphone, account, or new learner-data service. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.ProfessorDiscovery2=api;
})(typeof window==='object'?window:null,function(){
  'use strict';
  const clean=t=>String(t??'').replace(/\s+/g,' ').trim();
  const words=t=>Array.from(clean(t).matchAll(/\S+/g),m=>({text:m[0],index:m.index}));
  const LEVELS=['Foundation','Challenger','Advanced','Mastermind'];
  const MOTION=['calm','thinking','happy','encouraging','celebrate'];
  const tips={
    math:{example:'Imagine two teams keeping score. First identify the numbers, then decide which operation each action requires. Check whether your answer makes sense.',ask:'Which action increases a score?',choices:['Earning points','Losing points','Taking points away'],correct:0,why:'Earning points means adding to the score.'},
    reading:{example:'Think of a working dog learning a cue. Read the word slowly, break it into sounds, then blend the sounds together. Read the sentence again.',ask:'What helps you understand a new word?',choices:['Guess without reading','Read its sounds and context','Skip every new word'],correct:1,why:'Sounds and sentence context help you understand unfamiliar words.'},
    writing:{example:'Plan an idea aloud first. Imagine a hero helping someone: who is the hero, what happens, and how does the story end? Write one complete sentence and reread it.',ask:'What should a complete sentence express?',choices:['A complete thought','Only a capital letter','Only a random word'],correct:0,why:'A complete sentence expresses a complete thought.'},
    logic:{example:'Imagine race cars in a pattern. Notice what changes each time, then use that rule to predict the next car. Check your guess against the earlier examples.',ask:'What comes first when solving a pattern?',choices:['Choose a random answer','Look for the rule','Ignore earlier examples'],correct:1,why:'Look for the rule that connects the examples.'},
    story:{example:'Think like a detective. Look for who, what, where and why. Use clues from the story rather than guessing.',ask:'What supports a good answer about a story?',choices:['A random guess','The longest answer','Clues from the story'],correct:2,why:'Evidence from the story supports your answer.'},
    science:{example:'A scientist observes, asks a question, makes a prediction, and tests it. Compare what you observe to what you predicted.',ask:'What should a scientist use to check a prediction?',choices:['Observations and evidence','Only a guess','The loudest opinion'],correct:0,why:'Scientists use observations and evidence to check predictions.'},
    piano:{example:'A piano has higher and lower pitches. Start with a single note, watch the glowing key, then match it. Practice slowly before increasing the speed.',ask:'What is tempo?',choices:['How high a note sounds','How fast the music moves','How loud the music is'],correct:1,why:'Tempo is the speed of the music.'},
    coding:{example:'Imagine giving a robot directions. Each instruction must be clear and in the correct order. Test the steps and fix any mistakes.',ask:'What is a sequence in coding?',choices:['An ordered set of instructions','A type of speaker','A random picture'],correct:0,why:'A sequence is an ordered set of instructions.'},
    ai:{example:'A computer can learn patterns from examples. Give it varied, accurate examples, then test its predictions on new examples.',ask:'Why should we test a model on new examples?',choices:['To hide mistakes','To see whether it learned a useful pattern','To change its screen color'],correct:1,why:'New examples help us check whether a model learned a useful pattern.'},
    money:{example:'Imagine starting a small lawn-care business. Revenue is the money you receive; expenses are the money you spend. Compare both to understand your profit.',ask:'What is profit in a simple business?',choices:['Revenue minus expenses','All the money a customer has','The number of tools'],correct:0,why:'Profit is revenue minus expenses.'},
    life:{example:'Before making a choice, pause and think. What are the options? What happens after each choice? Pick a safe, kind and responsible action.',ask:'What should you do before making an important choice?',choices:['Rush without thinking','Think about the consequences','Follow a random choice'],correct:1,why:'Thinking about consequences helps you choose responsibly.'},
    general:{example:'Start with one thing you know. Look closely, ask a question, and explain what you notice. Try one small step at a time.',ask:'What is a useful learning habit?',choices:['Hide questions','Give up immediately','Ask questions and test your ideas'],correct:2,why:'Questions and testing help us learn.'}
  };
  function category(subject){
    const t=clean(subject).toLowerCase();
    if(/piano|music|rhythm/.test(t))return 'piano';
    if(/math|arithmetic|number/.test(t))return 'math';
    if(/reading|language|dictionary/.test(t))return 'reading';
    if(/writing|cursive|grammar/.test(t))return 'writing';
    if(/logic|supercar|pattern/.test(t))return 'logic';
    if(/story|detective/.test(t))return 'story';
    if(/artificial intelligence|\bai\b|machine learning/.test(t))return 'ai';
    if(/coding|program|linux|iot|engineering|robot|technology/.test(t))return 'coding';
    if(/business|finance|money|entrepreneur/.test(t))return 'money';
    if(/science|animal|aquarium|wildlife|safari|garden|space|chemistry|nature|plant|habitat/.test(t))return 'science';
    if(/life|civic|leadership/.test(t))return 'life';
    return 'general';
  }
  function recommend(records){
    const all=(Array.isArray(records)?records:[]).filter(r=>r&&typeof r.subject==='string');
    const practiced=all.filter(r=>r.attempts>=3).sort((a,b)=>a.correct/a.attempts-b.correct/b.attempts||b.attempts-a.attempts);
    if(practiced.length&&practiced[0].correct/practiced[0].attempts<.75){
      const r=practiced[0];return {index:r.index,subject:r.subject,reason:'A little more practice here may help. First attempts: '+r.correct+' of '+r.attempts+'.'};
    }
    const next=all.slice().sort((a,b)=>a.attempts-b.attempts)[0];
    return next?{index:next.index,subject:next.subject,reason:next.attempts?'Let’s keep exploring and build confidence.':'A fresh area to explore — no practice recorded yet.'}:null;
  }
  function guide(context,type){
    const c=context||{}, subject=clean(c.subject)||'your adventure', name=clean(c.name)||'Champion', k=category(subject), tip=tips[k];
    if(type==='example')return {text:tip.example,mood:'thinking'};
    if(type==='hint')return {text:c.route==='practice'&&c.hint?clean(c.hint):tip.example,mood:'encouraging'};
    if(type==='question')return {text:c.prompt?'Let’s work through this together, '+name+'. '+clean(c.prompt):'What would you like to discover, '+name+'?',mood:'thinking'};
    if(type==='explain'){
      if(c.route==='practice'){
        if(c.solved&&c.explanation)return {text:'Great work, '+name+'! '+clean(c.explanation)+' Now explain it in your own words.',mood:'happy'};
        return {text:'Let’s take one step at a time. '+(c.lesson?clean(c.lesson)+' ':'')+(c.hint?clean(c.hint):tip.example)+' Try the question when you are ready.',mood:'thinking'};
      }
      return {text:tip.example,mood:'thinking'};
    }
    const rec=recommend(c.records);
    return {text:'Hello, '+name+'! '+(c.route==='practice'?'We’re practicing '+subject+'. '+(c.level?'Your level is '+(LEVELS[c.level-1]||'your current level')+'. ':''):c.route==='world'?'Let’s explore '+subject+'. ':'Welcome to Champion Academy, where there’s a world full of discovery! ')+(rec?'A suggested next adventure: '+rec.subject+'. '+rec.reason:'Choose an adventure and we will learn together!'),mood:'happy'};
  }
  // Mouth shape heuristics, not phoneme timestamps. Speech boundary events provide
  // word timing when the device supports them; otherwise timing is estimated.
  function viseme(word,phase){
    const t=clean(word).toLowerCase().replace(/[^a-z]/g,'');
    if(!t)return 'rest';
    const i=Math.min(t.length-1,Math.floor(Math.max(0,Math.min(.99,phase))*t.length)), ch=t[i];
    if(/[bmp]/.test(ch))return 'closed';
    if(/[ouqw]/.test(ch))return 'round';
    if(/[eiy]/.test(ch))return 'wide';
    if(/[a]/.test(ch))return 'open';
    if(/[fv]/.test(ch))return 'small';
    return ['small','open','wide'][i%3];
  }
  function voiceRank(v){return (/natural|neural|premium|enhanced/i.test(v.name)?20:0)+(/^en-US$/i.test(v.lang)?8:0)+(v.default?2:0);}
  function chooseVoice(voices,saved){
    // Only voices explicitly marked local are selected for child-facing speech.
    const local=(voices||[]).filter(v=>v.localService===true&&/^en/i.test(v.lang||''));
    return local.find(v=>v.name===saved)||local.slice().sort((a,b)=>voiceRank(b)-voiceRank(a))[0]||null;
  }
  function createSpeech(env,view){
    const engine=env.speechSynthesis, U=env.SpeechSynthesisUtterance;
    const now=()=>env.performance?.now?.()??Date.now();
    let active=null,timer=null,watchdog=null,generation=0;
    const stopTimers=()=>{if(timer!==null)env.clearInterval(timer);if(watchdog!==null)env.clearTimeout(watchdog);timer=watchdog=null;};
    function end(message='Ready to speak.'){
      stopTimers();active=null;view.face('calm','rest',false);view.status(message);
    }
    function stop(message='Speech stopped.'){
      generation++;end(message);
      if(engine)try{engine.cancel();}catch(e){}
    }
    function speak(raw,options={}){
      const text=clean(raw);stop('Preparing speech…');view.transcript(text,-1);
      if(!text)return end('Nothing to read.');
      if(!engine||!U)return end('Voice is unavailable. Read the explanation on screen.');
      const voices=engine.getVoices?.()||[], voice=chooseVoice(voices,options.voice);
      if(!voice)return end('No local English voice is available. Enable or install a speech voice in device settings; captions still work.');
      const token=generation, list=words(text), mood=MOTION.includes(options.mood)?options.mood:'calm';
      const rate=Math.max(.72,Math.min(1.08,Number(options.rate)||.93));
      const utterance=new U(text);utterance.lang=voice.lang||'en-US';utterance.voice=voice;
      utterance.rate=mood==='encouraging'?Math.max(.72,rate-.07):mood==='celebrate'?Math.min(1.08,rate+.04):rate;
      utterance.pitch=mood==='celebrate'?1.12:mood==='thinking'?.98:1.06;utterance.volume=.85;
      let started=0,boundaryTime=0,boundaryIndex=-1,lastIndex=-2,wasStarted=false,notSpeakingSince=0;
      const wordMs=420/utterance.rate;
      function tick(){
        if(token!==generation||!active)return;
        const t=now();
        if(!engine.speaking&&!engine.pending){if(!notSpeakingSince)notSpeakingSince=t;if(t-notSpeakingSince>450){end('Voice ready.');return;}}else notSpeakingSince=0;
        const elapsed=Math.max(0,t-started);
        const fromBoundary=boundaryIndex>=0&&t-boundaryTime<Math.max(700,wordMs*1.8);
        const index=Math.max(0,Math.min(list.length-1,fromBoundary?boundaryIndex:boundaryIndex>=0?boundaryIndex+Math.floor((t-boundaryTime)/wordMs):Math.floor(elapsed/wordMs)));
        if(index!==lastIndex){view.transcript(text,index);lastIndex=index;}
        const phase=((fromBoundary?t-boundaryTime:elapsed)%wordMs)/wordMs;
        view.face(mood,viseme(list[index]?.text,phase),true);
      }
      utterance.onstart=()=>{if(token!==generation)return;wasStarted=true;started=now();view.status('Speaking…');view.face(mood,'open',true);view.transcript(text,0);timer=env.setInterval(tick,90);};
      utterance.onboundary=e=>{
        if(token!==generation||!wasStarted||!Number.isFinite(e.charIndex))return;
        let idx=list.findIndex((w,i)=>e.charIndex>=w.index&&(i===list.length-1||e.charIndex<list[i+1].index));
        if(idx>=0){boundaryIndex=idx;boundaryTime=now();tick();}
      };
      utterance.onend=()=>{if(token===generation){view.transcript(text,-1);end('Speech finished.');}};
      utterance.onerror=e=>{if(token===generation){end('Voice could not play. Tap Hear professor to retry.');}};
      active=utterance;
      watchdog=env.setTimeout(()=>{if(token===generation){if(!wasStarted){stop('Tap Hear professor to start audio.');}else if(active)stop('Speech stopped after a long response.');}},Math.max(15000,list.length*950+10000));
      try{engine.resume();engine.speak(utterance);}catch(e){end('Voice could not play. Captions are available.');}
    }
    return {speak,stop,isSpeaking:()=>!!active,dispose:()=>stop()};
  }
  function mount(options){
    const doc=document, env=window;
    const $=sel=>dock.querySelector(sel);
    const read=(k,otherwise)=>{try{return localStorage.getItem(k)??otherwise;}catch(e){return otherwise;}};
    const write=(k,v)=>{try{localStorage.setItem(k,String(v));}catch(e){}};
    let auto=read('academy-coach-muted','0')!=='1', rate=Number(read('academy-professor-rate','.93'))||.93;
    let voiceName=read('academy-professor-voice',''), panelOpen=false, unlocked=false, currentText='', currentMood='happy', prevRoute='', refreshTimer=null, quizAnswer=null;
    const dock=doc.createElement('aside');dock.id='pd2-dock';dock.setAttribute('aria-label','Professor Discovery 2.0');
    dock.innerHTML='<div id="pd2-panel" hidden><div class="pd2-top"><div><strong>Professor Discovery</strong><span>Learning guide</span></div><button type="button" data-pd="close" aria-label="Close professor">✕</button></div>'+
      '<div class="pd2-portrait" aria-hidden="true"><div class="pd2-art"><img src="professor-discovery-champion.webp" alt=""><div class="pd2-face" data-mood="happy" data-mouth="rest" data-speaking="false"><i class="pd2-brow left"></i><i class="pd2-brow right"></i><i class="pd2-eye left"><b></b></i><i class="pd2-eye right"><b></b></i><i class="pd2-mouth"></i></div></div></div>'+
      '<div class="pd2-context"><span data-context></span><span data-mood-label>Ready</span></div><div class="pd2-caption" data-caption aria-label="Professor transcript"></div><p class="pd2-status" data-status role="status">Tap Hear professor to hear my voice.</p>'+
      '<div class="pd2-actions"><button type="button" data-pd="hear" class="pd2-primary">🔊 Hear professor</button><button type="button" data-pd="stop">Stop voice</button><button type="button" data-pd="explain">Explain it</button><button type="button" data-pd="hint">Give me a clue</button><button type="button" data-pd="example">Another example</button><button type="button" data-pd="quiz">Quick check</button></div>'+
      '<div class="pd2-quiz" data-quiz hidden></div><div class="pd2-plan"><strong>Suggested next adventure</strong><p data-plan></p><button type="button" data-pd="next">Go to adventure</button></div>'+
      '<details class="pd2-settings"><summary>Voice &amp; coaching settings</summary><label>Local English voice<select data-voice aria-label="Professor voice"></select></label><label>Speaking pace <output data-rate-value></output><input type="range" data-rate min=".72" max="1.08" step=".03" aria-label="Speaking pace"></label><label class="pd2-check"><input type="checkbox" data-auto> Read new practice questions automatically</label><small>Voice quality depends on the device. Mouth movements follow speech events and estimated timing. Nothing new is sent to a learning server.</small></details>'+
      '<details class="pd2-daily"><summary>Word of the day &amp; motivation</summary><p data-word></p><p data-motivation></p><button data-pd="welcome" type="button">Hear daily welcome</button></details></div>'+
      '<button type="button" id="pd2-launcher" aria-controls="pd2-panel" aria-expanded="false"><span class="pd2-mini"><img src="professor-discovery-champion.webp" alt=""></span><span>Professor Discovery<small data-launch-label>Ask your learning guide</small></span></button>';
    doc.body.appendChild(dock);
    const panel=$('#pd2-panel'), caption=$('[data-caption]'), face=$('.pd2-face'), launcher=$('#pd2-launcher'), quiz=$('[data-quiz]'), select=$('[data-voice]');
    const originalStatus=doc.getElementById('audioStatus');
    const speech=createSpeech(env,{
      transcript(text,index){
        if(caption.dataset.text!==text){caption.dataset.text=text;caption.replaceChildren();words(text).forEach(w=>{let t=doc.createElement('span');t.textContent=w.text+' ';caption.append(t);});}
        Array.from(caption.children).forEach((el,i)=>el.classList.toggle('pd2-word-active',i===index));
        const active=caption.children[index];if(active&&panelOpen){const b=active.getBoundingClientRect(),p=caption.getBoundingClientRect();if(b.top<p.top||b.bottom>p.bottom)caption.scrollTop+=b.top-p.top-10;}
      },
      face(mood,mouth,speaking){face.dataset.mood=mood;face.dataset.mouth=mouth;face.dataset.speaking=String(speaking);launcher.dataset.speaking=String(speaking);$('[data-mood-label]').textContent=speaking?'Speaking':mood==='thinking'?'Thinking':mood==='celebrate'?'Well done!':mood==='encouraging'?'Keep going':'Ready';},
      status(t){$('[data-status]').textContent=t;if(originalStatus)originalStatus.textContent=t;}
    });
    function context(){try{return options.context()||{};}catch(e){return {};}}
    function setText(text,mood='happy',speak=false){
      currentText=clean(text);currentMood=mood;caption.dataset.text='';caption.textContent=currentText;caption.scrollTop=0;
      face.dataset.mood=mood;face.dataset.mouth='rest';face.dataset.speaking='false';
      if(speak)talk(currentText,mood);
    }
    function talk(text,mood='calm'){
      currentText=clean(text);currentMood=mood;
      // Keep the exact Academy wording and math verbalization used by other lessons.
      const spoken=options.spoken?options.spoken(currentText):currentText;
      speech.speak(spoken,{voice:voiceName,rate,mood});
    }
    function fillVoices(){
      const list=(env.speechSynthesis?.getVoices?.()||[]).filter(v=>v.localService===true&&/^en/i.test(v.lang||''));
      select.replaceChildren();
      list.sort((a,b)=>voiceRank(b)-voiceRank(a)).forEach(v=>{const o=doc.createElement('option');o.value=v.name;o.textContent=v.name+(v.lang?' ('+v.lang+')':'');select.append(o);});
      const preferred=chooseVoice(list,voiceName);
      if(preferred){select.value=preferred.name;voiceName=preferred.name;select.disabled=false;}
      else{const o=doc.createElement('option');o.textContent='No local English voice available';o.value='';select.append(o);select.disabled=true;}
    }
    function refresh(){
      const c=context(), rec=recommend(c.records);
      $('[data-context]').textContent=c.route==='practice'?(c.subject||'Practice')+' · '+(LEVELS[c.level-1]||'Practice'):c.route==='world'?c.subject:'Academy home';
      $('[data-plan]').textContent=rec?rec.subject+' — '+rec.reason:'Choose an adventure to build your learning history.';
      $('[data-pd=next]').disabled=!rec;
      const info=options.daily?.()||{};
      $('[data-word]').textContent=info.word?info.word+' — '+info.definition:'Curiosity — wanting to learn and discover.';
      $('[data-motivation]').textContent=info.motivation||'Every expert started as a beginner.';
      $('[data-pd=hint]').disabled=c.route!=='practice'||!!c.solved;
      return c;
    }
    function hideQuiz(){quiz.hidden=true;quiz.replaceChildren();quizAnswer=null;}
    function open(settings=false){
      panel.hidden=false;panelOpen=true;launcher.setAttribute('aria-expanded','true');
      const c=refresh();if(!currentText){const g=guide(c,'welcome');setText(g.text,g.mood);}
      if(settings){$('.pd2-settings').open=true;$('.pd2-settings').scrollIntoView({block:'nearest'});}
    }
    function close(){
      panel.hidden=true;panelOpen=false;launcher.setAttribute('aria-expanded','false');speech.stop();hideQuiz();
    }
    function action(type){
      const c=refresh();
      if(type==='hear'){unlocked=true;talk(currentText||guide(c,'welcome').text,currentMood);return;}
      if(type==='stop'){speech.stop();return;}
      if(type==='close'){close();return;}
      if(type==='welcome'){
        const info=options.daily?.()||{}, name=c.name||'Champion';
        setText('Welcome to Champion Academy, where there’s a world full of discovery! Hello, '+name+'! '+(info.word?'Our word of the day is '+info.word+'. '+info.definition+'. ':'')+(info.motivation||'Let’s discover something amazing today!'),'happy',true);
        unlocked=true;return;
      }
      if(type==='next'){let r=recommend(c.records);if(r){close();options.go?.(r.index);}return;}
      if(type==='quiz'){
        speech.stop();hideQuiz();const t=tips[category(c.subject)], question=doc.createElement('strong');question.textContent=t.ask;quiz.append(question);
        const feedback=doc.createElement('p');feedback.setAttribute('role','status');feedback.textContent='Choose your answer. This check does not change your academy score.';
        t.choices.forEach((label,i)=>{const b=doc.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>{
          if(quizAnswer===true)return;const correct=i===t.correct;quizAnswer=correct;
          feedback.textContent=correct?'Correct! '+t.why:'Good try. Think about the question and choose again.';
          setText(feedback.textContent,correct?'celebrate':'encouraging',true);
          if(correct)quiz.querySelectorAll('button').forEach(x=>x.disabled=true);
        });quiz.append(b);});quiz.append(feedback);quiz.hidden=false;unlocked=true;setText(t.ask,'thinking',true);return;
      }
      if(['explain','hint','example'].includes(type)){
        hideQuiz();unlocked=true;
        if(c.route==='practice'&&!c.solved)options.markAssisted?.();
        const g=guide(c,type);
        setText(g.text,g.mood,true);
      }
    }
    dock.addEventListener('click',e=>{const b=e.target.closest('[data-pd]');if(b)action(b.dataset.pd);});
    launcher.addEventListener('click',()=>{unlocked=true;if(panelOpen)close();else open();});
    doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&panelOpen){close();launcher.focus();}});
    select.addEventListener('change',()=>{voiceName=select.value;write('academy-professor-voice',voiceName);});
    $('[data-rate]').value=rate;$('[data-rate-value]').textContent=rate.toFixed(2)+'×';
    $('[data-rate]').addEventListener('input',e=>{rate=Number(e.target.value);$('[data-rate-value]').textContent=rate.toFixed(2)+'×';write('academy-professor-rate',rate);});
    $('[data-auto]').checked=auto;$('[data-auto]').addEventListener('change',e=>{auto=e.target.checked;write('academy-coach-muted',auto?'0':'1');if(!auto)speech.stop();});
    fillVoices();env.speechSynthesis?.addEventListener?.('voiceschanged',fillVoices);
    const initial=context();prevRoute=(initial.route||'')+'|'+(initial.subject||'');refresh();setText(guide(initial,'welcome').text,'happy');
    function routeChanged(){
      const c=context(), key=(c.route||'')+'|'+(c.subject||'');
      if(key===prevRoute)return;
      prevRoute=key;close();refresh();currentText='';const g=guide(c,'welcome');setText(g.text,g.mood);
      $('[data-launch-label]').textContent=c.route==='practice'?'Ask for help with this question':'Ask your learning guide';
    }
    function scheduleRoute(){clearTimeout(refreshTimer);refreshTimer=setTimeout(routeChanged,0);}
    const route=doc.getElementById('academyRoute'), routeTitle=doc.getElementById('academyRouteTitle');
    if(route){const obs=new MutationObserver(scheduleRoute);obs.observe(route,{attributes:true,attributeFilter:['hidden']});if(routeTitle)obs.observe(routeTitle,{childList:true,characterData:true,subtree:true});}
    function onQuestion(){
      // Route changes are applied by the Academy after its click handler.
      setTimeout(()=>{routeChanged();const c=refresh();if(c.route!=='practice')return;hideQuiz();speech.stop();const g=guide(c,'question');setText(g.text,g.mood,auto&&unlocked);$('[data-launch-label]').textContent='Ask for help with this question';},0);
    }
    function onFeedback(text,correct){
      const c=refresh();if(c.route!=='practice')return;
      currentText=clean(text);currentMood=correct?'celebrate':'encouraging';
      face.dataset.mood=currentMood;caption.dataset.text='';caption.textContent=currentText;
      $('[data-launch-label]').textContent=correct?'Great work! Keep exploring':'I can help you try again';
      // The original answer function already reads its feedback through say().
    }
    function externalSpeech(text){
      unlocked=true;const mood=/fantastic|excellent|awesome|wonderful|outstanding|you did it|way to go|unlocked|correct!/i.test(text)?'celebrate':/keep trying|try again|good practice|good try/i.test(text)?'encouraging':'thinking';
      talk(text,mood);
    }
    env.addEventListener('pagehide',()=>speech.stop());doc.addEventListener('visibilitychange',()=>{if(doc.hidden)speech.stop();});
    return {open,close,onQuestion,onFeedback,externalSpeech,stop:()=>speech.stop(),refresh};
  }
  return {mount,createSpeech,chooseVoice,viseme,category,guide,recommend,words,tips};
});

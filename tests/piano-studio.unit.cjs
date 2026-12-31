/* Dependency-free runtime tests with a minimal DOM, clock, and Web Audio double.
   Run: node tests/piano-studio.unit.cjs */
const assert = require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
class Element {
  constructor(tag='div',attrs={}){this.tagName=tag.toUpperCase();this.attrs=attrs;this.children=[];this.parentElement=null;this.listeners={};this.style={setProperty(){}};this.value=attrs.value||'';this.textContent='';this.scrollTop=0;this.scrollLeft=0;this.clientWidth=800;this.offsetLeft=0;this.offsetWidth=40;this.disabled='disabled'in attrs;}
  get dataset(){return new Proxy({}, {get:(_,k)=>this.attrs['data-'+k],set:(_,k,v)=>{this.attrs['data-'+k]=String(v);return true;}});}
  get classList(){const e=this;return {add(...v){e.attrs.class=[...new Set((e.attrs.class||'').split(' ').filter(Boolean).concat(v))].join(' ');},remove(...v){e.attrs.class=(e.attrs.class||'').split(' ').filter(x=>!v.includes(x)).join(' ');},contains(v){return (e.attrs.class||'').split(' ').includes(v);}};}
  set className(v){this.attrs.class=v;} get className(){return this.attrs.class||'';}
  get firstElementChild(){return this.children[0];} get isConnected(){return this===document||!!this.parentElement?.isConnected;}
  append(...els){for(const e of els){e.parentElement=this;this.children.push(e);}} add(e){this.append(e);}
  setAttribute(k,v){this.attrs[k]=String(v);} getAttribute(k){return this.attrs[k]??null;}
  matches(sel){return sel.split(',').some(s=>s.startsWith('.')?this.classList.contains(s.slice(1)):s.startsWith('#')?this.attrs.id===s.slice(1):s.startsWith('[')?(()=>{const [k,v]=s.slice(1,-1).split('=');return Object.hasOwn(this.attrs,k)&&(v===undefined||this.attrs[k]===v.replace(/"/g,''));})():this.tagName===s.toUpperCase());}
  closest(sel){return this.matches(sel)?this:this.parentElement?.closest(sel)||null;}
  querySelectorAll(sel){return this.children.flatMap(e=>[...(e.matches(sel)?[e]:[]),...e.querySelectorAll(sel)]);}
  querySelector(s){return this.querySelectorAll(s)[0]||null;}
  getBoundingClientRect(){return {top:0,bottom:100};}
  addEventListener(t,fn){(this.listeners[t]??=[]).push(fn);}
  removeEventListener(t,fn){this.listeners[t]=(this.listeners[t]||[]).filter(x=>x!==fn);}
  fire(t,e={}){const event={target:this,button:0,detail:1,preventDefault(){},...e};for(let el=this;el;el=el.parentElement)for(const fn of el.listeners[t]||[])fn(event);}
  set innerHTML(v){this.children.forEach(e=>e.parentElement=null);this.children=[];const stack=[this];for(const token of v.match(/<[^>]+>|[^<]+/g)||[]){if(token.startsWith('</')){stack.pop();continue;}if(!token.startsWith('<'))continue;const match=token.match(/^<([\w-]+)([\s\S]*?)>$/);if(!match)continue;const [,tag,a]=match,attrs={};for(const m of a.matchAll(/([\w-]+)(?:="([^"]*)")?/g))attrs[m[1]]=m[2]??'';const e=new Element(tag,attrs);stack.at(-1).append(e);if(!['input','br'].includes(tag))stack.push(e);}}
}
const document=new Element('document'), host=new Element('div',{id:'pianoStudioRoot'});document.append(host);
document.createElement=tag=>new Element(tag);document.createElementNS=(_,tag)=>new Element(tag);document.getElementById=id=>document.querySelector('#'+id);
const window=new Element('window');let oscillatorStarts=0, resumes=0, audioCloses=0;
class Param {setValueAtTime(v){this.value=v;}linearRampToValueAtTime(v){this.value=v;}exponentialRampToValueAtTime(v){this.value=v;}setTargetAtTime(v){this.value=v;}}
class AudioNode {constructor(){this.gain=new Param();this.frequency=new Param();}connect(){}disconnect(){}start(){oscillatorStarts++;}stop(){}}
class AudioContext {constructor(){this.state='suspended';this.currentTime=0;this.sampleRate=44100;this.destination={};}createGain(){return new AudioNode();}createDynamicsCompressor(){return new AudioNode();}createOscillator(){return new AudioNode();}resume(){resumes++;this.state='running';return Promise.resolve();}close(){audioCloses++;this.state='closed';return Promise.resolve();}}
window.AudioContext=AudioContext;const observers=[];
class MutationObserver{constructor(fn){this.fn=fn;observers.push(this);}observe(){}disconnect(){this.fn=()=>{};}}
let now=0,id=0;const timers=new Map();
function timeout(fn,ms){timers.set(++id,{fn,at:now+ms});return id;}
function advance(ms){const end=now+ms;while(true){const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;now=next[1].at;timers.delete(next[0]);next[1].fn();}now=end;}
function Option(text,value){let e=new Element('option',{value:String(value)});e.textContent=text;return e;}
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../piano-studio.js'),'utf8'),{window,document,MutationObserver,Option,console,setTimeout:timeout,clearTimeout:i=>timers.delete(i)});
const q=s=>host.querySelector(s), all=s=>host.querySelectorAll(s);
const click=s=>q(s).fire('click');const action=a=>click('[data-action='+a+']');
const change=(s,v,t='change')=>{q(s).value=String(v);q(s).fire(t);};
const key=n=>{let b=q('[data-note='+n+']');b.fire('pointerdown',{pointerId:1});b.fire('pointerup',{pointerId:1});};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 assert.equal(all('.ps-key').length,25);
 assert.equal(all('[data-score-note]').length,42);
 action('audio');await flush();assert.ok(resumes);assert.ok(oscillatorStarts>0);
 key(60);await flush();assert.match(q('[data-status]').textContent,/C4/);
 document.fire('keydown',{target:host,key:'w',code:'KeyW'});document.fire('keyup',{key:'w',code:'KeyW'});await flush();assert.match(q('[data-status]').textContent,/C♯4/);
 let notes=new Set();for(let i=0;i<7;i++){change('[data-range]',i);all('.ps-key').forEach(b=>notes.add(Number(b.dataset.note)));}assert.equal(notes.size,88);assert.equal(Math.min(...notes),21);assert.equal(Math.max(...notes),108);
 change('[data-song]',1);assert.equal(all('[data-score-note]').length,30);
 action('guided');assert.equal(q('.ps-target').dataset.note,'64');key(60);assert.match(q('[data-status]').textContent,/Nice try/);assert.equal(q('[data-progress]').value,0);
 for(let i=0;i<30;i++)key(Number(q('.ps-target').dataset.note));assert.match(q('[data-status]').textContent,/played every note/);assert.equal(q('[data-progress]').value,30);
 change('[data-speed]',140,'input');action('demo');await flush();assert.equal(q('.ps-demo').dataset.note,'64');assert.equal(all('.ps-current').length,1);
 advance(429);assert.equal(q('[data-progress]').value,1);
 action('pause');advance(3000);assert.equal(q('[data-progress]').value,1);
 action('pause');await flush();advance(429);assert.equal(q('[data-progress]').value,2);
 action('stop');assert.equal(q('[data-progress]').value,0);assert.equal(all('.ps-demo').length,0);assert.equal(timers.size,0);
 change('[data-song]',2);action('demo');await flush();advance(8000);assert.match(q('[data-status]').textContent,/Demonstration complete/);assert.equal(q('[data-progress]').value,16);
 action('demo');await flush();host.setAttribute('data-academy-hidden','');observers.forEach(o=>o.fn());assert.equal(timers.size,0);assert.equal(all('.ps-demo').length,0);
 delete host.attrs['data-academy-hidden'];window.ChampionPianoStudio.mount(host);assert.ok(audioCloses>0);assert.equal(all('.ps-key').length,25);
 console.log('PASS: 88 pitches, note input, touch pointer handling, keyboard input, synthesized audio calls, score counts, guided mistakes/completion, tempo, demo sync, pause/resume, stop, full demonstration, navigation cleanup and remount.');
})().catch(e=>{console.error(e);process.exitCode=1;});

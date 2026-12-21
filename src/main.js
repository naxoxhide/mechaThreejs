import * as THREE from 'three';
import { createStage } from './stage.js';
import { createRoom } from './room.js';
import { createAwakening } from './awakening.js';
import { createEquipment } from './equipment.js';
import { chapter } from './story.js';
import { drawPortrait } from './portrait.js';
import { createAudio } from './audio.js';
import { belting, cameraCheck, fitting, unshoe } from './recovery.js';
import './style.css';

const $=s=>document.querySelector(s);
const languages=document.querySelectorAll('.languages button');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=$('#scene');
const audio=createAudio();
const answers=[];
const factory=new URLSearchParams(location.search).get('scene')==='1';
let lang=0, paused=false, sound=true, time=0, ambient=0, index=0, ended=false;
let story=chapter, cues, crossing;
try { lang=Number(localStorage.getItem('signal.lang')==='en'); } catch {}

function save(key,value) {
  try { localStorage.setItem('signal.'+key,value); } catch { /* Private browsing */ }
}
function label(control,names,on) {
  control.title=names[lang];
  control.setAttribute('aria-label',control.title);
  control.setAttribute('aria-pressed',on);
}
function controls() {
  document.body.classList.toggle('paused',paused);
  label($('#sound'),sound?['Silenciar','Mute']:['Activar sonido','Enable sound'],sound);
  label($('#pause'),paused?['Reanudar','Resume']:['Pausar','Pause'],paused);
  audio.setActive(sound && !paused && !document.hidden && !cues[index].credits);
  $('#replies').querySelectorAll('button').forEach(b=>b.disabled=paused);
}
function reply(i,text,action) {
  const btn=document.createElement('button');
  const key=document.createElement('span');
  key.textContent=i<0?'↻':`0${i+1}`;
  key.setAttribute('aria-hidden','true');
  btn.append(key,text);
  btn.onclick=()=>{
    if(paused) return;
    if(sound) audio.reply();
    action();
    renderText();
  };
  $('#replies').append(btn);
}
function renderText() {
  const cue=cues[index];
  document.body.classList.toggle('complete',!!(cue.credits || cue.shutdown));
  document.body.classList.toggle('shutdown',!!cue.shutdown);
  const waiting=time>=cue.until;
  $('#dialogue').hidden=!!cue.silent;
  $('#dialogue').classList.toggle('readout',!!cue.readout);
  $('#dialogue').classList.toggle('credits',!!cue.credits);
  $('#dialogue').classList.toggle('radio',!!cue.radio);
  $('#replies').replaceChildren();
  if(cue.silent) {
    controls();
    return;
  }
  $('h3').textContent=ended&&!factory ? ['Fin del prólogo','End of prologue'][lang] : cue.speaker[lang];
  if(cue.whisper) $('h3').textContent+=[' · En voz baja',' · Whispering'][lang];
  $('#dialogue').classList.toggle('whisper',!!cue.whisper);
  $('.speech p').textContent=cue.text[lang];
  drawPortrait($('#portrait'),cue.speaker[0]==='Mecánica',cue.whisper,cue.radio);
  if(ended) {
    if(!factory) reply(0,['Cruzar la pasarela','Cross the walkway'][lang],()=>{ location.search='?scene=1'; });
    reply(-1,(factory ? ['Repetir la escena','Replay scene'] : ['Repetir el prólogo','Replay prologue'])[lang],()=>{
      answers.length=0;
      time=ambient=index=0;
      ended=false;
      cues=story(answers);
    });
    if(factory) reply(1,['Volver al prólogo','Back to prologue'][lang],()=>{ location.search=''; });
  } else if(waiting) {
    cue.choices.forEach(([id,...text],i)=>{
      reply(i,text[lang],()=>{
        answers.push(id);
        cues=story(answers);
        index++;
      });
    });
  }
  controls();
}
function translate() {
  document.documentElement.lang=lang?'en':'es';
  const title=(factory ? ['La pasarela','The Walkway'] : ['El despertar','The Awakening'])[lang];
  document.title='The Last Signal — '+title;
  $('h2').textContent=['Cap. ','Ch. '][lang]+(factory ? '01' : '00')+'  /  '+title;
  canvas.setAttribute('aria-label',(factory ? [
    'La mecánica cruza una fábrica inundada entre drones caídos. Al fondo parpadea un MANTIS.',
    'The mechanic crosses a flooded factory past wrecked drones. A MANTIS flickers in the distance.'
  ] : [
    'Una mecánica despierta apoyada contra una pared entre escombros. Una voz la llama por el MANTIS de su muñeca.',
    'A mechanic wakes up leaning against a damaged wall amid rubble. A voice calls her on her wrist-mounted MANTIS.'
  ])[lang]);
  languages.forEach((button,i)=>button.setAttribute('aria-pressed',lang===i));
  renderText();
}
function progress(delta) {
  const cue=cues[index];
  if(time>=cue.until) return;
  const previous=time;
  // Account for the fraction of a frame on either side of a slowed action.
  let next=time+delta;
  for(const {start,end,rate} of factory ? [] : cue.checkCamera ? [cameraCheck] : [unshoe,belting,fitting]){
    if(time>=end || next<=start) continue;
    const enter=Math.max(start,time);
    const remaining=next-enter-(end-enter)/rate;
    next=remaining>0 ? end+remaining : enter+(next-enter)*rate;
  }
  time=Math.min(next,cue.until);
  // The noise must also stop if the player mutes during the cut.
  if(cue.shutdown) audio.interference(crossing.shutdownProgress(crossing.sceneTime(time,answers)));
  if(sound){
    if(factory) audio.crossing(previous,time,crossing.sceneTime(previous,answers),crossing.sceneTime(time,answers));
    else audio.tick(previous,time);
  }
  if(time<cue.until) return;
  if(index===cues.length-1) {
    ended=true;
    if(factory) save('crossing',JSON.stringify(crossing.crossingResult(answers)));
    else save('prologue',JSON.stringify({answers}));
  } else if(!cue.choices) index++;
  renderText();
}
async function start() {
  crossing=factory ? await import('./crossing.js') : null;
  const stage=createStage(canvas,crossing?.createFraming(answers),reduced);
  const updates=[];
  if(crossing) {
    let previous=[];
    try { previous=JSON.parse(localStorage.getItem('signal.prologue'))?.answers ?? []; } catch {}
    story=choices=>crossing.crossingStory(choices,previous);
    document.body.classList.add('crossing');
    const act=crossing.createCrossing(stage);
    updates.push((t,ambient,reduced)=>act(t,ambient,reduced,answers,cues[index]));
  } else {
    const {update:room,grip,surveillance}=createRoom(stage.scene,stage.camera);
    const {locker,update:equipment}=createEquipment(stage.scene,stage.camera);
    updates.push(room,equipment,createAwakening(stage.scene,locker,grip,surveillance));
  }
  cues=story(answers);
  sound=audio.enable(0,false);
  const timer=new THREE.Timer();
  timer.connect(document);
  stage.renderer.setAnimationLoop(()=>{
    timer.update();
    if(document.hidden) return;
    if(!paused){
      const dt=Math.min(timer.getDelta(),.1);
      ambient+=dt;
      progress(dt);
    }
    updates.forEach(update=>update(time,ambient,reduced.matches,cues[index].checkCamera));
    if(factory && cues[index].reveal){
      const frameTime=crossing.sceneTime(time,answers);
      const name=frameTime<165.9 ? 'Elías' : frameTime<166.8 ? 'E. Varela' : 'ECHO';
      if($('h3').textContent!==name) $('h3').textContent=name;
    }
    stage.draw(time);
  });
  const events=new AbortController();
  document.addEventListener('visibilitychange',controls,{signal:events.signal});
  // Some browsers hold the audio clock until the first tap, click or key.
  const unlock=()=>{if(sound) audio.resume();};
  document.addEventListener('click',unlock,{signal:events.signal});
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey) return;
    unlock();
    if(/^[123]$/.test(e.key)) $('#replies').children[Number(e.key)-1]?.click();
  },{signal:events.signal});
  $('#pause').onclick=()=>{paused=!paused;controls();};
  $('#sound').onclick=()=>{
    sound=!sound && audio.enable(factory ? crossing.sceneTime(time,answers) : 0);
    controls();
  };
  languages.forEach((button,i)=>button.onclick=()=>{
    lang=i;
    save('lang',button.lang);
    translate();
  });
  $('.wave').replaceChildren();
  [3,8,14,7,18,27,12,32,22,6,15,21,10,6,3].forEach((height,i)=>{
    const bar=document.createElement('i');
    bar.style.height=height+'px';
    bar.style.animationDelay=`-${i*.37}s`;
    $('.wave').append(bar);
  });
  translate();
  if(import.meta.hot) import.meta.hot.dispose(()=>{
    events.abort();
    timer.dispose();
    audio.dispose();
    stage.dispose();
  });
}
start().catch(error=>{
  $('#error').hidden=false;
  $('#error').textContent=['No se pudo abrir la escena. Comprueba que WebGL 2 esté activo.',
    'Unable to open this scene. Check that WebGL 2 is enabled.'][lang];
  throw error;
});

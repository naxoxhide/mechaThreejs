import { belting, callTimes, lockerPull, release, unshoe } from './recovery.js';
import { dryClicks, shots } from './encounter.js';

export function createAudio() {
  let context, master, bed, hiss;
  function tone(freq, level, duration=0, delay=0,output=master) {
    // Never queue missed effects on a clock held at zero by autoplay policy.
    if (!context || (duration && context.state!=='running')) return;
    const osc=context.createOscillator();
    const gain=context.createGain();
    const now=context.currentTime+delay;
    osc.frequency.value=freq;
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(level,now+(duration?.017:.65));
    osc.connect(gain).connect(output);
    osc.start(now);
    if(duration){
      gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
      osc.stop(now+duration);
    }
  }
  function resume() {
    if(context?.state==='suspended' || context?.state==='interrupted'){
      context.resume().catch(()=>{}); // A later user gesture can retry.
    }
  }
  function enable(sceneTime=0,notify=true) {
    if(!context) {
      try { context=new AudioContext(); } catch { return false; }
      master=context.createGain();
      master.gain.value=0;
      master.connect(context.destination);
      bed=context.createGain();
      bed.connect(master);
      const startBed=()=>{
        if(context.state!=='running') return;
        context.removeEventListener('statechange',startBed);
        for(const hz of [73.4,110,110.22,146.83]) tone(hz,.018,0,0,bed);
      };
      context.addEventListener('statechange',startBed);
      startBed();
    }
    bed.gain.setTargetAtTime(ambience(sceneTime),context.currentTime,.02);
    resume();
    if(notify){
      tone(659,.043,.24);
      tone(880,.029,.31,.12);
    }
    return true;
  }
  function setActive(active) {
    if(context) master.gain.setTargetAtTime(active?1:0,context.currentTime,.035);
  }
  function ambience(t){
    return t>=242 || (t>=77 && t<170) ? .09 : 1;
  }
  function interference(progress){
    if(context?.state!=='running') return;
    if(progress>=.7){
      bed.gain.setTargetAtTime(0,context.currentTime,.02);
      if(hiss){
        hiss.gain.gain.setTargetAtTime(0,context.currentTime,.01);
        hiss.source.stop(context.currentTime+.06);
        hiss=null;
      }
      return;
    }
    if(!hiss){
      const source=context.createBufferSource(),gain=context.createGain();
      const buffer=context.createBuffer(1,8192,16000);
      const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      source.buffer=buffer;
      source.loop=true;
      gain.gain.value=0;
      source.connect(gain).connect(master);
      source.start();
      hiss={source,gain};
    }
    const level=.036*Math.min(1,progress*5,(.7-progress)*10);
    hiss.gain.gain.setTargetAtTime(level,context.currentTime,.018);
  }
  function tick(from,to) {
    if(!context || to===from) return;
    for(const turn of [0,1]) {
      const landing=unshoe.start+(turn+unshoe.landing)*unshoe.turn;
      if(from<landing && to>=landing) {
        tone(119-turn*9,.027,.09);
        tone(68,.016,.12,.02);
      }
    }
    if(from<belting.clasp && to>=belting.clasp) {
      tone(980,.028,.055);
      tone(362,.039,.094,.035);
    }
    if(from<release.catch && to>=release.catch) {
      tone(141,.052,.19);
      tone(226,.026,.16,.07);
    }
    if(from<lockerPull && to>=lockerPull || from<release.unlock && to>=release.unlock) {
      tone(63,.09,1.1);
      tone(98,.061,.54,.09);
    }
    if(from<release.open && to>=release.open) tone(74,.08,.36);
    if (callTimes.some(t=>from<t && to>=t)) {
      tone(740,.027,.19);
      tone(988,.022,.24,.18);
    }
  }
  function crossing(from,to,start,end){
    if(!context) return;
    const hit=t=>start<t && end>=t;
    if(hit(77) || hit(170) || hit(242) || from===0){
      bed.gain.setTargetAtTime(ambience(end),context.currentTime,.4);
    }
    for(const [first,count,beat] of [[3.78,6,.48],[19.08,4,.48],[39.52,8,.52],[45.18,2,.47],
      [58.44,2,.48],[66.5,12,.5],[185.29,5,.255],[236.49,4,.32],[240.55,3,.38]]){
      for(let i=0;i<count;i++) if(hit(first+i*beat)){
        tone(i%2 ? 114 : 98,.043,.17);
        tone(i%2 ? 480 : 396,.011,.09,.02);
      }
    }
    for(const t of [7.8,12.5,17.3,79,87.4,103,118,134,154.3,168.3,179.7]){
      if(hit(t)){tone(871,.013,.16);tone(1154,.008,.11,.06);}
    }
    for(const t of [19,20,21,22,23,24,171,173,175,177,179,181,183]){
      if(hit(t)){
        const pitch=t<25 ? 82+(t<22?1:-1)*7 : 88+(t-171)*2;
        tone(pitch,.047,1.3);
        tone(pitch*2.05,.018,1.1);
      }
    }
    for(const t of [77,110.5,129,166.8,197,223]){
      if(hit(t)){tone(740,.032,.14);tone(t===197 ? 196 : 988,.024,.28,.14);}
    }
    if(hit(178)){
      tone(89,.074,.5);
      for(let i=0;i<18;i++) tone(830+(i*757)%3420,.012,.18+(i%4)*.1,i*.032);
    }
    if(hit(182.4) || hit(183.42)) tone(460,.023,.29);
    if(hit(184.34)){tone(980,.028,.1);tone(980,.026,.1,.13);}
    const picked=t=>start===185 && end===185 && from<185+t && to>=185+t;
    if(picked(1.06)) tone(379,.044,.12);
    for(const t of dryClicks){
      if(picked(t)){
        tone(641,.052,.062);tone(142,.046,.17,.045);
      }
    }
    for(const {at,pickup} of shots){
      const fire=pickup ? picked : hit;
      if(fire(at-.34)) tone(316,.032,.22);
      if(fire(at)){tone(1520,.038,.12);tone(530,.041,.21,.05);tone(64,.094,.63,.11);}
    }
    for(const t of [219.5,235.8,241.2]){
      if(hit(t)){tone(104,.062,.28);tone(68,.075,1.12,.07);}
    }
    if(hit(242.4)) tone(49,.11,1);
  }
  return {enable,resume,setActive,tick,crossing,interference,reply:()=>tone(523,.038,.28),dispose:()=>context?.close()};
}

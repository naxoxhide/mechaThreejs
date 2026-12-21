import * as THREE from 'three';
import { buildGirl } from './awakening.js';
import { clearPouch, createBelt, reach } from './dressing.js';
import { createWalk } from './walk.js';
import { createFactory } from './factory.js';
import { sceneTime, armed, attack, signalLost, shutdownProgress } from './crossing-story.js';
import { createEscape, lookout } from './escape.js';
import { pickupPose, shots as volley } from './encounter.js';

export { crossingStory, crossingResult, sceneTime, shutdownProgress } from './crossing-story.js';

const {smoothstep,lerp}=THREE.MathUtils;
// Orthographic keyframes [arrival, duration, right, up, height, minimum width].
// All moves preserve the projection axes used to sort the factory splats.
export function createFraming(answers){
  const shots=[
    [12,7,-3.32,-2.01,7.7,6.1],
    [21,3,-8.1,3.25,6.9,6],
    [25,3,-5.78,3.6,7.65,6.2],
    [31,5,-3.65,-.62,7.5,6.8],
    [46,8,-.32,.44,6.76,8.2],
    [49.6,3.5,.16,-.35,3.54,3.49],
    [53.7,3.9,.26,-.4,3.08,3.13],
    [60,4,.09,.14,5.12,5.8],
    [65.5,3.5,1.3,1.19,7.16,8.7],
    [73.5,7,5.12,2.42,5.77,5.48],
    [80,5.5,5.55,2.01,3.57,3.54],
    [85,3,5.89,1.96,2.87,3.32],
    [92,5,5.55,2.01,3.63,3.46],
    [108,9,5.65,1.94,3.18,3.6],
    [116,5,5.51,1.98,3.94,3.6],
    [132,9,5.24,2.1,3.34,3.25],
    [154,13,5.66,1.93,3.71,3.5],
    [167.5,6,5.38,1.69,4.4,4.04],
    [175.9,3.5,-1.45,6.54,5.9,6.9],
    [181.6,3.7,1.58,4.25,8.55,10.85],
    [184.8,3,3.88,2.45,6.15,6.5],
    [190,3.6,4.4,3.01,5.75,5.17],
    [198,5,4.55,2.92,4.5,4.05],
    [209,5,3.76,3,6.05,6.32],
    [218,5,4.73,2.94,3.92,3.98],
    [226,6,4.5,2.94,4.83,4.2],
    [234,5,3.91,2.91,6.46,6.62],
    [239,3,5.18,2.81,5.3,5.12],
    [245.5,3.4,6.25,1.96,3.75,3.05]
  ];
  function shot(time,aspect,reduced) {
    const t=sceneTime(time,answers);
    const narrow=1-smoothstep(aspect,.66,1.42);
    let height=Math.max(14.25,lerp(18.6,15.5,narrow)/aspect);
    let x=-.55*narrow,y=lerp(-.62,.18,narrow);
    function move(a,b,h,w,u){
      x=lerp(x,a,u);
      y=lerp(y,b,u);
      height=lerp(height,Math.max(h,w/aspect),u);
    }
    for(const [at,duration,a,b,h,w] of shots){
      if(t<at-duration) break;
      move(a,b,h,w,reduced ? Number(t>=at-duration*.5) : smoothstep(t,at-duration,at));
    }
    if(armed(answers) && t===attack){
      const u=pickupPose(time-attack);
      move(4.83,2.16,4.18,4.62,reduced ? Number(u>.5 && u<2.4) :
        smoothstep(u,0,1.1)-smoothstep(u,1.83,3.18));
      move(3.35,2.77,4.51,5.07,reduced ? Number(u>=2.4 && u<13) :
        smoothstep(u,1.83,3.18)-smoothstep(u,11.8,14.45));
    }
    if(aspect>1.85) y-=.33*smoothstep(t,35,42);
    // Keep both wrists clear of the three-answer panel on short phones.
    if(narrow) y-=narrow*(smoothstep(t,160,164)-smoothstep(t,168,170))*height*.135;
    const loss=shutdownProgress(t);
    const brightness=(1-.78*smoothstep(t,243,251)-.08*smoothstep(t,262.8,signalLost))*(1-smoothstep(loss,0,.78));
    return {height,x,y,brightness,loss:reduced ? 0 : loss};
  }
  return {eye:new THREE.Vector3(11,8.5,9).setLength(32),shot};
}

function route() {
  const steps=[];
  let side=-1;
  const foot=(x,z,yaw=Math.PI)=>({x,z,yaw});
  let feet={1:foot(-.125,7.72),'-1':foot(.125,7.89)};
  function stride(start,end,target){
    const next={...feet,[side]:target};
    steps.push({start,end,from:feet,to:next,side,lift:.115});
    feet=next;
    side=-side;
  }
  function span(start,z,length,count,beat) {
    for(let i=0;i<count;i++){
      const mark=z-length*Math.min(1,(i+1)/(count-1));
      stride(start+beat*i,start+beat*(i+1),foot(-side*.112,mark));
    }
  }
  span(3.3,7.72,2.81,6,.48);
  span(18.6,4.91,1.16,4,.48);
  span(39,3.75,3.44,8,.52);
  stride(44.7,45.18,foot(.387,.66,1.32));
  stride(45.18,45.65,foot(.483,.25,1.79));
  stride(58,58.44,foot(.112,.31));
  stride(58.44,58.92,foot(-.112,.31));
  span(66,.31,5.48,12,.5);
  stride(72,72.55,foot(.31,-5.47,2.44));
  stride(72.55,73.1,foot(.086,-5.63,2.42));
  stride(78.2,78.7,foot(.13,-5.23,2.44));
  stride(78.7,79.2,foot(-.08,-5.37,2.42));
  stride(79.5,79.93,foot(.48,-5.66,2.33));
  stride(79.93,80.36,foot(.27,-5.95,2.36));
  stride(80.36,80.8,foot(.81,-6.21,2.36));
  stride(80.8,81.2,foot(.58,-6.43,2.36));
  stride(84.7,85.1,foot(.57,-5.8,2.44));
  stride(85.1,85.5,foot(.14,-5.89,2.42));
  stride(85.5,85.9,foot(.31,-5.47,2.44));
  stride(85.9,86.3,foot(.086,-5.63,2.42));
  // Step back to face the window, then cross to the right-hand release.
  stride(179,179.5,lookout[-1]);
  stride(179.5,180,lookout[1]);
  stride(185.04,185.29,foot(.23,-5.76,3.99));
  stride(185.29,185.54,foot(-.31,-6.02,3.75));
  stride(185.54,185.8,foot(-.19,-6.37,3.14));
  stride(185.8,186.06,foot(-.49,-6.19,2.79));
  stride(186.06,186.31,foot(-.26,-6.13,2.83));
  stride(236.16,236.49,foot(-.99,-6.48,4.12));
  stride(236.49,236.81,foot(-1.14,-6.88,3.65));
  stride(236.81,237.13,foot(-1.64,-7.23,3.28));
  stride(237.13,237.45,foot(-1.43,-7.48,3.18));
  stride(240.18,240.55,foot(-1.63,-8.02,3.17));
  stride(240.55,240.93,foot(-1.36,-8.34,3.14));
  stride(240.93,241.31,foot(-1.58,-8.52,3.14));
  return steps;
}

export function createCrossing(stage) {
  const factory=createFactory(stage);
  const root=new THREE.Group();
  stage.scene.add(root);
  const girl=buildGirl(root);
  createBelt(root,girl)(30);
  for(const leg of Object.values(girl.legs)){
    leg.boot.visible=leg.pant.visible=leg.shinO.visible=true;
    leg.sock.visible=leg.shin.visible=leg.sneaker.visible=false;
  }
  root.traverse(m=>{if(m.isMesh) m.castShadow=m.receiveShadow=true;});
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,16),new THREE.MeshBasicMaterial({
    color:0x0b110d,transparent:true,opacity:.51,depthWrite:false
  }));
  shadow.rotation.x=-Math.PI/2;
  shadow.scale.set(.36,.231,1);
  root.add(shadow);
  const walk=createWalk(girl,route());
  const escape=createEscape(girl,factory.gun,factory.drone,factory.gate);
  return (time,ambient,reduced,answers,cue)=>{
    const t=sceneTime(time,answers);
    const phase=(a,b)=>smoothstep(t,a,b);
    const hold=(a,b,c,d)=>phase(a,b)-phase(c,d);
    const inspect=hold(45.61,47.28,55.92,57.87);
    const trace=hold(47.38,48.68,53.12,54.56);
    const study=hold(48.7,50.73,52.25,53.8);
    const glanceDown=hold(43,44.66,57.67,59.36),fish=hold(5.8,7.2,18,20);
    const window=hold(20,22,33,36),look=hold(171,174,178,180);
    const tag=hold(81,82.2,84,84.7),turn=hold(238,239,240,241);
    const recognize=hold(71,73.6,177,179);
    const stoop=hold(79.8,81,179,180);
    const hand=answers[1]==='hand' ? hold(93.2,95.8,103.5,105.5) : 0;
    const wrist=hold(86,87.1,90,91)+hold(109,110.5,116,118)+hold(125,128,135,137)
      +hold(154,156,159,160)+hold(193,194,201,203);
    const pulse=(cue.radio || cue.readout || (t>=64 && t<66)) ? (reduced ? .6 : .68+.32*Math.sin(ambient*8)) : 0;
    const breath=reduced ? 0 : Math.sin(ambient*1.92)*.012;
    const elapsed=armed(answers) ? time-attack : -1;
    const pickup=pickupPose(elapsed);
    factory.update(t,ambient,reduced,pulse,elapsed);
    const tense=hold(182,184.4,185,185.33)*(1-smoothstep(pickup,0,.4));
    const dash=hold(185,185.31,186.3,186.86)+hold(236,236.38,237.58,238.1)+hold(240,240.38,241.56,242.52);
    const rush=hold(185.34,186.29,235.91,236.39);
    let dodge=0;
    for(const shot of volley){
      if(shot.alreadyLow) continue;
      const dt=(shot.pickup ? elapsed : t)-shot.at;
      dodge=Math.max(dodge,smoothstep(dt,-.36,-.028)-smoothstep(dt,.17,.81));
    }
    const flinch=hold(177.4,178.2,179.2,180)+dodge*(1-.48*dash);
    const tool=hold(214.13,215.12,219.32,220.18);
    const strain=(hold(215.48,215.67,216.14,216.35)+hold(216.87,217.06,217.63,217.83))
      *(reduced ? 0 : Math.sin((t-215.48)*9.6));
    const recoil=hold(235.24,235.76,235.91,236.22);
    const listen=hold(101,103,106,108)+hold(117,119,123,125)+hold(138,141,145,147)+hold(149,151,153,155);
    const nod=reduced ? 0 : .15*listen;
    const pose={balance:.48*dodge,turnBelt:0,
      crouch:.39*stoop+.16*tag+.354*flinch+.162*tool+.574*inspect+.062*tense+.134*dash+.065*rush+.13*recoil,
      pivot:t>=179 && t<186,rotZ:.071*inspect-.18*dodge+.042*strain,aLsx:.07,aRsx:.07};
    if(pickup>=0 && pickup<14.19) escape.stance(pickup,pose,reduced);
    else walk(Math.min(t,241.31),pose,reduced);
    shadow.position.set(girl.g.position.x,.029,girl.g.position.z);
    girl.spine.rotation.x=.065+.18*fish+.745*inspect+.09*study+.39*stoop+.45*tag+.47*flinch+.21*tool+breath-.5*nod;
    girl.spine.rotation.y=-.15*recognize+.18*wrist+.42*window+.63*look-1.14*turn-.29*fish+.23*tag;
    girl.spine.rotation.x+=.25*dash+.071*rush+.045*strain+.19*recoil-.13*tool;
    girl.spine.rotation.y+=.16*dodge-.075*strain+.13*tool;
    girl.neck.rotation.set(.18+.47*fish+.48*glanceDown-.29*inspect+.26*recognize-.26*stoop+.44*wrist+breath-.47*window-.42*look+.36*hand-nod,
      -.75*(glanceDown-inspect)-.16*inspect+.13*recognize+.16*wrist+.97*window-.63*fish+.95*look-1.09*turn-.35*hand,.09*recognize+nod*.45-.13*study);
    girl.neck.rotation.x-=.29*tense+.28*dash+.19*dodge+.14*rush;
    girl.neck.rotation.y+=.56*hold(186.62,187.16,187.89,188.4)+.67*hold(208.6,208.99,209.42,209.96);
    for(const s of [-1,1]){
      const {sh,el}=girl.arms[s];
      const glance=s>0 ? wrist : 0;
      const swing=(s>0 ? pose.aLsx : pose.aRsx)-.07;
      sh.rotation.set(.07+swing*(1+.68*dash)-.61*stoop-.29*glance-.21*tense-.26*dodge+.23*dash,
        0,s*(.13+.17*stoop-.15*glance+.14*tense+.13*dodge));
      el.rotation.set(-.28-.24*stoop-1.04*glance-.71*dash-.51*tense-.68*dodge-.28*rush,-.78*glance,0,'YXZ');
      if(s>0) el.rotateY(-.52*glance);
      const leg=girl.legs[s];
      leg.shaft.quaternion.copy(leg.ankle.quaternion).invert();
    }
    clearPouch(girl.arms[-1]);
    girl.arms[1].sh.rotation.z+=.19*smoothstep(pickup,13.52,14.2);
    if(inspect){
      reach(girl,1,girl.legs[1].hip.localToWorld(new THREE.Vector3(.06,-.32,.08)),inspect,.75);
      // Trace the actual melted rim, then pull back to expose the hole.
      const arc=phase(49.2,51.55)*2.22+.46;
      const rim=new THREE.Vector3(.076*Math.cos(arc),.076*Math.sin(arc),.048);
      const rest=girl.legs[-1].hip.localToWorld(new THREE.Vector3(-.062,-.34,.081));
      reach(girl,-1,rest.lerp(factory.scar.localToWorld(rim),trace),inspect,.55);
    }
    if(tag) reach(girl,-1,factory.bib.localToWorld(new THREE.Vector3(reduced ? 0 : .065*Math.sin(t*5),0,.06)),tag);
    escape.pose(t,pickup,reduced);
    girl.wristDot.emissiveIntensity=.7+2.4*pulse;
    girl.beacon.intensity=.039*pulse;
  };
}

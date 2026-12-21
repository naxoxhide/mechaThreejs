import * as THREE from 'three';
import { reach } from './dressing.js';
import { createWalk } from './walk.js';
import { enamel } from './palette.js';

const {smoothstep,lerp}=THREE.MathUtils;
const point=(parent,x,y,z)=>parent.localToWorld(new THREE.Vector3(x,y,z));

export const lookout={1:{x:.11,z:-5.49,yaw:5.16},'-1':{x:.33,z:-5.81,yaw:4.74}};

// The detour begins and ends at the same pair of foot marks. Both branches
// can then use the same dash and the same hand contacts at the gate.
function pickupSteps(){
  let feet=lookout;
  function step(side,start,end,target,lift=.085){
    const from=feet;
    feet={...feet,[side]:target};
    return {side,start,end,from,to:feet,lift};
  }
  return [
    step(1,.04,.3,{x:.11,z:-5.63,yaw:3.73},.034),
    step(-1,.3,.64,{x:.606,z:-5.7,yaw:2.3}),
    step(1,.64,.97,{x:.316,z:-6.06,yaw:2.56}),
    step(-1,1.88,2.16,{x:.59,z:-5.76,yaw:3.71},.045),
    step(1,2.16,2.51,lookout[1]),
    step(-1,2.51,2.84,{x:.45,z:-5.95,yaw:4.81}),
    step(-1,13.7,14.19,lookout[-1])
  ];
}

export function createEscape(girl,gun,drone,gate){
  const pivot=createWalk(girl,pickupSteps());
  const floor=gun.position.clone(),rest=gun.quaternion.clone();
  const grip=new THREE.Vector3(.108,0,.126);
  const handle=gun.localToWorld(grip.clone());
  const holster=new THREE.Object3D();
  girl.spine.add(holster);
  holster.position.set(.219,.094,-.028);
  holster.rotation.set(0,-Math.PI/2,Math.PI/2,'YXZ');
  const sight=new THREE.Quaternion(),angles=new THREE.Euler();
  const rotation=new THREE.Quaternion();
  const palm=side=>point(girl.arms[side].el,0,-.313,0);
  const {driver,pouch}=girl;
  const dock=driver.position.clone();
  const tipLength=.15;
  const bit=new THREE.Mesh(new THREE.BoxGeometry(.015,.1,.015),new THREE.MeshLambertMaterial({color:enamel.ivory}));
  bit.position.y=.05-tipLength;
  driver.add(bit);
  const working=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,Math.PI,0));
  function stance(u,pose,reduced){
    const hold=(a,b,c,d)=>smoothstep(u,a,b)-smoothstep(u,c,d);
    const lower=hold(.42,1.24,1.56,2.47);
    const aim=hold(2.21,2.86,11.65,13.05);
    const transfer=hold(.23,.42,.54,.94);
    pose.crouch+=.64*lower+.09*aim+.065*transfer;
    pose.balance+=.48*transfer+.28*lower;
    pose.rotZ-=.085*lower;
    pivot(u,pose,reduced);
  }
  function pistol(u,reduced){
    if(u<=1.46){
      gun.position.copy(floor);
      gun.quaternion.copy(rest);
    }
    if(u<0) return;
    if(u>=14.21){
      holster.getWorldQuaternion(gun.quaternion);
      holster.getWorldPosition(gun.position).sub(grip.clone().applyQuaternion(gun.quaternion));
      return;
    }
    const phase=(a,b)=>smoothstep(u,a,b);
    const hold=(a,b,c,d)=>phase(a,b)-phase(c,d);
    const bend=hold(.49,1.22,1.54,2.32);
    const aim=hold(2.26,3.05,7.73,8.59);
    const check=hold(3.93,4.68,6,6.77);
    const pull=reduced ? 0 : hold(3.39,3.51,3.53,3.76)+hold(6.94,7.1,7.13,7.42);
    const glance=hold(0,.28,.61,.96);
    const turn=hold(1.64,2.02,2.25,2.72);
    const stow=phase(12.16,13.56), release=phase(13.56,14.21);
    girl.spine.rotation.x+=1.02*bend+.105*aim+.014*pull;
    girl.spine.rotation.y+=-.31*glance+.39*turn+.15*aim;
    girl.neck.rotation.x+=.44*glance-.21*bend-.39*aim+.56*check+.36*hold(8,8.7,11,12);
    girl.neck.rotation.y+=-.69*glance+.7*turn+.035*aim;
    girl.neck.rotation.z-=.11*aim;

    // Brace the free hand on the leading thigh while the hips are low.
    const brace=hold(.48,1,1.6,2.11);
    if(brace) reach(girl,-1,point(girl.legs[-1].hip,-.076,-.31,.079),brace,.85);

    // Close on the stationary grip, draw it in before turning, then extend.
    const lift=phase(1.46,1.99);
    const waist=holster.getWorldPosition(new THREE.Vector3());
    const draw=hold(1.46,1.91,2.08,2.53);
    const target=handle.clone().lerp(point(girl.spine,.24,.24,.36+.17*draw),lift);
    target.lerp(point(girl.spine,.067,.47-.135*check,.541+.029*pull-.174*check),aim);
    target.lerp(point(girl.spine,.21,.21,.29),phase(11.4,12.5)).lerp(waist,stow);
    reach(girl,1,target,phase(.59,1.27)*(1-release),.77);
    if(u<=1.46) return;
    const hand=palm(1).lerp(waist,release);
    const {x,y,z}=drone.position.clone().sub(hand);
    const yaw=Math.atan2(z,-x);
    const pitch=Math.atan2(y-grip.z,Math.hypot(x,z));
    // Local -X is the bore and +Z points down the grip. No recoil on an empty cell.
    angles.set(Math.PI/2-.49*check,lerp(.775,yaw,aim),
      lerp(.69,-pitch,aim)+.21*check+.54*draw,'YZX');
    gun.quaternion.copy(rest).slerp(sight.setFromEuler(angles),phase(1.6,2.08))
      .slerp(holster.getWorldQuaternion(rotation),stow);
    gun.position.copy(hand).sub(grip.clone().applyQuaternion(gun.quaternion));
    const support=hold(2.12,2.86,7.77,8.53);
    if(support) reach(girl,-1,point(gun,.083,-.062,.149),support,.67);
  }
  function panel(t,reduced){
    const phase=(a,b)=>smoothstep(t,a,b);
    const hold=(a,b,c,d)=>phase(a,b)-phase(c,d);
    const carrying=t>=214.46 && t<218.83;
    const parent=carrying ? gun.parent : pouch;
    if(driver.parent!==parent) parent.add(driver);
    if(!carrying){
      driver.position.copy(dock);
      driver.scale.setScalar(1);
      driver.quaternion.identity();
    }
    if(t>214.1 && t<219.2){
      // Lift clear of the pouch before pitching the shaft toward the cover.
      // Back out along the screw axis before moving across or down.
      const lift=hold(214.46,214.77,218.52,218.83);
      const out=hold(214.76,214.92,218.37,218.53);
      const align=hold(214.9,215.28,218.06,218.39);
      const seat=hold(215.28,215.48,216.35,216.53)+hold(216.69,216.87,217.83,218.06);
      const twist=reduced ? 0 : seat*Math.sin((t-215.48)*13.6);
      const target=point(pouch,dock.x-.19*out,dock.y+.137*lift,dock.z);
      const screw=point(gate.screws[0],0,0,.005).lerp(point(gate.screws[1],0,0,.005),phase(216.53,216.69));
      screw.z+=tipLength*girl.g.scale.x+.082*(1-seat);
      target.lerp(screw,align);
      target.x+=.135*Math.sin(Math.PI*align);
      // Let the elbow fold closer while lifting the bit straight out of its slot.
      reach(girl,-1,target,hold(214.1,214.46,218.83,219.2),.86,.155);
      girl.arms[-1].el.rotateY(.42*twist);
      if(carrying){
        driver.position.copy(palm(-1));
        driver.scale.copy(girl.g.scale);
        pouch.getWorldQuaternion(driver.quaternion).slerp(working,align);
        driver.rotateY(1.2*twist);
      }
    }
    if(t>229 && t<236.14){
      const lever=point(gate.grip,0,0,.85);
      reach(girl,-1,lever,phase(229,229.67)-phase(235.86,236.14),.84);
    }
  }
  return {
    stance,
    pose(t,u,reduced){
      pistol(u,reduced);
      panel(t,reduced);
    }
  };
}

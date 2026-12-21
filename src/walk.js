import * as THREE from 'three';
import { bootStart, fallenBeam, partition, unshoe } from './recovery.js';

export const ankleOffset = .446;
const {sin,cos,PI} = Math;
const {lerp,smoothstep} = THREE.MathUtils;

function byWall(lateral,forward) {
  const {x,z,yaw} = partition;
  return { x:x+lateral*cos(yaw)+forward*sin(yaw),
    z:z-lateral*sin(yaw)+forward*cos(yaw), yaw };
}

function footsteps() {
  const steps = [];
  let feet = {1:byWall(.16,.82), '-1':byWall(-.19,1.26)};
  function place(start,end,side,target,lift,pivot=false) {
    const next = {...feet,[side]:target};
    steps.push({start,end,side,from:feet,to:next,lift,pivot});
    feet = next;
  }
  place(8.04,8.94,-1,byWall(-.16,.72),.034);
  const edge=fallenBeam.z;
  place(10.72,11.28,-1,byWall(-.14,edge-.45),.105);
  place(11.31,11.96,1,byWall(.14,edge-.46),.13);
  place(12.06,12.94,-1,byWall(-.14,edge+.37),.34);
  place(13.01,13.83,1,byWall(.14,edge+.37),.34);

  // Each row specifies the next ankle contact, not a moving root target.
  function walk(start,end,side,marks) {
    const beat=(end-start)/marks.length;
    marks.forEach(([x,z,yaw],i)=>{
      place(start+i*beat,start+(i+1)*beat,side,{x,z,yaw},.12);
      side=-side;
    });
  }
  walk(13.87,14.62,-1,[[-3.17,-1.29,1.08]]);
  // Step around the planted foot, then return to the original mark.
  const mark=feet[-1];
  place(15.13,15.38,-1,{x:-3.52,z:-1.66,yaw:-1.64},.087,true);
  place(15.75,15.99,-1,mark,.096,true);
  walk(16,19.89,1,[
    [-2.81,-1.51,1.54],[-2.35,-1.33,1.69],[-2.05,-1.66,1.83],[-1.56,-1.56,2],
    [-1.33,-1.96,2.14],[-.85,-1.96,2.22],[-.58,-2.37,2.47],[-.22,-2.52,2.48],
    [-.43,-2.69,2.48]
  ]);
  // Stand to the left of the swing, then step in to reach the shelves.
  walk(21.84,22.79,-1,[[.207,-2.61,2.71],[-.023,-2.74,2.71]]);
  // Land the first sock half a step back to leave room for the other knee.
  const right=feet[-1];
  const at=u=>unshoe.start+u*unshoe.turn;
  place(at(.59),at(.86),-1,{x:-.045,z:-2.35,yaw:1.47},0);
  place(at(1.87),unshoe.end,-1,right,.093);
  // The first leg is already raised by the fitting pose. Only change its
  // landing mark, then take a small step back to the shelf for the backpack.
  const first=bootStart(-1);
  place(first+.26,first+.39,-1,{x:.092,z:-2.52,yaw:1.87},0);
  place(26.41,26.93,-1,{x:.207,z:-2.61,yaw:2.71},.095);
  walk(29.96,31.21,-1,[[.36,-2.38,1.77],[.35,-2.66,1.6]]);
  walk(33,37.42,-1,[
    [.68,-2.07,1.19],[1.15,-2.22,1.45],[1.57,-1.95,1.8],
    [1.86,-2.26,2.26],[2.295,-2.46,2.88],[1.94,-2.85,3.17],[2.16,-2.94,3.1]
  ]);
  walk(40.3,45,-1,[
    [2.11,-2.81,1.78],[2.44,-3.064,1.51],[2.94,-2.89,1.82],
    [3.23,-3.31,2.66],[3.62,-3.74,PI],[3.39,-4.36,PI],
    [3.72,-4.97,3.02],[3.66,-5.6,3.04],[3.93,-5.78,PI]
  ]);
  return steps;
}

const down = new THREE.Vector3(0,-1,0);
const up = new THREE.Vector3(0,1,0);
const direction = new THREE.Vector3();
const bend = new THREE.Vector3();
const rotation = new THREE.Quaternion();

// Solve in pelvis space. Both segments are the same length, so the knee
// lies on the perpendicular bisector of the hip-to-ankle segment.
function plant({hip,knee,ankle},target,heading,seated,kneeHeading=heading) {
  direction.subVectors(target,hip.position);
  const half = direction.length()*.5;
  direction.normalize();
  bend.set(sin(kneeHeading),seated,cos(kneeHeading));
  bend.addScaledVector(direction,-bend.dot(direction)).normalize()
    .multiplyScalar(Math.sqrt(Math.max(0,ankleOffset**2-half**2)));
  direction.multiplyScalar(half);
  hip.quaternion.setFromUnitVectors(down,direction.clone().add(bend).normalize());
  rotation.setFromUnitVectors(down,direction.sub(bend).normalize());
  knee.quaternion.copy(hip.quaternion).invert().multiply(rotation);
  ankle.quaternion.setFromAxisAngle(up,heading).premultiply(rotation.invert());
}

const mid = (feet,k)=>(feet[1][k]+feet[-1][k])*.5;

export function createWalk(rig,route) {
  const turn=route || footsteps();
  const direct=turn.filter(step=>!step.pivot);
  const seat=byWall(0,.322);
  const scale=rig.g.scale.x;
  const hipY=rig.legs[1].hip.position.y;
  const targets={1:new THREE.Vector3(),'-1':new THREE.Vector3()};
  const swing={};
  return function walk(t,p,reduced) {
    const steps=p.checkCamera ? turn : direct;
    const i=steps.findIndex(step=>t<=step.end);
    const step=steps[i];
    const {start,end,side,from,to,lift}=step;
    const u=Math.max(0,(t-start)/(end-start));
    const stride=smoothstep(u,0,1);
    const arc=sin(PI*u)**2;
    const a=from[side],b=to[side];
    const stance=from[-side];
    // Lift first, then move the foot across the full width of the beam.
    const crossing=lift>.2;
    const advance=crossing ? smoothstep(u,.26,.76) : stride;
    swing.x=lerp(a.x,b.x,advance);
    swing.z=lerp(a.z,b.z,advance);
    swing.yaw=lerp(a.yaw,b.yaw,stride);
    if(step.pivot) {
      swing.x-=.11*arc;
      swing.z+=.12*arc;
    }

    // Continuous pelvis speed through consecutive steps, zero at a dialogue.
    const prev=steps[i-1], next=steps[i+1];
    function center(k) {
      const v0=prev && start-prev.end<.06 ? (mid(to,k)-mid(prev.from,k))*.5 : 0;
      const v1=next && next.start-end<.06 ? (mid(next.to,k)-mid(from,k))*.5 : 0;
      return lerp(mid(from,k),mid(to,k),stride)+u*(1-u)*((1-u)*v0-u*v1);
    }
    const yaw=center('yaw')-.34*p.turnBelt;
    const dx=sin(yaw), dz=cos(yaw);
    const rise=route ? 1 : smoothstep(t,8.88,10.73);
    const transfer=route ? 1 : smoothstep(t,8.58,10.03);
    const shift=(p.raised?.removing ? 0 : -side*arc*(reduced ? .025 : .058)*rise)+.115*p.balance;
    const sitBack=route ? .2*p.crouch : p.crouch*(.12+.26*smoothstep(t,25.18,25.92))
      +.083*smoothstep(t,25.82,25.99)*(1-smoothstep(t,26.34,26.58));
    const x=lerp(seat.x,center('x'),transfer)+shift*dz-sitBack*dx;
    const z=lerp(seat.z,center('z'),transfer)-shift*dx-sitBack*dz+(p.clearLocker || 0);
    const sole=.0705*scale;
    let pelvis=lerp(.15,1.046,rise)+.032*arc*rise-p.crouch;
    for(const s of [-1,1]){
      const foot=s===side?swing:stance;
      const target=targets[s];
      const height=crossing ? lift*Math.sin(PI*u) : lift*arc;
      target.set((foot.x-x)*dz-(foot.z-z)*dx,sole+(s===side ? height : 0),(foot.x-x)*dx+(foot.z-z)*dz);
      // Only the free foot moves; the supporting sole stays at its planted mark.
      if(p.raised?.side===s){
        const {lift,seat=0,pull}=p.raised;
        if(p.raised.removing) {
          target.x+=(s===1 ? -.043 : -.115)*lift;
          target.y+=(.442+.036*pull)*lift;
          target.z+=((s===1 ? .351 : .175)-.18*pull)*lift;
        } else {
          target.x+=s*.065*lift;
          target.y+=.465*lift-.122*seat;
          target.z+=(s===1 ? .207 : .135)*lift;
        }
      }
      const lateral=target.x-rig.legs[s].hip.position.x*scale;
      // Lower the hips before the leading heel lands; never stretch a bone.
      const reach=Math.sqrt(Math.max(0,(2*scale*ankleOffset)**2-lateral**2-target.z**2));
      pelvis=Math.min(pelvis,target.y+reach-.004);
    }
    rig.g.position.set(x,pelvis-hipY*scale,z);
    rig.g.rotation.y=yaw;
    for(const s of [-1,1]){
      const target=targets[s];
      target.y-=rig.g.position.y;
      const leg=rig.legs[s];
      const raised=p.raised?.side===s ? p.raised : null;
      const toeOut=raised && s===1 ? (raised.removing ? -.91 : -.59)*raised.lift : 0;
      const heading=(s===side?swing:stance).yaw-yaw+toeOut;
      // During a sharp pivot, the planted boot can face farther out than
      // the knee. Keep the bend on its own side of the pelvis.
      const kneeHeading=p.pivot ? s*THREE.MathUtils.clamp(s*heading,.045,.28) : heading;
      plant(leg,target.divideScalar(scale),heading,1-rise,kneeHeading);
      if(raised) leg.ankle.rotateX(raised.removing ? (.35-.48*raised.pull)*raised.lift
        : .27*raised.lift-.19*raised.seat);
      // Toe points down after lift-off and up before the next heel strike.
      if(s===side && lift && !crossing) leg.ankle.rotateX(.33*arc*sin(2*PI*u)*rise);
    }
    const swingAmount=side*((swing.x-stance.x)*dx+(swing.z-stance.z)*dz)*rise;
    p.aLsx+=.55*swingAmount;
    p.aRsx-=.55*swingAmount;
    rig.spine.rotation.z=p.rotZ+shift*.45;
  };
}

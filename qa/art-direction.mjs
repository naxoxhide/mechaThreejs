import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { HalfFloatType, NearestFilter, PCFShadowMap, Scene } from 'three';
import { createDrips } from '../src/drips.js';
import { createRandom } from '../src/workshop.js';
import { waterline } from '../src/sublevel.js';

const url=process.argv[2] || 'http://localhost:4210';
const views=[
  // CSS viewport and expected internal grid for the Hangar 03 pixel pass.
  [1440,900,659,412], [390,844,253,548], [844,390,844,390], [320,568,253,449]
];
const chapters=[
  {id:0,times:[7.5,8.2,14.84,24.43,39.3,40.46,41.32,43],answers:['locate','believe','listen']},
  {id:1,times:[1.66,12.78,21.45,21.8,22.9,41.52,51,52.5,53.22,87.44,88,112,178,178.4,179.1,180.6,183.4,185,186.04,186.23,187.52,
    190,191.7,197.69,214,231.9,233.32,234.47,235.43,238.23,251.7,252.15,252.56,253.6,255.25,257.46,257.9,278.8,
    281,282.84,283.53,284.05],
    answers:['pilot','hand','kind','take','unsure']}
];

// Track complete falls, not just the ripple centres. A new sample mid-fall
// would make the bead jump sideways or land somewhere other than its ring.
function checkDrips(){
  const scene=new Scene();
  const {drops,puddles,update}=createDrips(scene,waterline,{add(){}},createRandom());
  const impacts=[...drops,...puddles.map(p=>p.impact)];
  const hits=impacts.map(()=>[]);
  for(let frame=0;frame<90*30;frame++){
    const t=frame/30;
    update(t,false);
    impacts.forEach(({x,y,z:age},i)=>{
      if(age<0 || age>=1/30)return;
      const bead=scene.children[i];
      const pool=puddles[i-drops.length];
      if(pool)assert.ok(Math.hypot(x-pool.center.x,y-pool.center.y)<.26,'Dry puddle edge');
      for(const time of [t-.48,t,t]){
        update(time,false);
        assert.ok(bead.visible && bead.position.x===x && bead.position.z===y,'Drop missed ripple');
      }
      hits[i].push({t,x,y});
    });
  }
  for(const events of hits){
    assert.ok(new Set(events.map(e=>`${e.x.toFixed(2)},${e.y.toFixed(2)}`)).size>5,'Fixed drip site');
    const intervals=events.slice(1).map((e,i)=>e.t-events[i].t);
    assert.ok(Math.max(...intervals)-Math.min(...intervals)>.5,'Uniform drip timing');
    const {t,x,y}=events[0];
    update(t,true);
    assert.ok(scene.children.every(o=>!o.visible) && impacts.every(p=>p.z<0),'Reduced motion');
    update(t,false);
    assert.ok(impacts.some(p=>p.x===x && p.y===y && p.z>=0),'Replay changed the impact');
  }
}
checkDrips();

// A fully retracted leaf must be invisible, even at the oblique camera angle.
function hiddenLeaves({id,t}){
  const {scene,draw,renderer}=window.artCheck.stage;
  const leaves=[-1,1].map(s=>scene.getObjectByName(`${id?'14':'Workshop'} / ${s}`));
  const gl=renderer.getContext();
  function sample(){
    draw(t);
    const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    return pixels;
  }
  // Keep indirect shadows identical; compare only the visible surfaces.
  const auto=renderer.shadowMap.autoUpdate;
  try{
    renderer.shadowMap.autoUpdate=false;
    const before=sample();
    for(const leaf of leaves) leaf.visible=false;
    const after=sample();
    return before.every((value,i)=>value===after[i]);
  } finally {
    for(const leaf of leaves) leaf.visible=true;
    renderer.shadowMap.autoUpdate=auto;
  }
}

// Hidden leaves alone don't catch two wall finishes fighting for the same
// depth as the camera moves. Probe the jamb from inside the open passage.
function checkJamb(id){
  const {stage,THREE}=window.artCheck;
  const walls=stage.scene.children.filter(o=>o.isInstancedMesh && o.geometry.type==='BoxGeometry');
  const ray=new THREE.Raycaster();
  for(const side of [-1,1]){
    ray.ray.direction.set(side,0,0);
    for(const z of id ? [-8.14,-8.02,-7.93,-7.82,-7.65] : [-4.07,-4.035,-3.97,-3.87]){
      ray.ray.origin.set(id ? -1.39 : 3.5,1.42,z);
      const [first,next]=ray.intersectObjects(walls,false);
      if(!first || Math.abs(first.distance-1.04)>.001 || next && next.distance-first.distance<.0001){
        throw Error(`Missing or overlapping jamb surfaces at side ${side}, z=${z}`);
      }
    }
  }
}

// Only instrument the dev response inside this browser. No test clock or
// debug controls are shipped to the player.
async function instrument(route) {
  const response=await route.fetch();
  const body=(await response.text()).replace('stage.draw(time);',`stage.draw(time);
    window.artCheck ??= {stage,THREE,seek(t,path){
      paused=true;
      time=ambient=t;
      answers.splice(0,answers.length,...path);
      cues=story(answers);
      index=cues.findIndex(c=>c.until>=t);
      renderText();
    }};`);
  await route.fulfill({response,body});
}

// Probe the actual GPU output on a uniform field at 1:1, away from the
// vignette. An orange highlight must not acquire the cyan signal's halo.
function calibration(){
  const {scene,draw,renderer}=window.artCheck.stage;
  const gl=renderer.getContext();
  scene.visible=false;
  function field(r,g,b){
    scene.background.setRGB(r,g,b);
    draw(0);
    const pixels=new Uint8Array(16*8*4);
    gl.readPixels(160,192,16,8,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    return Array.from(pixels);
  }
  return [field(0,0,0),field(.003,.56,.25),field(.56,.25,.003)];
}

const errors=[];
const browser=await chromium.launch({channel:'chrome'});
try {
  for(const {id,times,answers} of chapters){
    const page=await browser.newPage({reducedMotion:'no-preference'});
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
    page.on('response',r=>{if(r.status()>=400) errors.push(`${r.status()} ${r.url()}`);});
    await page.route('**/src/main.js*',instrument);
    await page.goto(`${url}/?scene=${id}`);
    await page.waitForFunction(()=>window.artCheck || !document.querySelector('#error').hidden);
    assert.deepEqual(errors,[]);
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
    await page.evaluate(checkJamb,id);
    const capture=async(t,label=t)=>{
      await page.evaluate(async({t,answers})=>{
        window.artCheck.seek(t,answers);
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      },{t,answers});
      await page.screenshot({path:`node_modules/.art-check/${id}-${page.viewportSize().width}-${label}.png`});
    };
    for(const [width,height,w,h] of views){
      await page.setViewportSize({width,height});
      for(const t of times){
        await capture(t);
        if(t===(id?253.6:43)){
          assert.ok(await page.evaluate(hiddenLeaves,{id,t}),`Visible door panel in scene ${id} at ${width}x${height}`);
        }
      }
      const {grid,shadows,grass,vines,splats,ortho}=await page.evaluate(()=>{
        const {scene,sun,camera,renderer,draw}=window.artCheck.stage;
        const before=scene.onBeforeRender;
        let grid;
        scene.onBeforeRender=(_renderer,_scene,view)=>{
          if(view!==camera)return; // Do not measure the linear reflection texture.
          const {width,height,texture}=renderer.getRenderTarget();
          grid=[width,height,texture.minFilter,texture.magFilter,texture.type];
        };
        draw(0);
        scene.onBeforeRender=before;
        return {grid,ortho:camera.isOrthographicCamera,
          shadows:[renderer.shadowMap.enabled,sun.castShadow,renderer.shadowMap.type,sun.shadow.mapSize.x,sun.shadow.mapSize.y],
          grass:scene.getObjectByName('Hierba de las plataformas')?.count,
          vines:scene.getObjectByName('Lianas colgantes')?.geometry.index.count,
          splats:scene.children.find(o=>o.geometry?.attributes.axisU && o.renderOrder===-2)?.geometry.instanceCount};
      });
      assert.deepEqual(grid,[w,h,NearestFilter,NearestFilter,HalfFloatType]);
      assert.deepEqual(shadows,[true,true,PCFShadowMap,2048,2048]);
      assert.ok(ortho && grass>0 && vines>0 && splats>0);
      console.log(`0${id} ${width}x${height} -> ${w}x${h}: ${splats} gaussianas, ${grass} briznas`);
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    if(id===1){
      await capture(87.44,'reduced-puddle');
      await capture(21.8,'reduced-window');
      await capture(179.1,'reduced-entry');
      await capture(187.52,'reduced-aim');
      await capture(191.7,'reduced-dodge');
      await capture(282.84,'reduced-cut');
    }
    await capture(times.at(-1),'reduced');
    await page.setViewportSize({width:320,height:390});
    await page.waitForFunction(()=>window.artCheck.stage.renderer.domElement.height===390);
    const [dark,mint,amber]=await page.evaluate(calibration);
    for(let y=0;y<8;y++){
      const row=y*64;
      assert.deepEqual(dark.slice(row,row+32),dark.slice(row+32,row+64),'Bayer period');
    }
    assert.notDeepEqual(dark.slice(0,256),dark.slice(256),'Expected 8 rows, not 4');
    assert.ok(Math.abs(dark[0]-5)<=1 && Math.abs(dark[1]-15)<=1 && Math.abs(dark[2]-13)<=1,'Petrol shadows');
    assert.ok(Math.abs(mint[1]-218)<=2 && Math.abs(amber[0]-197)<=2,'Selective bloom');
    await page.close();
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}

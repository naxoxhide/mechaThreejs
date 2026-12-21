import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { HalfFloatType, NearestFilter, PCFShadowMap } from 'three';

const url=process.argv[2] || 'http://localhost:4210';
const views=[
  // CSS viewport and expected internal grid for the Hangar 03 pixel pass.
  [1440,900,659,412], [390,844,253,548], [844,390,844,390], [320,568,253,449]
];
const chapters=[
  {id:0,times:[7.5,8.2,14.84,24.43,40.46,43],answers:['locate','believe','listen']},
  {id:1,times:[1.66,21.45,21.8,22.9,41.52,51,52.5,88,112,178,178.4,179.1,180.6,183.4,185,186.04,186.23,187.52,
    190,191.7,197.69,214,231.9,233.32,234.47,235.43,238.23,251.7,252.56,253.6,255.25,257.46,278.8,
    281,282.84,283.53,284.05],
    answers:['pilot','hand','kind','take','unsure']}
];

// Only instrument the dev response inside this browser. No test clock or
// debug controls are shipped to the player.
async function instrument(route) {
  const response=await route.fetch();
  const body=(await response.text()).replace('stage.draw(time);',`stage.draw(time);
    window.artCheck ??= {stage,seek(t,path){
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
    const capture=async(t,label=t)=>{
      await page.evaluate(async({t,answers})=>{
        window.artCheck.seek(t,answers);
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      },{t,answers});
      await page.screenshot({path:`node_modules/.art-check/${id}-${page.viewportSize().width}-${label}.png`});
    };
    for(const [width,height,w,h] of views){
      await page.setViewportSize({width,height});
      for(const t of times) await capture(t);
      const {grid,shadows,grass,vines,splats,ortho}=await page.evaluate(()=>{
        const {scene,sun,camera,renderer,draw}=window.artCheck.stage;
        const before=scene.onBeforeRender;
        let grid;
        scene.onBeforeRender=()=>{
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

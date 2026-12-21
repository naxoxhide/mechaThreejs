import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { crossingStory,sceneTime } from '../src/crossing-story.js';

const url=process.argv[2] || 'http://localhost:4210';
const previous=['recognize','question','knock'];
// The armed route starts moving before the memory line ends. A skipped
// or repeated interval here would replay a burst or miss a foot contact.
const takePath=['pilot','hand','kind','take'];
assert.equal(sceneTime(191,takePath),185);
assert.ok(sceneTime(199,takePath)>186.31);
for(let i=0;i<200;i++){
  const t=185+i/10;
  const dt=sceneTime(t+.1,takePath)-sceneTime(t,takePath);
  assert.ok(dt>=0 && dt<=.100001);
}
function branches(answers,previous){
  const lines=crossingStory(answers,previous);
  let last=0;
  for(const cue of lines){
    assert.ok(cue.until>last);
    assert.ok(cue.silent || (cue.speaker.length===2 && cue.text.length===2 && cue.text.every(Boolean)));
    last=cue.until;
  }
  const questions=lines.filter(cue=>cue.choices);
  assert.equal(questions.length,5);
  if(answers.length===questions.length){
    assert.equal(sceneTime(last,answers),268.1);
    assert.equal(lines.some(c=>c.text?.[0]==='Porque recuerdo haberlas utilizado.'),answers[3]==='take');
    assert.equal(lines.at(-3).text[0],questions.at(-1).choices.find(c=>c[0]===answers[4])[1]);
    return 1;
  }
  const question=questions[answers.length];
  return question.choices.reduce((sum,[id])=>{
    const next=[...answers,id];
    const stop=lines.indexOf(question)+1;
    assert.deepEqual(crossingStory(next,previous).slice(0,stop),lines.slice(0,stop));
    return sum+branches(next,previous);
  },0);
}
for(const first of ['recognize','locate']) for(const middle of ['believe','question']){
  for(const last of ['knock','listen']) assert.equal(branches([],[first,middle,last]),72);
}
console.log('8 prologues x 72 paths');

const errors=[];
const browser=await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  // Advance the actual player to cue boundaries, never past a waiting choice.
  await page.route('**/src/main.js*',async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('stage.draw(time);',`stage.draw(time);
      window.testChapter ??= {
        next(limit=Infinity){
          while(!paused && !ended && time<limit && time<cues[index].until) progress(limit-time);
          return [time,ended];
        },
        sample(){
          stage.draw(time);
          const gl=stage.renderer.getContext();
          const strip=new Uint8Array(4*canvas.height);
          gl.readPixels(canvas.width>>1,0,1,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,strip);
          return Array.from(strip.filter((_,i)=>i%4===1));
        },
        gun(){return stage.scene.getObjectByName('Pistola de plasma').position.toArray()}
      };`);
    await route.fulfill({response,body});
  });
  await page.addInitScript(value=>localStorage.setItem('signal.prologue',JSON.stringify({answers:value})),previous);
  await page.goto(url+'/?scene=1');
  await page.waitForFunction(()=>window.testChapter);
  const next=t=>page.evaluate(t=>window.testChapter.next(t),t);
  const gun=()=>page.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    return window.testChapter.gun();
  });
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('signal.crossing')));
  const floor=await gun();
  for(const take of [true,false]){
    assert.deepEqual(await next(),[35,false]);
    await page.locator('#pause').click();
    await page.keyboard.press('1');
    assert.deepEqual(await next(),[35,false]);
    await page.locator('#pause').click();
    await page.keyboard.press(take?'1':'2');
    assert.deepEqual(await next(),[93.2,false]);
    await page.keyboard.press(take?'2':'1');
    assert.deepEqual(await next(),[167.8,false]);
    await page.locator('.languages button[lang=en]').click();
    assert.equal(await page.locator('#replies button').count(),3);
    await page.keyboard.press(take?'3':'2');
    assert.deepEqual(await next(),[185,false]);
    await page.locator('.languages button[lang=es]').click();
    await page.locator('#replies button').nth(take?0:1).click();
    await next(191);
    if(take) assert.ok((await gun())[1]>1);
    else assert.deepEqual(await gun(),floor);
    const [time,ended]=await next();
    assert.equal(ended,false);
    assert.equal(time,take?278.8:262.8);
    if(take) assert.equal(await saved(),null);
    else assert.equal((await saved()).weapon.charge,0);
    if(take){
      const sound=page.locator('#sound');
      assert.equal(await sound.getAttribute('aria-pressed'),'true');
      await sound.click();
      assert.equal(await sound.getAttribute('aria-pressed'),'false');
      await sound.click();
      assert.equal(await sound.getAttribute('aria-pressed'),'true');
    }
    await page.keyboard.press(take?'3':'1');
    assert.match(await page.locator('.speech p').textContent(),take?/Por qué te importa/:/fue rápido/);
    // Both routes end on the same cut. On replay reduced motion must skip the raster.
    const [snow,line,black]=await page.evaluate(t=>{
      const {next,sample}=window.testChapter;
      return [4.04,4.73,5.3].map(dt=>{next(t+dt);return sample();});
    },time);
    if(take){
      assert.ok(snow.filter(v=>v>40).length>50,'Expected static across the frame');
      assert.ok(line[line.length>>1]>160 && line[80]===0,'Expected a single CRT line');
    }else{
      assert.ok(Math.max(...snow)<60 && Math.max(...line)<8,'Expected a quiet fade');
    }
    assert.equal(Math.max(...black),0);
    assert.equal((await next())[1],true);
    const result=await saved();
    assert.deepEqual(result.answers,take ? ['pilot','hand','uncertain','take','why'] :
      ['security','truth','distrust','run','quick']);
    assert.deepEqual(result.weapon,take?{id:'plasma',charge:0}:null);
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('signal.prologue')).answers),previous);
    await page.locator('#replies button').first().click();
    assert.deepEqual(await gun(),floor);
    await page.emulateMedia({reducedMotion:'reduce'});
  }
  assert.deepEqual(errors,[]);
  console.log('Both escapes, language, pause, last answer, replay and storage OK');
} finally {
  await browser.close();
}

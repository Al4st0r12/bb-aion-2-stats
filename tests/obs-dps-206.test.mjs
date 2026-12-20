import assert from 'node:assert/strict';
import test from 'node:test';
import { OBS_HOST, sanitizeDpsSnapshot } from '../electron/obs-server.mjs';
test('OBS remains local and distinguishes missing stagger from real zero',()=>{
  assert.equal(OBS_HOST,'127.0.0.1');
  for(const value of [-1,null,'0',undefined]) assert.equal(sanitizeDpsSnapshot({rows:[],targetStaggerPct:value}).targetStaggerPct,-1);
  const known=sanitizeDpsSnapshot({rows:[],targetStaggerPct:0,showBossStagger:true});
  assert.equal(known.targetStaggerPct,0);
  assert.equal(known.showBossStagger,true);
  assert.equal(sanitizeDpsSnapshot({rows:[],targetStaggerPct:42}).showBossStagger,false);
});
test('OBS omits remembered OD or stale enrage and accepts live zero OD',()=>{
  const data={rows:[],targetIsBoss:true,targetMaxHp:1000,targetCurrentHp:500,battleTimeMs:30000,
    od:{basic:0,charged:0},rage:{time:30000,limit:120,estimate:90000}};
  assert.deepEqual(sanitizeDpsSnapshot(data).od,{basic:0,charged:0,remembered:false});
  assert.deepEqual(sanitizeDpsSnapshot(data).rage,{left:90,kill:60,margin:30});
  assert.equal(sanitizeDpsSnapshot({...data, od:{...data.od,remembered:true}}).od,null);
  for(const patch of [{battleTimeMs:31000},{targetIsBoss:false},{targetCurrentHp:-1},{targetCurrentHp:0}]){
    assert.equal(sanitizeDpsSnapshot({...data,...patch}).rage,null);
  }
});

import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
test('meter to OBS: an enrage snapshot never follows another target, dungeon or ended battle',()=>{
 const source=readFileSync(new URL('../dps-engine/public/src/js/tauriBridge.js',import.meta.url),'utf8');
 const app={bbRageSnapshot:{id:123,code:11,dungeon:72,time:30000,limit:120,estimate:90000},showBossStagger:true};
 const shape=runInNewContext('('+source.slice(source.indexOf('function shapeObsDpsSnapshot'),source.indexOf('function currentObsDpsAppearance'))+')',{window:{_dpsApp:app}});
 const raw={map:{},targetId:123,targetMobCode:11,dungeonId:72,battleTime:30000,targetIsBoss:true,targetCurrentHp:500,targetMaxHp:1000,targetStaggerPct:0};
 const view=patch=>sanitizeDpsSnapshot(shape({...raw,...patch}));
 assert.equal(view().rage.left,90);
 assert.equal(view().targetStaggerPct,0);
 for(const patch of [{targetId:9},{targetMobCode:91},{dungeonId:1},{battleTime:0},{targetCurrentHp:null}])assert.equal(view(patch).rage,null);
 app.battleTime={getState:()=>'state-ended'};
 assert.equal(view().rage,null);
});


test('FPS footer option is opt-in and uses the existing meter FPS endpoint',()=>{
 const core=readFileSync(new URL('../dps-engine/public/src/js/core.js',import.meta.url),'utf8');
 const bridge=readFileSync(new URL('../dps-engine/public/src/js/tauriBridge.js',import.meta.url),'utf8');
 const html=readFileSync(new URL('../dps-engine/index.html',import.meta.url),'utf8');
 assert.match(core,/showFps: "dpsMeter\.showFps"/);
 assert.match(core,/this\.showFps = this\.safeGetSetting\(this\.storageKeys\.showFps\) === "true"/);
 assert.match(core,/meterFpsWatch\?\.\(true\)/);
 assert.match(bridge,/invoke\("meter_fps_watch", \{ on: !!on \}\)/);
 assert.match(html,/class="fpsDisplay"/);
});

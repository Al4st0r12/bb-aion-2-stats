import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source=readFileSync(new URL('../dps-engine/public/src/js/core.js',import.meta.url),'utf8');
const start=source.indexOf('  startFpsTracking() {');
const end=source.indexOf('  updatePing(pushedMs) {',start);
assert.ok(start>=0&&end>start,'FPS display methods exist');
const methods=source.slice(start,end);
function tracker(reading){
 const calls=[],classes=new Set(),text={textContent:''};
 const window={javaBridge:{meterFpsWatch:async on=>{calls.push(on);return on?reading:{state:'noGame',fps:null}}}};
 const Tracker=vm.runInNewContext('(class Tracker { '+methods+' })',{window,setInterval:()=>1,clearInterval:()=>{}});
 const instance=new Tracker();
 instance.showFps=true;instance._fpsGeneration=0;instance._fpsBusy=false;instance._fpsRequested=false;instance._fpsTimer=null;
 instance.fpsEl={classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},querySelector:()=>text};
 return {instance,calls,classes,text};
}
test('FPS only appears for a fresh numeric reading',async()=>{
 const t=tracker({state:'ok',fps:60}); await t.instance.updateFps();
 assert.equal(t.text.textContent,'60 FPS');assert.ok(t.classes.has('isVisible'));assert.deepEqual(t.calls,[true]);
});
test('FPS stays hidden without admin rights and disables its poll',async()=>{
 const t=tracker({state:'needsAdmin',fps:null});await t.instance.updateFps();
 assert.equal(t.classes.has('isVisible'),false);assert.deepEqual(t.calls,[true,false]);assert.equal(t.instance._fpsTimer,null);
});
test('FPS stays hidden when the game has no frame reading',async()=>{
 const t=tracker({state:'noGame',fps:null});await t.instance.updateFps();
 assert.equal(t.classes.has('isVisible'),false);assert.deepEqual(t.calls,[true]);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
function element(){
 return {dataset:{},children:[],classList:{toggle(){}},append(...nodes){this.children.push(...nodes)},replaceChildren(){this.children=[]},
 get firstChild(){return this.children[0]},get lastChild(){return this.children.at(-1)},
 get textContent(){return this.children.length?this.children.map(n=>n.textContent).join(''):this.text},
 set textContent(value){this.text=value;this.children=[]}};
}
const ctx={document:{documentElement:{lang:'de'},createElement:element}};
for(const name of ['ttk','bb-enrage'])vm.runInNewContext(fs.readFileSync(new URL('../public/src/js/'+name+'.js',import.meta.url),'utf8'),ctx);
test('Berk normal, hard, exploration and conflicting dungeon',()=>{
 for(const [code,id,limit] of [[2300171,600001,300],[2320171,600004,240],[2310171,600002,0],[2320171,600001,null],[2320471,600033,240]]) assert.equal(ctx.bbRageLimit(code,id),limit);
});
test('timer, pace and reset',()=>{
 const app={bbRageEl:element()},el=app.bbRageEl;
 const tick=(id,t,hp)=>ctx.bbUpdateRage(app,true,id,2320471,600033,t,100000,hp);
 tick(1,1000,99500);assert.match(el.textContent,/3:59/);
 tick(1,20000,90000);assert.match(el.textContent,/\+40 s/);
 tick(2,20000,95000);assert.equal(el.dataset.pace,'late');
 tick(3,240000,5000);assert.match(el.textContent,/erreicht/);
 tick(3,241000,0);assert.ok(el.hidden);
 tick(4,1000,-1);assert.equal(el.dataset.pace,'unknown');
});

test('all configured timers match a local boss and reject incorrect difficulties',()=>{
 const npcs=JSON.parse(fs.readFileSync(new URL('../src/data/i18n/npcs/en.json',import.meta.url)));
 const rules=vm.runInNewContext('bbRageRules',ctx);
 assert.equal(rules.size,722);
 let active=0;
 for(const [code,[seconds,dungeon]] of rules){
   assert.equal(ctx.bbRageLimit(code,dungeon),seconds);
   if(dungeon)assert.equal(ctx.bbRageLimit(code,dungeon+1),null);
   if(seconds){active++;assert.ok(npcs[code].isBoss);}
 }
 assert.equal(active,385);
 assert.equal(ctx.bbRageLabel(0,1000,null,true)[1],'off');
 assert.equal(ctx.bbRageLabel(ctx.bbRageLimit(9999999,0),1000,null,true)[1],'unknown');
});

test('enrage panel matches preview and warning thresholds',()=>{
 const el=element();
 ctx.bbDrawRage(el,240,99000,165000);
 assert.deepEqual(el.children.map(n=>n.lastChild.textContent),['02:21','01:06','+75 s']);
 for(const [t,state] of [[225000,'ahead'],[226000,'close'],[240001,'late']]){
   ctx.bbDrawRage(el,240,99000,t);
   assert.equal(el.dataset.pace,state);
 }
 ctx.bbDrawRage(el,null,99000,null);
 assert.equal(el.textContent,'Unbekannt');
 ctx.bbDrawRage(el,240,1000,null);
 assert.equal(el.children.length,3);
});

import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { notes, startNews } from '../electron/news.mjs';

async function temp(t) {
  const dir = await mkdtemp(join(tmpdir(), 'bb-aion-news-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  return dir;
}

test('fresh install and same-version restarts are quiet; upgrades show only once; downgrade is quiet', async t => {
  const file=join(await temp(t),'state.json');
  const seen=[];
  const launch=(current, origin='@fresh|A')=>startNews({file,origin,current,show:async from=>{seen.push(from);return true;}});
  await launch('2.0.6');
  await launch('2.0.6');
  await launch('2.0.8');
  await launch('2.0.8');
  await launch('2.0.7');
  await launch('2.0.8');
  await launch('2.0.8','@fresh|B');
  assert.deepEqual(seen,['2.0.6']);
});

test('legacy update works without profiles and retries an unseen window on next startup', async t => {
  const file=join(await temp(t),'state.json');
  const seen=[];
  for(const visible of [false,true,true]){
    await startNews({file,origin:'@2.0.5|A',current:'2.0.6',show:async from=>{seen.push(from);return visible;}});
  }
  assert.deepEqual(seen,['2.0.5','2.0.5']);
});

test('offline notes include intermediate versions and fall back to German',async t=>{
  const dir=await temp(t);
  await writeFile(join(dir,'v2.0.6.md'),'- Lokal\n<details>\n<summary>English</summary>\n- English note\n</details>');
  await writeFile(join(dir,'v2.0.5.md'),'- Zwischenschritt');
  await writeFile(join(dir,'v2.0.4.md'),'- Already seen');
  const result=await notes(dir,'2.0.6','2.0.4','en');
  assert.deepEqual(result.sections,[{version:'2.0.6',lines:['English note']},{version:'2.0.5',lines:['Zwischenschritt']}]);
  assert.equal((await notes(dir,'2.0.6',null,'unknown')).title,'Was ist neu?');
});

test('missing offline notes supply a readable German fallback',async()=>{
 const result=await notes(join(tmpdir(),'bb-missing-notes-'+process.pid),'2.0.6','2.0.5','xx');
 assert.equal(result.title,'Was ist neu?');
 assert.equal(result.sections.length,1);
 assert.ok(result.sections[0].lines[0].length>5);
});

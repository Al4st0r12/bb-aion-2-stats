import test from 'node:test';
import assert from 'node:assert/strict';
import { t } from '../electron/i18n.mjs';
test('German settings preserve German labels and values', () => {
  for (const key of ['Einstellungen','Oben rechts','Lautstärke','Profilbild']) assert.equal(t('de',key),key);
  assert.equal(t('de','Noch {time}',{time:'30 s'}),'Noch 30 s');
});
test('popup and streamer controls are localized', () => {
  for (const lang of ['fr','es','it','pl','pt-BR','ja','ko']) {
    for (const key of ['Frei platzieren','Im DPS-Meter','Anzeigen','Verbergen','DPS-URL kopieren']) {
      assert.notEqual(t(lang,key),key);
      assert.notEqual(t(lang,key),t('en',key));
    }
  }
});

import vm from 'node:vm';
import { readFileSync } from 'node:fs';
test('activity delays cleanup and changing seconds re-arms a pending reset', () => {
  let now = 0, pending, seconds = '8', change, resets = 0;
  const context = {
    localStorage: {getItem:()=>seconds}, window:{addEventListener:(_,fn)=>change=fn},
    performance:{now:()=>now}, setTimeout:(fn,delay)=>pending={fn:()=>{ pending=null; fn(); },delay}, clearTimeout:()=>pending=null,
    document:{body:{classList:{toggle(){}}}}
  };
  const src = readFileSync(new URL('../dps-engine/public/src/js/battleTime.js',import.meta.url),'utf8');
  const create = vm.runInNewContext(src+';createBattleTimeUI',context);
  const meter = create({rootEl:{querySelector:()=>null,classList:{add(){},remove(){},contains:()=>false}},autoResetMs:90000,onAutoReset:()=>resets++});
  meter.update(0,100);
  now=7000;
  meter.update(now,200);
  now=8250;
  pending.fn();
  assert.equal(resets,0);
  seconds='2';
  change({key:'bbResetSeconds'});
  assert.equal(pending.delay,1000);
  now=9250;
  pending.fn();
  assert.equal(resets,1);
  meter.reset();
  assert.equal(pending,null);
});

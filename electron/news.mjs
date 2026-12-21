import {readFile,readdir,writeFile,rename} from "node:fs/promises";
import {join} from "node:path";
const valid = v => typeof v==="string" && /^\d+\.\d+\.\d+$/.test(v);
function compare(a,b) {
  const x=a.split("."), y=b.split(".");
  return x[0]-y[0] || x[1]-y[1] || x[2]-y[2];
}
const translations = {
  de:["Deutsch","Was ist neu?","Schließen","Für diese Version liegen keine lokalen Hinweise vor."],
  en:["English","What’s new?","Close","No local release notes available."],
  fr:["Français","Nouveautés","Fermer","Aucune note locale disponible."],
  es:["Español","Novedades","Cerrar","No hay notas locales disponibles."],
  it:["Italiano","Novità","Chiudi","Nessuna nota locale disponibile."],
  pl:["Polski","Co nowego?","Zamknij","Brak lokalnych informacji o wersji."],
  "pt-BR":["Português (Brasil)","Novidades","Fechar","Nenhuma nota local disponível."],
  pt:["Português","Novidades","Fechar","Nenhuma nota local disponível."],
  ko:["한국어","새로운 기능","닫기","저장된 변경 사항이 없습니다."],
  ja:["日本語","新着情報","閉じる","ローカルの更新情報がありません。"],
  ru:["Русский","Что нового?","Закрыть","Локальные примечания к версии отсутствуют."],
  tr:["Türkçe","Yenilikler","Kapat","Bu sürüm için yerel not bulunmuyor."],
  "zh-Hans":["简体中文","更新内容","关闭","此版本没有本地更新说明。"],
  "zh-Hant":["繁體中文","更新內容","關閉","此版本沒有本機更新說明。"]
};
export function plan(state,current,origin) {
  const same=state?.origin===origin;
  const previous=same?state.started:origin.slice(1).split("|")[0];
  const shown=same && Array.isArray(state.shown)?state.shown.filter(valid):[];
  const upgrade=valid(previous)&&valid(current)&&compare(current,previous)>0;
  const pending=upgrade?previous:same&&previous===current?state.pending:null;
  return {origin,started:current,shown,pending:shown.includes(current)?null:pending,
    from:upgrade?previous:same&&previous===current?state.from:null};
}
export async function notes(dir,current,from,lang) {
  const [key,title,close,missing]=translations[lang]??translations.de;
  const files=await readdir(dir).catch(()=>[]);
  const versions=files.filter(f=>/^v\d+\.\d+\.\d+\.md$/.test(f)).map(f=>f.slice(1,-3))
    .filter(v=>valid(from)&&compare(v,from)>0&&compare(v,current)<0).sort((a,b)=>compare(b,a));
  const sections=[];
  for(const version of [current,...versions]){
    const raw=await readFile(join(dir,'v'+version+'.md'),'utf8').catch(()=>'');
    const local=raw.split('<summary>'+key+'</summary>')[1]?.split('</details>')[0];
    const bullets=s=>s.split(/\r?\n/).filter(l=>/^[-*] /.test(l)).slice(0,5).map(l=>l.slice(2).replaceAll('**','').replaceAll('`',''));
    let lines=bullets(local||'');
    if(!lines.length)lines=bullets(raw.split('<details>')[0]);
    if(lines.length||version===current)sections.push({version,lines:lines.length?lines:[missing]});
  }
  return {title,close,sections};
}
export async function startNews({file,origin,current,show}) {
  const old=await readFile(file,'utf8').then(JSON.parse).catch(()=>null);
  const state=plan(old,current,origin);
  async function save(){
    await writeFile(file+'.tmp',JSON.stringify(state),'utf8');
    await rename(file+'.tmp',file);
  }
  await save();
  if(state.pending && await show(state.from)){
    state.shown.push(current);
    state.pending=null;
    await save();
  }
  return state;
}

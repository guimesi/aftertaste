import assert from 'node:assert/strict';
import {examples,references,sessions,limits,compare} from './dist/scenarios.mjs';
import {movies} from './dist/catalog.mjs';
import {parse,rank,index,labels,has,match} from './dist/engine.mjs';
import {facts,coLikes} from './dist/neighbors.mjs';
assert.equal(movies.length,95);
assert.equal(index.size,movies.length);
assert.equal(new Set(movies.map(m=>m.imdb)).size,index.size);
for(const m of movies){
 assert.ok(m.tags.every(k=>k in labels),m.en);
 assert.ok(m.min>0&&m.year>1900&&m.en&&m.pt&&m.dir&&m.blurb.length===2,m.en);

}
assert.deepEqual(facts.benchmark,{n:76,pop:14,cf:21,pool:73.3,candidates:82,paired:{both:9,cfOnly:12,popOnly:5,neither:50}});
assert.equal(Object.keys(coLikes).length,1895);
assert.equal(facts.ratings,5039);
for(const [key,[s,n]] of Object.entries(coLikes)){
 const [a,b]=key.split('-').map(Number);
 assert.ok(a<b&&index.has(a)&&index.has(b)&&n>=3&&s>0&&s<=1);
}
const base=parse('Adoro In the Mood for Love, mas hoje quero um romance leve e sem final triste.');
const english=parse('I love In the Mood for Love, but tonight I want a light romance. No sad endings.');
assert.deepEqual(base,english);
assert.deepEqual(base.refs,[45]);
assert.deepEqual(base.avoid,[]);
const list=rank(base);
assert.equal(list.length,18);
assert.equal(list[0].aff[0].n,8);
assert.ok(list.every(({m})=>m.id!==45&&has(m,'end')&&has(m,'rom')));
assert.ok(list.slice(0,5).every(({m})=>has(m,'light')));
assert.equal(new Set(list.map(x=>x.m.id)).size,list.length);
assert.ok(rank({...base,must:[],want:[]}).length===94);
const pref={likes:[4],seen:[8]};
assert.ok(rank(base,pref).every(({m})=>![45,4,8].includes(m.id)));
assert.equal(rank(parse('Um suspense sem terror de até 35 minutos')).length,0);
assert.equal(parse('até 1h30').limit,90);
assert.equal(parse('até 90 minutos').before,0);
assert.equal(parse('under two hours').limit,119);
assert.equal(parse('com 2 horas e meia').limit,150);
assert.equal(parse('um clássico com menos de 2h').limit,119);
assert.equal(parse('xxyyx').detected,false);
assert.ok(parse('acreditar no amor de novo').must.includes('rom'));
assert.ok(parse('filmado no Brasil').must.includes('br'));
assert.ok(parse('Something like Her').refs.includes(54));
assert.ok(parse('algo como Harry e Sally').refs.includes(2));
assert.ok(parse('Gosto de Paris, Texas').refs.includes(37));
assert.ok(parse('sem terror ou suspense').avoid.includes('thrill'));
assert.equal(parse('surpreenda-me').novelty,2);
for(const [text,filter] of [
 ['Um suspense até 2 horas sem terror',m=>has(m,'thrill')&&!has(m,'horror')&&m.min<=120],
 ['uma comédia dos anos 90',m=>has(m,'com')&&m.year>=1990&&m.year<=1999],
 ['sem comédia romântica',m=>!has(m,'romcom')],
 ['romance com final feliz',m=>has(m,'end')&&has(m,'rom')],
 ['Brazilian film about family',m=>has(m,'br')&&has(m,'family')],
 ['nothing sad',m=>!has(m,'sad')],
 ['um clássico de antes de 1960',m=>m.year<1960],
 ['romance depois de 2010',m=>m.year>2010&&has(m,'rom')],
 ['ficção científica de até 1h30',m=>has(m,'scifi')&&m.min<=90],
 ['sem drama pesado',m=>!has(m,'dark')&&!has(m,'horror')&&!has(m,'tense')]
]){
 const q=parse(text);const r=rank(q);
 assert.ok(r.length>0&&r.every(({m})=>match(m,q)&&filter(m)),text);
}

// These are the same presets used by the web app, even in a standalone clone.
assert.equal(examples.length,8);
for(const [pt,en] of examples){
  assert.deepEqual(parse(pt),parse(en),pt);
  assert.ok(rank(parse(pt)).length>0,pt);
}
for(const [request,minutes] of [
 ['até 1h45min',105],['1 h 45 min',105],['uma hora e 45 minutos',105],
 ['up to 1h 45m',105],['1hr 45mins',105],['1 hour and 45 minutes',105],
 ['menos de 1h45min',104],['under 2h 30min',149],['one hour and a half',90],
 ['uma hora e meia',90],['até duas horas e meia',150],['90 minutes',90],
 ['menos de 90 minutos',89],['under 1h30',89],['até 2h',120],
])assert.equal(parse(request).limit,minutes,request);
assert.deepEqual(parse('romance leve sem final triste até 1h45min'),
                 parse('light romance no sad endings up to 105 minutes'));
const ids=rows=>rows.map(row=>row.m.id);
const cases=limits.map(minutes=>compare(45,0,minutes,'pt'));
assert.deepEqual(cases.map(c=>c.before.length),[94,94,94]);
assert.deepEqual(cases.map(c=>c.after.length),[18,11,1]);
assert.deepEqual(cases.map(c=>c.after[0].m.en),['Amélie','While You Were Sleeping','Palm Springs']);
assert.equal(cases[0].before[0].m.en,'Portrait of a Lady on Fire');
assert.equal(cases[0].after[0].aff[0].n,8);
assert.equal(cases[1].after[0].aff[0].value,cases[1].after[0].aff[0].content);
assert.deepEqual(ids(cases[1].after),ids(rank(parse(examples[0][0]+' Até 1h45min.'))));
assert.throws(()=>compare(-1,0,0,'pt'),RangeError);
assert.throws(()=>compare(45,0,999,'en'),RangeError);

let comparisons=0, empty=0;
for(const reference of references){
  const original=ids(rank({...parse(''),refs:[reference]}));
  for(const [i,[pt,en]] of sessions.entries()){
    assert.deepEqual(parse(pt),parse(en));
    const q={...parse(pt),refs:[reference]};
    const all=rank(q);
    for(const minutes of limits){
      const a=compare(reference,i,minutes,'pt'), b=compare(reference,i,minutes,'en');
      const expected=all.filter(({m})=>!minutes||m.min<=minutes);
      assert.deepEqual(ids(a.before),original);
      assert.deepEqual(ids(b.before),original);
      assert.deepEqual(ids(a.requested),ids(all));
      assert.deepEqual(ids(a.after),ids(b.after));
      assert.deepEqual(new Set(ids(a.after)),new Set(ids(expected)));
      assert.equal(a.after.length,expected.length);
      assert.ok(a.after.every(({m})=>m.id!==reference&&match(m,q)));
      comparisons++;
      if(!a.after.length)empty++;
    }
  }
}
assert.equal(comparisons,165);
assert.equal(empty,11);
console.log('OK | 95 films | 8 bilingual prompts | 165 settings in both languages | 11 empty lists');

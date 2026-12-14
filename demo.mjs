import {parse,rank} from './dist/engine.mjs';
import {examples,compare,limits} from './dist/scenarios.mjs';

const args=process.argv.slice(2);
if(args[0]==='--compare'){
  const lang=args[1]||'en';
  const pt=lang==='pt';
  const comparisons=limits.map(minutes=>compare(45,0,minutes,lang));
  const row=(request,rows)=>({
    request, candidates:rows.length,
    top:rows.slice(0,3).map(({m})=>pt?m.pt:m.en).join(' / '),
    minutes:rows[0]?.m.min
  });
  console.table([
    row(pt?'Só a referência':'Reference only',comparisons[0].before),
    ...comparisons.map(({after},i)=>row(
      i?(pt?'Até ':'Up to ')+limits[i]+' min':pt?'Romance leve, final feliz':'Light romance, happy ending',
      after))
  ]);
}else{
  const text=args.join(' ')||examples[0][0];
  const query=parse(text);
  const picks=rank(query).slice(0,5);
  console.log(text,query);
  console.table(picks.map(({m,parts,aff})=>({
    movie:m.en,year:m.year,minutes:m.min,mood:parts.join(', '),commonViewers:aff[0]?.n||'—'
  })));
}

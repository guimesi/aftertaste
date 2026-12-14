import {parse,rank} from './dist/engine.mjs';
const text=process.argv.slice(2).join(' ')||'Adoro In the Mood for Love, mas hoje quero um romance leve e sem final triste.';
const query=parse(text);
const picks=rank(query).slice(0,5);
console.log(text,query);
console.table(picks.map(({m,parts,aff})=>({movie:m.en,year:m.year,minutes:m.min,mood:parts.join(', '),commonViewers:aff[0]?.n||'—'})));

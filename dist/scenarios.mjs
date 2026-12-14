// The project page, command-line comparison and parity tests use the same inputs.
import {blank, parse, rank} from './engine.mjs';

export const examples=[
 ['Adoro In the Mood for Love, mas hoje quero um romance leve e sem final triste.','I love In the Mood for Love, but tonight I want a light romance. No sad endings.'],
 ['Um suspense que me prenda, sem terror e com até 2 horas.','A gripping thriller up to two hours, no horror.'],
 ['Quero rir com uma comédia dos anos 90.','I want a funny comedy from the 90s.'],
 ['Uma ficção científica com fotografia marcante. De preferência algo como A Chegada.','Sci-fi with striking cinematography. I liked Arrival.'],
 ['Um clássico com bons diálogos e menos de 2 horas.','A classic with great dialogue under two hours.'],
 ['Um filme brasileiro para pensar na família.','A Brazilian film about family.'],
 ['Algo contemplativo, como Paris, Texas. Surpreenda-me.','Something quiet like Paris, Texas. Surprise me.'],
 ['Uma animação aconchegante para assistir em família.','A cozy animated film for the family.']
];
export const references = [45, 1, 30, 37, 20, 130, 131, 2, 81, 107, 113];
export const sessions = [
  ["Romance leve sem final triste","Light romance, no sad endings"],
  ["Suspense de até 2h sem terror","Thriller up to 2h, no horror"],
  ["Clássico com bons diálogos","Classic with great dialogue"],
  ["Comédia dos anos 90","Comedy from the 90s"],
  ["Ficção científica com ritmo rápido","Fast-paced sci-fi"]
];
export const limits = [0, 105, 90];

// Compare a single reference with and without tonight's request. Neither list
// uses the browser profile. Extra runtime limits only narrow the request.
export function compare(reference = 45, session = 0, minutes = 0, lang = 'en') {
  if (!references.includes(reference) || !Number.isInteger(session) || !sessions[session] ||
      !limits.includes(minutes) || !['pt', 'en'].includes(lang)) {
    throw new RangeError('Choose a listed reference, request, runtime and language');
  }
  const request = parse(sessions[session][Number(lang === 'en')]);
  request.refs = [reference];
  const before = rank({...blank(), refs:[reference]});
  const requested = rank(request);
  if (!minutes || (request.limit && request.limit <= minutes)) {
    return {before, requested, after:requested};
  }
  return {before, requested, after:rank({...request, limit:minutes})};
}

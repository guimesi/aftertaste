# Aftertaste

Recommend films from natural language preferences and viewing history. Compare user-based evidence with a popularity baseline.

[Interactive demo](https://guimesi.github.io/lab/aftertaste/index.html?lang=en) · [Português](https://guimesi.github.io/lab/aftertaste/index.html?lang=pt)

## Quick start

Run `node tests.mjs` and `node demo.mjs` with Node.js 20 or newer.

The top-five evaluation recovered the held-out film for 21 of 76 profiles, versus 14 for popularity. The experiment measures collaborative filtering only. This research code omits individual ratings, poster images and the portfolio interface. See [data sources and conditions](dist/NOTICE.txt).

## Documentation

A bilingual, browser-local film recommender by Guilherme Oliveira. This download contains the standalone recommendation engine, catalog, evaluation code and test suite. It excludes poster art, the web presentation and user-level MovieLens data. It works without installing third-party dependencies.

## Try it

Use Node.js 20 or newer. Run the following from the extracted folder.

```sh
node demo.mjs
node demo.mjs "Gosto de Before Sunrise e quero acreditar no amor de novo, sem final triste"
node demo.mjs "A gripping thriller under two hours, no horror"
node tests.mjs
```

The demo prints parsed filters, the top five matching films and the number of shared positive viewers for the strongest reference when available. A dash means the pair did not clear the minimum evidence threshold or no reference was provided. A missing score is unknown.

## Change the profile

```js
import {parse, rank} from './dist/engine.mjs';
const query = parse('Quero um romance leve sem final triste');
const profile = {likes: [45, 1], seen: [4]};
console.table(rank(query, profile).slice(0,5).map(({m, mood, familiar}) => ({title:m.pt, mood, familiar})));
```

Film IDs are internal. Look them up in dist/catalog.mjs. The optional second argument to rank holds two arrays of IDs. Favorites and watched films are excluded as candidates. Only favorites and explicit references contribute to personal similarity. All annotations are editorial, including the ending tag. The rule-based parser recognizes common requests in Portuguese and English. It can miss unusual phrasing, irony or compound negatives.

## Algorithm

1. Extract required genres, year ranges, runtime ceilings, exclusions, reference films and soft mood attributes. Filter before ranking. Empty results are allowed.
2. Compare binary tag vectors by cosine, excluding ending tags. Pairwise collaborative similarity is n / sqrt(A * B) multiplied by n / (n + 8), where A and B count positive viewers for each film and n counts shared positive viewers. Positive means at least 4 out of 5. At n >= 3 the blend uses 70% content and 30% collaborative similarity. Otherwise use content only.
3. Average the three largest affinities or use all available when fewer. In balanced mode with both signals, combine mood match (62%) with affinity (38%). Add at most 0.045 from editorial order. Re-rank greedily with a similarity penalty against the most similar of the last five selections, with an extra penalty for a repeated director. Familiar and surprise modes shift weights and penalties. These hand-set parameters are not learned probabilities.

## Rebuild and evaluate

Use Python 3.10+ with the GroupLens MovieLens Latest Small 2018 release (100,836 ratings by 610 users). Download under the terms in dist/NOTICE.txt. Extract ratings.csv and links.csv and pass their parent directory.

```sh
python model.py /path/to/ml-latest-small
node tests.mjs
```

The catalog joins to MovieLens through IMDb IDs. The resulting subset has 5,039 ratings from 558 viewers for 82 of 95 films. The live pair matrix uses the full subset. The test separately fits only on users whose IDs are not divisible by five. For evaluation, keep held-out users with at least three positive ratings in this slice. Hide the last positive by rating timestamp, breaking ties by internal film ID. Rank the 82 films minus prior positives. Other titles may have unknown relevance. The mean candidate count is 73.3.

Hit@5 is 21/76 for mean collaborative similarity with popularity as tie-breaker, versus 14/76 for popularity alone. Popularity counts training users who rated a film positively. Remaining ties follow the internal film ID. The sample is small and the catalog curated. Rating times may differ from viewing times. These numbers do not evaluate the hybrid ranking, parser, ending annotations or actual satisfaction.

See dist/NOTICE.txt for attribution and restrictions. This project is for noncommercial research.

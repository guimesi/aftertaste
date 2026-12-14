# <img src="mark.svg" width="34" alt=""> Aftertaste

**You love *In the Mood for Love*. Tonight you want a light romance, a happy ending and a film that fits into 90 minutes. What changes?**

[**Compare recommendations →**](https://guimesi.github.io/lab/aftertaste/index.html?lang=en#project) · [Describe your own movie night](https://guimesi.github.io/lab/aftertaste/index.html?lang=en#discover) · [Demo em português](https://guimesi.github.io/lab/aftertaste/index.html?lang=pt#project)

Aftertaste ranks 95 films using a bilingual rule-based parser, editorial tags and aggregate MovieLens ratings. The browser computes the recommendations locally. You can open a film to inspect its matches, mark favorites and exclude titles you have already seen.

## Keep the reference, change the evening

Open the [comparison](https://guimesi.github.io/lab/aftertaste/index.html?lang=en#project). The left column uses *In the Mood for Love* alone. The right column adds **Light romance, no sad endings**. Try the two runtime limits. The comparison ignores saved preferences so everyone can reproduce it.

| Request | Candidates | First pick | Runtime |
| --- | ---: | --- | ---: |
| Reference only | 94 | Portrait of a Lady on Fire | 121 min |
| Light romance, no sad endings | 18 | Amélie | 122 min |
| Same request, [up to 105 min](https://guimesi.github.io/lab/aftertaste/index.html?lang=en&minutes=105#project) | 11 | While You Were Sleeping | 103 min |
| Same request, [up to 90 min](https://guimesi.github.io/lab/aftertaste/index.html?lang=en&minutes=90#project) | 1 | Palm Springs | 90 min |

Why does *Amélie* disappear? The runtime limit removes it before scoring. Romance and the happy-ending tag are also required. *Light* affects the order, so a film can still qualify without that tag. If you switch to **Comedy from the 90s** with the [90-minute limit](https://guimesi.github.io/lab/aftertaste/index.html?lang=en&intent=3&minutes=90#project), the catalog runs out of matches.

<details>
<summary><strong>Passo a passo em português</strong></summary>

1. Abra [O projeto](https://guimesi.github.io/lab/aftertaste/index.html?lang=pt#project). Mantenha **Amor à Flor da Pele** como referência e escolha **Romance leve sem final triste**. A lista da direita começa com *O Fabuloso Destino de Amélie Poulain*.
2. Selecione [Até 1h45](https://guimesi.github.io/lab/aftertaste/index.html?lang=pt&minutes=105#project). *Enquanto Você Dormia* passa para o primeiro lugar. Com [Até 1h30](https://guimesi.github.io/lab/aftertaste/index.html?lang=pt&minutes=90#project), sobra *Palm Springs*.
3. Troque a referência e o pedido. Copie o endereço da página para compartilhar a comparação. O link guarda só as opções do comparador e o idioma.
4. Em [Descobrir](https://guimesi.github.io/lab/aftertaste/index.html?lang=pt#discover), experimente “Adoro In the Mood for Love. Hoje quero um romance leve sem final triste de até 1h45min”. Abra um filme para ver a justificativa. Seus favoritos e os filmes já vistos podem mudar a lista nessa tela.

Para repetir a comparação no terminal, rode `node demo.mjs --compare pt`. O teste com o MovieLens mede apenas a capacidade de recuperar o filme de uma avaliação positiva oculta entre os cinco primeiros.

</details>

## What goes into a recommendation?

1. **Filter.** The [parser](dist/engine.mjs) recognizes titles, genres, date ranges, runtime and common exclusions in Portuguese and English. References, favorites and watched films leave the candidate pool. The parser can miss irony and complex negations. The ending labels are editorial judgments.
2. **Compare.** Content similarity is the cosine between binary tag vectors, excluding the ending tag. Eight MovieLens viewers rated both *Amélie* and *In the Mood for Love* at least 4/5. Their overlap contributes to this pair’s score. With fewer than three shared positive ratings, the engine uses content alone.
3. **Rank.** When both signals are present, Balanced mode gives 62% to the requested mood and 38% to mean affinity with up to three closest references or favorites. A small editorial bonus breaks close scores. The engine then penalizes similarity to the previous five picks, with an extra penalty for a repeated director.

<details>
<summary><strong>Check the score for Amélie</strong></summary>

Let A and B count the positive viewers for each film and n count the viewers they share. Collaborative similarity is `n / sqrt(A × B) × n / (n + 8)`. The second factor discounts small overlaps.

| Component | Value |
| --- | ---: |
| Content similarity | 0.589256 |
| Collaborative similarity | 0.123738 |
| Pair affinity, 70% content + 30% collaborative | 0.449600 |

This is the affinity for one pair before mood, editorial order and diversity adjustments. The weights are hand-set. The score has no probability interpretation.

</details>

## Does the ratings signal help?

For each of 76 eligible profiles, the [evaluation](model.py) hides the last positive rating by timestamp. A hit means the hidden film appears in the top five, out of 73.3 candidates on average. Both methods rank the same candidates for each profile.

| Method | Hits | Hit@5 |
| --- | ---: | ---: |
| Popularity by positive rating count | 14 / 76 | 18.4% |
| Mean collaborative similarity to prior positives | 21 / 76 | 27.6% |

**Seven more hits overall.** Both methods found the film for 9 profiles. Collaborative similarity alone found it for 12, popularity alone for 5, and neither for 50. This small comparison evaluates the ratings component only. It cannot establish whether the parser, mood ranking or complete recommender meets a viewer’s needs.

<details>
<summary><strong>Data and evaluation protocol</strong></summary>

MovieLens Latest Small (2018) covers 82 of the 95 catalog titles through IMDb IDs. The slice contains 5,039 ratings by 558 viewers. The live engine uses 1,895 film pairs with at least three shared positive ratings across this slice.

For evaluation, users with IDs divisible by five are excluded from both similarity fitting and popularity counts. Those with at least three ratings of 4/5 or higher in the slice qualify for testing. Ties for the latest positive go to the highest internal film ID. Prior positives leave the candidate pool. Missing pairs contribute zero to the collaborative mean. Popularity breaks similarity ties, then lower film IDs come first.

Rating timestamps can differ from viewing dates. Unrated titles have unknown relevance. The catalog is curated and small.

</details>

## Run it locally

Use Node.js 20+ for the standalone engine. No package installation or API key is required.

```sh
git clone https://github.com/guimesi/aftertaste.git
cd aftertaste
node demo.mjs --compare en
node demo.mjs "A gripping thriller under two hours, no horror"
node tests.mjs
```

The [tests](tests.mjs) check eight bilingual prompts and all 165 combinations of 11 references, five requests and three runtime settings in both languages. The [comparison code](dist/scenarios.mjs) is shared with the portfolio. The hosted interface and individual MovieLens ratings are separate from this repository.

<details>
<summary><strong>Test a personal profile</strong></summary>

```js
import {parse, rank} from './dist/engine.mjs';

const query = parse('Quero um romance leve sem final triste');
const profile = {likes: [45, 1], seen: [4]};
const picks = rank(query, profile).slice(0, 5);
console.table(picks.map(({m, mood, familiar}) => ({title: m.pt, mood, familiar})));
```

Look up the internal IDs in [the catalog](dist/catalog.mjs). Watched films affect eligibility. Only favorites and explicit references contribute to affinity.

</details>

<details>
<summary><strong>Rebuild and verify the MovieLens results</strong></summary>

Use Python 3.10+ and the standard library. The [synthetic tests](test_model.py) need no download. For the full check, obtain [MovieLens Latest Small](https://grouplens.org/datasets/movielens/latest/) from GroupLens under its [data conditions](dist/NOTICE.txt). Point the command at the 2018 folder containing `ratings.csv` and `links.csv`.

```sh
python -m unittest -v
python model.py /path/to/ml-latest-small --check
```

The check recalculates every retained pair and the paired evaluation, then compares both with [the bundled aggregates](dist/neighbors.mjs). Omit `--check` to regenerate that file.

</details>

[Data sources, credits and terms](dist/NOTICE.txt) · Noncommercial research and portfolio demonstration.

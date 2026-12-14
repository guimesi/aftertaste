"""Small synthetic checks. No MovieLens download required."""
import unittest
from unittest.mock import patch

import model


def ratings(*movies):
    return {movie: (4.0, time) for time, movie in enumerate(movies)}


class SimilarityTest(unittest.TestCase):
    def test_minimum_overlap_and_discount(self):
        users = [ratings(1, 2), ratings(1, 2), {1: (5, 1), 2: (3.5, 2)}]
        self.assertEqual(model.vector(users)[0], {})
        matrix, counts = model.vector(users + [ratings(1, 2)])
        self.assertEqual(dict(counts), {1: 4, 2: 3})
        self.assertEqual(matrix['1-2'], [round(3 / (4 * 3) ** 0.5 * 3 / 11, 6), 3])

    def test_held_out_users_do_not_enter_training(self):
        # Film 8 ranks below five popular films, but shares viewers with film 1.
        rows = {u: ratings(3, 4, 5, 6, 7) for u in (1, 2, 3, 4)}
        rows.update({u: ratings(1, 8) for u in (6, 7, 8)})
        rows[5] = ratings(1, 2, 8)
        rows[10] = ratings(1, 2)
        seen = []
        vector = model.vector

        def record(training):
            seen.extend(training)
            return vector(seen)

        with patch.object(model, 'vector', record):
            result = model.benchmark(rows, set(range(1, 9)))
        self.assertEqual(len(seen), 7)
        self.assertNotIn(rows[5], seen)
        self.assertNotIn(rows[10], seen)
        self.assertEqual(result['n'], 1)
        self.assertEqual(result['pool'], 6)
        self.assertEqual(result['paired'], dict(both=0, cfOnly=1, popOnly=0, neither=0))

    def test_last_rating_tie_and_candidate_order(self):
        # Timestamp ties hide the largest ID. With all scores tied, lower IDs rank first.
        rows = {5: {8: (4, 1), 1: (4, 1), 2: (4, 0)}, 10: ratings(1, 2, 3)}
        result = model.benchmark(rows, set(range(1, 9)))
        self.assertEqual(result['paired'], dict(both=1, cfOnly=0, popOnly=0, neither=1))
        self.assertEqual(result['n'], sum(result['paired'].values()))

    def test_no_eligible_profiles(self):
        with self.assertRaises(ValueError):
            model.benchmark({5: ratings(1, 2)}, {1, 2})


if __name__ == '__main__':
    unittest.main()

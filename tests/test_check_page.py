"""Fast synthetic cases for automatic point selection and leak detection."""
import unittest

import numpy as np

from check_page import analyze, check_pixels


class RegionTests(unittest.TestCase):
    def setUp(self):
        labels = np.full((50, 80, 3), 255, dtype=np.int16)
        labels[5:36, 5:36] = (0, 0, 1)
        labels[15:24, 40:49] = (0, 0, 2)
        labels[10:32, 65:77] = (0, 0, 3)
        self.ids, self.rows = analyze(labels, 4, radius=6, gap=6)

    def test_points_and_neighbors(self):
        large, small, isolated, missing = self.rows
        self.assertEqual(large['point'], [20, 20])
        self.assertFalse(large['small'])
        self.assertTrue(small['small'])
        self.assertEqual(large['neighbors'], [2])
        self.assertEqual(small['neighbors'], [1])
        self.assertFalse(isolated['neighbors'])
        self.assertTrue(missing['errors'])

    def test_spill_and_antialiasing(self):
        blank = np.full((*self.ids.shape, 3), 255, dtype=np.int16)
        stroke = blank.copy()
        stroke[20, 20:37] = [255, 82, 89]
        row = self.rows[0]
        check_pixels(blank, stroke, self.ids == 1, row, '색연필')
        self.assertFalse(row['errors'])
        stroke[20, 41:44] = [255, 82, 89]
        check_pixels(blank, stroke, self.ids == 1, row, '색연필')
        self.assertEqual(row['leaks'], 3)
        self.assertIn('(41, 20)', row['errors'][0])

    def test_missed_target(self):
        blank = np.zeros((*self.ids.shape, 3), dtype=np.int16)
        row = self.rows[0]
        check_pixels(blank, blank, self.ids == 1, row, '물통')
        self.assertTrue(row['errors'])


if __name__ == '__main__':
    unittest.main()

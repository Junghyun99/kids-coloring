"""Offline tests for drawing selection and combined reporting."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import check_all_modes
from drawing_catalog import resolve


class DrawingSelection(unittest.TestCase):
    def setUp(self):
        self.configs = {'puppy': {'id': 'playful-puppy', 'name': '강아지'}}
        self.entries = [self.configs['puppy'], {'id': 'cat', 'name': '고양이'}]

    def test_alias_and_builtin(self):
        chosen = resolve(['puppy', 'playful-puppy'], self.configs, self.entries)
        self.assertEqual(list(chosen), ['puppy'])
        self.assertEqual(set(resolve([], self.configs, self.entries)), {'puppy', 'cat'})
        self.assertNotIn('cat', self.configs)

    def test_invalid_selection(self):
        with self.assertRaisesRegex(ValueError, 'Unknown'):
            resolve(['missing'], self.configs, self.entries)
        with self.assertRaisesRegex(ValueError, 'registration'):
            resolve(['puppy'], self.configs, self.entries[1:])
        with self.assertRaisesRegex(ValueError, 'Ambiguous'):
            resolve([], dict(self.configs, other=self.configs['puppy']), self.entries)


class Report(unittest.TestCase):
    def test_warning_and_failure(self):
        item = dict(cells=2, small=[1], errors=[], images=[])
        results = {'cat': dict(name='고양이', modes={'free': {'pc': item}})}
        with TemporaryDirectory() as folder, patch.object(check_all_modes, 'OUT', Path(folder)), patch('builtins.print'):
            self.assertEqual(check_all_modes.report(results, 10), 0)
            item['errors'].append('오류 <example>')
            self.assertEqual(check_all_modes.report(results, 10), 1)
            self.assertFalse(json.loads(Path(folder, 'all-modes.json').read_text())['passed'])
            self.assertIn('&lt;example&gt;', Path(folder, 'all-modes.html').read_text())


if __name__ == '__main__':
    unittest.main()

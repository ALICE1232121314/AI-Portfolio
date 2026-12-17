"""Offline fixture tests: this file makes no requests to external feeds."""
import asyncio
import contextlib
import io
import json
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import fetch_intel as f


class Feeds(unittest.TestCase):
    def test_formats(self):
        rss = '<rss><channel><item><title>A &amp; B</title><link>https://example.org/a</link></item></channel></rss>'
        atom = '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Item</title><link href="https://example.org/b"/></entry></feed>'
        trending = '<article class="Box-row"><h2><a href="/example/project">Project</a></h2></article>'
        self.assertEqual(f.parse_rss_or_atom(rss, 'RSS', 'ai_tech', 1)[0]['title'], 'A & B')
        self.assertEqual(f.parse_rss_or_atom(atom, 'Atom', 'ai_tech', 1)[0]['url'], 'https://example.org/b')
        self.assertEqual(f.parse_github_trending(trending, 'GH', 'ai_tech', 1)[0]['url'], 'https://github.com/example/project')

    def test_idempotence(self):
        async def fixture(session, source, timeout_s):
            row = dict(url='https://example.org/post', category='ai_tech', source='Demo',
                       title='Test article', published_at='', summary='Fixture')
            return 'Demo', [row, row], None

        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            cfg = root / 'sources.json'
            cfg.write_text(json.dumps({'sources': [{'name':'Demo'}]}), encoding='utf-8')
            db = root / 'state.db'
            with patch.multiple(f, CONFIG_PATH=cfg, DB_PATH=db, RAW_DIR=tmp, fetch_one=fixture):
                with contextlib.redirect_stdout(io.StringIO()):
                    for _ in range(2):
                        asyncio.run(f.main())
            with contextlib.closing(sqlite3.connect(db)) as con:
                self.assertEqual(con.execute('SELECT count(*) FROM items').fetchone()[0], 1)
            md = next(root.glob('*_ai_tech.md')).read_text('utf-8')
            self.assertEqual(md.count('Test article'), 1)


if __name__ == '__main__':
    unittest.main()

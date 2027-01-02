import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRow, parseCsv } from '../lib/csv-rules.js';
import { readAll } from '../lib/read-all.js';
import { frameStyle, readFrame, writeFrame } from '../src/modules/ui/frame.js';
import { escapeHtml } from '../src/modules/ui/escape-html.js';

test('CSV keeps commas and quotes inside quoted cells', () => {
  assert.deepEqual(parseCsv('Title,note\r\n"A, B","say ""hi"""\n'), [{ title: 'A, B', note: 'say "hi"' }]);
});

test('CSV rows are refused without a safe source or a real date', () => {
  const row = { title: 'A grant', source_url: 'https://x.org', type: 'grant', closes_on: '2027-03-01' };
  assert.deepEqual(checkRow('opportunities', row), []);
  assert.equal(checkRow('opportunities', { ...row, closes_on: '2027-02-31' }).length, 1);
  assert.equal(checkRow('opportunities', { ...row, source_url: 'javascript:alert(1)' }).length, 1);
});

test('readAll continues past 1000 rows', async () => {
  const all = Array.from({ length: 2300 }, (_, i) => i);
  const query = () => ({ range: async (from, to) => ({ data: all.slice(from, to + 1), error: null }) });
  assert.equal((await readAll(query)).data.length, 2300);
});

test('a moved picture is remembered in its address', () => {
  const url = writeFrame('https://x.org/a.jpg', { x: 20, y: 80, zoom: 150 });
  assert.deepEqual(readFrame(url), { x: 20, y: 80, zoom: 150 });
  assert.equal(frameStyle('https://x.org/a.jpg'), '');
});

test('text from visitors cannot become HTML', () => {
  assert.ok(!escapeHtml('<img src=x onerror=alert(1)>').includes('<'));
});

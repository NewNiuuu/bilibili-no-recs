import assert from 'node:assert/strict';
import test from 'node:test';
import { coverURL, durationInSeconds, keywordGroups, matchesKeywords, searchURL, terms } from '../src/search.js';

test('creates public search requests using only the selected term and page', () => {
  const keywords = terms('历史、 建筑，历史');
  assert.deepEqual(keywords, ['历史', '建筑']);
  const url = new URL(searchURL(keywords[1], 2));
  assert.equal(url.origin, 'https://search.bilibili.com');
  assert.deepEqual(Object.fromEntries(url.searchParams), { keyword: '建筑', page: '2' });
});

test('normalizes cover URLs and reads video card durations', () => {
  assert.equal(coverURL('http://i2.hdslb.com/bfs/archive/x.jpg'), 'https://i2.hdslb.com/bfs/archive/x.jpg');
  assert.equal(coverURL('https://example.com/x.jpg'), '');
  assert.equal(durationInSeconds('1:02:03'), 3723);
  assert.equal(durationInSeconds('3:05'), 185);
  assert.equal(durationInSeconds(''), null);
});

test('keyword AND groups combine with OR separators for either keyword field', () => {
  const groups = keywordGroups('历史&& 建筑、哲学，宋代 ＆＆ 园林\nASMR');
  assert.deepEqual(groups, [['历史', '建筑'], ['哲学'], ['宋代', '园林'], ['asmr']]);
  assert.equal(matchesKeywords('中国古建筑的历史', groups), true);
  assert.equal(matchesKeywords('单独的建筑知识', groups), false);
  assert.equal(matchesKeywords('宋代建筑', groups), false);
  assert.equal(matchesKeywords('宋代园林建筑', groups), true);
  assert.equal(matchesKeywords('现代哲学', groups), true);
  assert.equal(matchesKeywords('Ｂ站 ASMR', groups), true);
  assert.equal(matchesKeywords('任何标题', keywordGroups('，、')), false);
  assert.deepEqual(keywordGroups('字面&&'), [['字面&&']]);
  assert.deepEqual(terms('A&&B'), ['a&&b']);
});

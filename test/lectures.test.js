import assert from 'node:assert/strict';
import test from 'node:test';
import { lectures, lectureTotals } from '../src/lecture-catalog.js';

test('the sleep shelf covers every subject with long courses and unique video parts', () => {
  assert.deepEqual([...new Set(lectures.map(course => course.subject))],
    ['历史', '哲学', '建筑', '美术', '数学', '物理学', '经济学']);
  const parts = lectures.flatMap(course => course.parts);
  assert.equal(new Set(parts.map(part => part.id)).size, parts.length);
  for (const part of parts) assert.match(part.id, /^BV[A-Za-z0-9]{10}$/);
  for (const course of lectures) assert.ok(lectureTotals(course).hours >= 20);
  assert.deepEqual(lectureTotals(lectures[0]), { count: 169, hours: 79 });
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { createSettings, defaults, RULES_KEY } from '../src/settings.js';

function memory(entries) {
  const data = new Map(entries);
  return {
    get: async (key, fallback) => structuredClone(data.get(key) ?? fallback),
    set: async (key, value) => data.set(key, structuredClone(value)),
    remove: async key => data.delete(key),
    keys: async () => [...data.keys()],
  };
}

test('reads existing rules and keeps named snapshots independent', async () => {
  const store = memory([[RULES_KEY, { include: '历史', min: '5' }]]);
  const settings = createSettings(store);
  const rules = await settings.getRules();
  assert.equal(rules.include, '历史');
  assert.equal(rules.source, 'mixed');
  const first = await settings.savePreset(' 历史 ', rules);
  const second = await settings.savePreset('科学', { include: '科学' });
  const reopened = createSettings(store);
  await reopened.setRules(second.rules);
  assert.equal((await reopened.getRules()).include, '科学');
  assert.equal((await reopened.presets()).find(item => item.id === first.id).rules.min, '5');
  await reopened.savePreset('长历史', { ...rules, min: '8' }, first.id);
  await reopened.deletePreset(second.id);
  assert.deepEqual((await reopened.presets()).map(item => [item.name, item.rules.min]), [['长历史', '8']]);
});

test('round-trips portable presets and skips identical imports', async () => {
  const first = createSettings(memory());
  await first.savePreset(' 随机 ', defaults);
  const backup = await first.exportPresets();
  assert.equal('id' in backup.presets[0], false);
  const second = createSettings(memory());
  assert.equal(await second.importPresets(backup), 1);
  assert.equal(await second.importPresets(backup), 0);
  assert.deepEqual(await second.exportPresets(), backup);
  await assert.rejects(second.importPresets({ ...backup, version: 2 }), /无法识别/);
  await assert.rejects(second.savePreset('错误时长', { min: '5', max: '2' }), /最短时长/);
  assert.equal((await second.presets()).length, 1);
});

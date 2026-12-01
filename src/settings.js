export const RULES_KEY = 'discoveryRules';
export const SEARCH_URL = 'https://search.bilibili.com/all';
export const defaults = Object.freeze({
  include: '', exclude: '', allow: '', block: '', min: '', max: '', source: 'mixed',
});

const presetPrefix = 'preset.';
const presetLimit = 100;

export function cleanRules(value) {
  const rules = { ...defaults };
  for (const key of Object.keys(defaults)) {
    if (typeof value?.[key] === 'string') rules[key] = value[key].trim().slice(0, 4000);
  }
  if (!['mixed', 'recent', 'popular'].includes(rules.source)) rules.source = 'mixed';
  for (const key of ['min', 'max']) {
    if (rules[key] && (!Number.isFinite(Number(rules[key])) || Number(rules[key]) < 0)) {
      rules[key] = '';
    }
  }
  return rules;
}

export function validateRules(value) {
  const rules = cleanRules(value);
  if (rules.min && rules.max && Number(rules.min) > Number(rules.max)) {
    throw new Error('最短时长不能超过最长时长。');
  }
  return rules;
}

export function nativeStorage(api = globalThis.browser ?? globalThis.chrome) {
  const { local, onChanged } = api.storage;
  return {
    async get(key, fallback) { return (await local.get(key))[key] ?? fallback; },
    set: (key, value) => local.set({ [key]: value }),
    remove: key => local.remove(key),
    async keys() { return Object.keys(await local.get(null)); },
    subscribe(handler) {
      onChanged.addListener((changes, area) => {
        if (area === 'local') handler(changes);
      });
    },
  };
}

export function createSettings(storage) {
  async function presets() {
    const keys = (await storage.keys()).filter(key => key.startsWith(presetPrefix));
    const records = await Promise.all(keys.map(key => storage.get(key, null)));
    return records.filter(record => record?.id && record.name)
      .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans'));
  }

  function prepare(name, value) {
    const title = typeof name === 'string' ? name.trim() : '';
    if (!title || title.length > 48) throw new Error('请输入 1 到 48 个字符的预设名称。');
    return { name: title, rules: validateRules(value) };
  }

  return {
    async getRules() { return cleanRules(await storage.get(RULES_KEY, defaults)); },
    setRules: value => storage.set(RULES_KEY, validateRules(value)),
    presets,
    async savePreset(name, rules, id) {
      const record = prepare(name, rules);
      if (!id && (await presets()).length >= presetLimit) throw new Error('最多保存 100 条预设。');
      record.id = id ?? globalThis.crypto.randomUUID();
      await storage.set(presetPrefix + record.id, record);
      return record;
    },
    deletePreset: id => storage.remove(presetPrefix + id),
    exportPresets: async () => ({
      format: 'bilibili-discovery-presets',
      version: 1,
      presets: (await presets()).map(({ name, rules }) => ({ name, rules })),
    }),
    async importPresets(backup) {
      if (backup?.format !== 'bilibili-discovery-presets' || backup.version !== 1
          || !Array.isArray(backup.presets) || backup.presets.length > presetLimit) {
        throw new Error('无法识别此备份文件。');
      }
      const incoming = backup.presets.map(record => prepare(record?.name, record?.rules));
      const existing = await presets();
      const identity = record => JSON.stringify([record.name, cleanRules(record.rules)]);
      const known = new Set(existing.map(identity));
      const additions = incoming.filter(record => {
        const key = identity(record);
        if (known.has(key)) return false;
        known.add(key);
        return true;
      });
      if (existing.length + additions.length > presetLimit) throw new Error('导入后会超过 100 条预设。');
      for (const record of additions) {
        record.id = globalThis.crypto.randomUUID();
        await storage.set(presetPrefix + record.id, record);
      }
      return additions.length;
    },
    subscribe: handler => storage.subscribe?.(handler),
  };
}

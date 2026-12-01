import { cleanRules, defaults, validateRules } from './settings.js';

export const ruleFields = `
  <div class="form-grid">
    <label>包含关键词<textarea name="include" rows="2" placeholder="例如：历史&&建筑、哲学"></textarea></label>
    <label>屏蔽关键词<textarea name="exclude" rows="2" placeholder="例如：影视&&解说、营销"></textarea></label>
    <label>UP 主白名单<textarea name="allow" rows="2" placeholder="完整昵称或数字 UID"></textarea></label>
    <label>UP 主黑名单<textarea name="block" rows="2" placeholder="完整昵称或数字 UID"></textarea></label>
    <label>最短时长（分钟）<input type="number" name="min" min="0" step="0.1" placeholder="不限"></label>
    <label>最长时长（分钟）<input type="number" name="max" min="0" step="0.1" placeholder="不限"></label>
    <label>无关键词时的抽样来源<select name="source">
      <option value="mixed">分区新投稿 + 热门</option>
      <option value="recent">只看分区新投稿</option>
      <option value="popular">只看公开热门</option>
    </select></label>
  </div>
  <p class="filter-help">关键词之间用 && 表示同时命中，逗号、顿号和换行表示任一组命中。包含词用于 B 站搜索，屏蔽词在本地匹配。白名单填写后，仅显示名单里的 UP 主。</p>`;

export const presetEditor = `
  <div class="preset-editor">
    <label>管理预设<select class="preset-select" aria-label="管理预设"></select></label>
    <label>预设名称<input class="preset-name" maxlength="48" placeholder="例如：建筑长视频"></label>
    <div class="actions">
      <button type="button" class="preset-create">另存为预设</button>
      <button type="button" class="preset-edit">更新选中预设</button>
      <button type="button" class="preset-remove">删除选中预设</button>
    </div>
    <div class="actions backup">
      <button type="button" class="preset-export">导出 JSON</button>
      <button type="button" class="preset-import">导入 JSON</button>
      <input type="file" class="preset-file" accept=".json,application/json" hidden>
    </div>
  </div>`;

export function fillRules(form, value) {
  for (const [key, field] of Object.entries(cleanRules(value))) form.elements.namedItem(key).value = field;
}

export function readRules(form) {
  if (!form.reportValidity()) throw new Error('请检查时长输入。');
  return validateRules(Object.fromEntries(new FormData(form)));
}

export function clearRules(form) { fillRules(form, defaults); }

export function mountPresets(root, form, settings, apply) {
  if (!root) return;
  const quick = root.querySelector('.preset-quick');
  const select = root.querySelector('.preset-select');
  const name = root.querySelector('.preset-name');
  const status = root.querySelector('.preset-message');
  const edit = root.querySelector('.preset-edit');
  const remove = root.querySelector('.preset-remove');
  const file = root.querySelector('.preset-file');
  let records = [];
  let busy = false;
  let pendingDelete;

  function updateActions() {
    if (!select) return;
    edit.disabled = remove.disabled = !select.value || busy;
    remove.textContent = pendingDelete === select.value ? '确认删除' : '删除选中预设';
  }

  async function refresh(id = select?.value ?? '') {
    records = await settings.presets();
    if (select) {
      select.replaceChildren(new Option('选择一个预设', ''),
        ...records.map(record => new Option(record.name, record.id)));
      select.value = records.some(record => record.id === id) ? id : '';
      updateActions();
    }
    quick.replaceChildren(...records.map(record => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = record.name;
      button.title = '加载预设：' + record.name;
      button.addEventListener('click', () => void run(async () => {
        await apply(record.rules, record.name);
        if (select) select.value = record.id;
        if (name) name.value = record.name;
        updateActions();
        return '已加载「' + record.name + '」。';
      }));
      return button;
    }));
    quick.hidden = records.length === 0;
    const empty = root.querySelector('.preset-empty');
    if (empty) empty.hidden = records.length > 0;
  }

  async function run(action) {
    if (busy) return;
    busy = true;
    updateActions();
    try {
      status.textContent = (await action()) ?? '';
    } catch (error) {
      status.textContent = error.message || '操作失败，请重试。';
    } finally {
      busy = false;
      updateActions();
    }
  }

  if (select) {
    select.addEventListener('change', () => {
      pendingDelete = undefined;
      const record = records.find(item => item.id === select.value);
      if (record) {
        name.value = record.name;
        fillRules(form, record.rules);
        status.textContent = '已在编辑区载入预设。';
      }
      updateActions();
    });
    const save = id => run(async () => {
      const record = await settings.savePreset(name.value, readRules(form), id);
      pendingDelete = undefined;
      name.value = record.name;
      await refresh(record.id);
      return '已保存「' + record.name + '」。';
    });
    root.querySelector('.preset-create').addEventListener('click', () => void save());
    edit.addEventListener('click', () => void save(select.value));
    remove.addEventListener('click', () => void run(async () => {
      if (pendingDelete !== select.value) {
        pendingDelete = select.value;
        return '再次点击以删除选中的预设。';
      }
      await settings.deletePreset(select.value);
      pendingDelete = undefined;
      name.value = '';
      await refresh('');
      return '预设已删除。';
    }));
    root.querySelector('.preset-export').addEventListener('click', () => void run(async () => {
      const backup = await settings.exportPresets();
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
      const download = document.createElement('a');
      download.href = url;
      download.download = 'bilibili-discovery-presets.json';
      download.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      return '已生成预设备份。';
    }));
    root.querySelector('.preset-import').addEventListener('click', () => file.click());
    file.addEventListener('change', () => void run(async () => {
      const backup = file.files[0];
      file.value = '';
      if (!backup) return;
      if (backup.size > 2_000_000) throw new Error('备份文件过大。');
      let payload;
      try {
        payload = JSON.parse(await backup.text());
      } catch {
        throw new Error('无法读取 JSON 备份。');
      }
      const count = await settings.importPresets(payload);
      await refresh();
      return count ? '已导入 ' + count + ' 条预设。' : '这些预设已经存在。';
    }));
  }

  settings.subscribe(changes => {
    if (Object.keys(changes).some(key => key.startsWith('preset.'))) void run(() => refresh());
  });
  void run(() => refresh());
}

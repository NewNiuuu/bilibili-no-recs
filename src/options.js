import { clearRules, fillRules, mountPresets, presetEditor, readRules, ruleFields } from './preset-ui.js';
import { createSettings, nativeStorage } from './settings.js';

const settings = createSettings(nativeStorage());
const form = document.querySelector('form');
const status = document.querySelector('.preset-message');
form.innerHTML = ruleFields + `
  <div class="actions">
    <button type="submit" class="primary">应用当前筛选</button>
    <button type="button" class="clear-rules">清空条件</button>
  </div>`;
document.querySelector('.management').innerHTML = presetEditor;

const ready = settings.getRules().then(rules => fillRules(form, rules)).catch(() => {
  status.textContent = '无法读取当前筛选。';
});
form.querySelector('.clear-rules').addEventListener('click', () => clearRules(form));
form.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await ready;
    await settings.setRules(readRules(form));
    status.textContent = '已应用当前筛选。';
  } catch (error) {
    status.textContent = error.message;
  }
});
ready.then(() => mountPresets(document, form, settings, async rules => {
  await settings.setRules(rules);
  fillRules(form, rules);
}));

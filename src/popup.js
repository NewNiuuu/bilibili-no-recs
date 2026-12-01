import { mountPresets } from './preset-ui.js';
import { createSettings, nativeStorage } from './settings.js';

const api = globalThis.browser ?? globalThis.chrome;
const settings = createSettings(nativeStorage(api));
const enabled = document.querySelector('.enabled');
const status = document.querySelector('.preset-message');

async function recommendationState(value) {
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return undefined;
  try {
    const response = await api.tabs.sendMessage(tab.id, { type: 'recommendations', enabled: value });
    return response?.enabled;
  } catch {
    return undefined;
  }
}

recommendationState().then(value => {
  enabled.checked = value === true;
  enabled.disabled = typeof value !== 'boolean';
}).catch(() => { status.textContent = '无法读取当前标签页。'; });

enabled.addEventListener('change', async () => {
  const actual = await recommendationState(enabled.checked);
  enabled.checked = actual === true;
  enabled.disabled = typeof actual !== 'boolean';
});
document.querySelector('.options').addEventListener('click', () => api.runtime.openOptionsPage());
mountPresets(document, null, settings, async rules => {
  await settings.setRules(rules);
  enabled.checked = (await recommendationState(true)) === true;
});

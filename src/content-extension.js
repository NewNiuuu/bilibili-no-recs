import { installContent } from './content.js';
import { createSettings, nativeStorage } from './settings.js';

const api = globalThis.browser ?? globalThis.chrome;

void installContent(createSettings(nativeStorage(api)), control => {
  api.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== api.runtime.id || message?.type !== 'recommendations') return;
    const enabled = control(message.enabled);
    if (typeof enabled === 'boolean') reply({ enabled });
  });
});

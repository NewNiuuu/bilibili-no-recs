import { installContent } from './content.js';
import { createSettings } from './settings.js';

void installContent(createSettings({
  get: (key, fallback) => GM.getValue(key, fallback),
  set: (key, value) => GM.setValue(key, value),
  remove: key => GM.deleteValue(key),
  keys: () => GM.listValues(),
}));

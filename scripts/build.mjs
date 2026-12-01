import { build } from 'esbuild';
import { cp, mkdir, readFile } from 'node:fs/promises';

const extension = new URL('../extension/', import.meta.url);
const output = new URL('../dist/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('manifest.json', extension), 'utf8'));
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
if (manifest.version !== pkg.version) throw new Error('Manifest and package versions differ');

await mkdir(output, { recursive: true });
await cp(extension, new URL('extension/', output), { recursive: true });

const common = {
  bundle: true,
  target: 'safari16',
  format: 'iife',
  platform: 'browser',
  legalComments: 'none',
};

await Promise.all([
  build({
    ...common,
    entryPoints: { content: 'src/content-extension.js', options: 'src/options.js', popup: 'src/popup.js' },
    outdir: 'dist/extension',
  }),
  build({
    ...common,
    entryPoints: ['src/content-userscript.js'],
    outfile: 'dist/bilibili-recommend-toggle.user.js',
    banner: { js: `// ==UserScript==
// @name         B 站推荐开关
// @namespace    local.bilibili.recommend-toggle
// @version      ${pkg.version}
// @description  B 站纯搜索首页、随机发现与本地筛选预设。
// @match        https://www.bilibili.com/*
// @match        https://search.bilibili.com/*
// @run-at       document-start
// @noframes
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.listValues
// @grant        GM.deleteValue
// ==/UserScript==` },
  }),
]);

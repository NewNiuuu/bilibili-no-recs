import { constants } from 'node:fs';
import { copyFile, lstat, mkdtemp, readFile, realpath, rename, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';

const filename = 'bilibili-recommend-toggle.user.js';
const args = process.argv.slice(2);

async function install() {
  if (args.length !== 1 || !isAbsolute(args[0])) {
    throw new Error('请提供 Userscripts 显示的脚本目录绝对路径。');
  }
  const directory = await realpath(args[0]);
  if (!(await lstat(directory)).isDirectory()) throw new Error('目标必须是一个已存在的目录。');

  const source = new URL('../dist/' + filename, import.meta.url);
  const destination = join(directory, filename);
  const previous = await lstat(destination).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (previous && !previous.isFile()) throw new Error('目标同名项必须是普通文件。');

  const staging = await mkdtemp(join(directory, '.bilibili-no-recs-install-'));
  const candidate = join(staging, filename);
  try {
    await copyFile(source, candidate, constants.COPYFILE_EXCL);
    if (!(await readFile(source)).equals(await readFile(candidate))) {
      throw new Error('复制后校验失败。');
    }
    if (previous) {
      const backup = join(await mkdtemp(join(tmpdir(), 'bilibili-no-recs-backup-')), filename);
      await copyFile(destination, backup, constants.COPYFILE_EXCL);
      console.log('旧版备份 ' + backup);
    }
    await rename(candidate, destination);
    console.log('已安装 ' + destination);
  } finally {
    await unlink(candidate).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
    await rmdir(staging);
  }
}

try {
  await install();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

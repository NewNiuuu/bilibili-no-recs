# B 站去推荐

一个简洁的 Safari 扩展，打开 B 站直达搜索页，默认隐藏推荐，想逛时再开启自定义发现。

- **搜索优先**。访问 `bilibili.com` 自动进入 [B 站搜索首页](https://search.bilibili.com/all)。每次打开或刷新时，推荐默认关闭。
- **自己决定看什么**。开启后可从公开投稿和热门列表随机抽样，或先按关键词查找。支持标题关键词、时长、UP 主名单和本地筛选预设。
- **放映厅与大学长课**。有电影、电视剧、纪录片入口。「睡觉💤」可按学科浏览大学录播课。

## Coding agent 部署

默认目标是 **macOS Safari + Userscripts**。其他系统可完成构建和测试，在有 Safari 的 Mac 上验证安装。

### 1. 下载、测试和构建

需要 Node.js 20 或更新版本。在现有克隆中可以从 `npm ci` 开始。

```sh
git clone https://github.com/NewNiuuu/bilibili-no-recs.git
cd bilibili-no-recs
npm ci
npm test
npm run build
node --check dist/bilibili-recommend-toggle.user.js
```

生成的 `dist/bilibili-recommend-toggle.user.js` 用于 Userscripts。独立 WebExtension 的根目录是 `dist/extension/`，其中包含 `manifest.json`。

### 2. 安装到 Safari

1. 打开 [Userscripts](https://apps.apple.com/app/userscripts/id1463298887)，从 App 主窗口读取 **Save Location**，也可以通过 Safari 工具栏弹窗中的文件夹按钮打开它。新机器可从 Mac App Store 安装，再到 Safari 的 **设置 → 扩展** 启用它。
2. 用上一步观察到的绝对路径执行以下命令。安装命令会构建新版，仅替换同名脚本，并打印旧版备份路径。

   ```sh
   npm run deploy:userscript -- "/实际的/Userscripts/脚本目录"
   ```

   如果 macOS 拒绝终端访问该目录，可以在 Finder 把 `dist/bilibili-recommend-toggle.user.js` 拷入 Userscripts 显示的目录。有旧版时选「替换」。保留文件名与脚本身份，原本的筛选设置和预设可以继续使用。
3. 在 Safari 打开 B 站，给 Userscripts 启用 `www.bilibili.com` 和 `search.bilibili.com` 的站点访问权限。打开一次工具栏中的 Userscripts 弹窗，确认「B 站推荐开关」已启用，然后刷新页面。

### 3. 验证和回退

- 在 Safari 输入 `https://www.bilibili.com/`。应跳到 `search.bilibili.com/all`，搜索框下方会显示「推荐：关」。
- 点开后应出现放映厅和自定义发现。展开「筛选规则」可查看 `&&` 写法。刷新的推荐状态应回到关闭。
- 遇到权限弹窗时，按 Safari 的实际提示确认。如果环境没有 GUI，可报告已构建的文件和测试结果，并说明 Safari 安装状态。
- 如需回退，用安装命令打印的旧文件覆盖脚本目录里的同名脚本，然后重新打开 Userscripts 弹窗并刷新。

## 独立 Safari 扩展

本地调试可把 `dist/extension/` 作为临时扩展加载。需要生成 macOS App 时，在安装了完整 Xcode 的 Mac 上执行下面的命令。生成后在 Xcode 选择 macOS 应用 Scheme，配置本机签名团队，运行应用，再到 Safari 启用「B 站去推荐」。Apple 的签名、权限确认和 App Store 提交取决于实际账户与环境。[Apple 临时扩展说明](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension) · [Apple 打包说明](https://developer.apple.com/documentation/safariservices/packaging-a-web-extension-for-safari)

```sh
xcrun safari-web-extension-packager "$PWD/dist/extension" \
  --macos-only --project-location "$PWD/Safari" --copy-resources --no-open --no-prompt
```

调试时只启用一种安装方式。两个版本各自存储本地配置，可以通过 JSON 导出和导入预设来迁移。

## 筛选与隐私

`历史&&建筑，哲学` 匹配同时含「历史」和「建筑」的标题，或含「哲学」的标题。包含词用于查询 B 站公开搜索，查找请求不携带登录凭据。屏蔽词、时长、UP 主名单和预设保存在本机浏览器并在本地应用。

## 项目结构

- `src/` 保存网页逻辑、长课清单、预设和两个扩展入口。
- `extension/` 保存 WebExtension 清单、工具栏弹窗、设置页和图标。
- `scripts/` 保存构建和本地安装工具，`test/` 保存自动化测试。
- `dist/`、生成的 Xcode 工程和预设备份由 Git 忽略。

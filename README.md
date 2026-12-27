# 烬炉图鉴

炉石传说卡牌阅览和套牌构筑。界面是简体中文，卡牌名称和效果默认使用 HearthstoneJSON 的 zhCN 数据，可以切换成英文。

## 运行

```bash
npm install
npm run data    # 重新拉取 HearthstoneJSON，生成 public/data/catalog.json
npm run images  # 把卡牌图片下载到 public/__cursor/assets/art，之后优先读本地文件
npm run dev     # http://127.0.0.1:5173
npm test
npm run build
npm run preview # http://127.0.0.1:4173
```

## iOS 应用（Swift / App Store）

iPhone 应用是原生 SwiftUI，工程在 `ios-swift/JinluCodex.xcodeproj`。卡牌数据随仓库保存。中文卡图和牌表缩略图不进 Git，编译前下载到本地，再随应用安装，之后可以离线查看。套牌保存在这台设备上。网页版仍然可以单独运行。

打开 Xcode 之前，在仓库根目录执行 `node scripts/fetch-ios-art.mjs`。脚本会优先使用 `cwebp`，没有时再用带 libwebp 的 `ffmpeg`。Homebrew 安装的 ffmpeg 如果不能生成 WebP，先执行 `brew install webp`。脚本会把中文卡图和缩略图写到 `ios-swift/JinluCodex/Art`。这个目录不进 Git。

这台 Linux 环境只能编写工程，不能用 Xcode 编译、签名或上传。请先在 Mac 上从 App Store 安装完整的 Xcode，再完成下面步骤。上架需要 Apple Developer Program 会员。

1. 打开终端，进入这个仓库，并确认当前分支包含 `ios-swift`。
2. 用 Xcode 打开工程：

```bash
open -a Xcode ios-swift/JinluCodex.xcodeproj
```

如果系统提示找不到名为 Xcode 的应用，说明还没装好完整的 Xcode。只装了 Command Line Tools 不够。

3. 选中 JinluCodex 目标，在 Signing & Capabilities 里选择你的 Team。
4. 把 Bundle Identifier 从 `app.jinlu.codex` 改成你在 Apple Developer 里登记的标识。显示名称是「烬炉图鉴」。
5. 选一台 iPhone 模拟器或用数据线连接的 iPhone，点 Run。确认阅览、搜索、三列卡图、套牌加入和牌组代码导入导出都可用。
6. 菜单 Product → Archive，然后 Distribute App → App Store Connect。
7. 在 [App Store Connect](https://appstoreconnect.apple.com/) 新建应用，填写说明、截图和隐私信息后提交审核。

上架前还需要一份可公开访问的隐私政策网址。应用内说明在「设置 → 隐私说明」。隐私问卷可按「不收集用户数据」填写：套牌只存在本机，卡牌图片随应用安装，查看时不需要联网。

仓库里另外还有一份 Capacitor 网页外壳，工程在 `ios/App/App.xcodeproj`。那份需要先 `npm install && npm run build:ios`。原生 Swift 应用不需要 Node。

炉石传说的名称和卡牌图像属于暴雪娱乐。这是非官方工具，审核时可能被要求补充授权说明，或因知识产权被拒。

仓库里已经带有一份卡牌快照，不跑 `npm run data` 也能直接启动。卡牌图片优先读本机下载的文件；本地没有时，再从 `art.hearthstonejson.com` 获取。页面右上角的「设置」可以关掉本地优先，改存储路径，也可以下载或清空本地图片。

## 本地图片

`npm run images` 需要本机的 `ffmpeg`（含 libwebp）。它按当前 `public/data/catalog.json` 下载图片，转成 WebP 后默认写到 `public/__cursor/assets/art/`。这个目录不进 git。已有的 WebP 会跳过，中断后重跑即可续传。用 `npm run dev` 打开页面时，也可以在设置里填写存储路径，再点「下载图片」或「清空」。改路径不会搬动原来的文件。`npm run preview` 在没改路径时写到这次构建的 `dist` 目录。

默认是中文和英文的 256 宽渲染，外加套牌条图，质量 75。按 49 张卡的抽样，全目录大约 340 MB，低于 400 MB。页面上的 512 槽位会直接用这张 256。不要加 `--sizes 512`，那会把体积拉过 400 MB。

某张卡还没下载时，页面会改从远程接口取图。本地文件会先于远程地址使用，包括另一种语言已经下载的图。同一语言只下载了其中一种尺寸时，另一种尺寸会用已有的那张。本地文件加载失败时，也会再试远程地址。

```bash
npm run images
npm run images -- --locales zhCN --quality 70   # 只要中文，大约 180 MB
```

其他选项见 `npm run images -- --help`。

## 卡牌数据更新

卡牌「数据库」是静态文件 `public/data/catalog.json`，由 HearthstoneJSON 的 `latest` 接口生成（费用、身材、文本等平衡性改动都会反映进去）。

- **手动更新**：`npm run data`。脚本会对比旧快照；若卡牌内容没变则不改写文件。
- **自动更新**：GitHub Actions 工作流 `.github/workflows/update-catalog.yml` 每天定时拉取一次，也可在 Actions 里手动 `Run workflow`。有变更时会直接提交并推送到默认分支。

数据源：[HearthstoneJSON](https://hearthstonejson.com/)（通常在官方补丁后几小时内更新）。

## 功能

- **卡牌阅览**：按职业、费用、类型、稀有度、系列、关键词和法术派系筛选，支持分页。搜索支持中文、拼音和英文。点开卡牌进入详情，详情里有身材、风味文本、衍生物，以及关键词解释。
- **套牌构筑**：选择职业和标准 / 狂野，加入或移除卡牌。奇闻主牌会自动带上附属牌，并在牌表里嵌在主牌下面。传说 1 张、其余 2 张，标准系列、符文、单双数、游客和 40 张套牌会校验。法力曲线、多套牌本地保存，以及官方牌组代码的导入导出。

套牌存在浏览器的 `localStorage` 里。牌组代码是 HearthSim deckstring 版本 1，含副牌块。

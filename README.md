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

仓库里已经带有一份卡牌快照，不跑 `npm run data` 也能直接启动。没跑 `npm run images` 时，卡牌图片仍从 `art.hearthstonejson.com` 加载。

## 本地图片

`npm run images` 需要本机的 `ffmpeg`（含 libwebp）。它按当前 `public/data/catalog.json` 下载图片，转成 WebP 后写到 `public/__cursor/assets/art/`。这个目录不进 git，发布时作为应用资源上传。已有的 WebP 会跳过，中断后重跑即可续传。

默认是中文和英文的 256 宽渲染，外加套牌条图，质量 75。按 49 张卡的抽样，全目录大约 340 MB，低于 400 MB。页面上的 512 槽位会直接用这张 256。不要加 `--sizes 512`，那会把体积拉过 400 MB。

页面优先用本地文件。某张卡还没下载，或这种语言没有图，就继续用远程地址。

```bash
npm run images
npm run images -- --locales zhCN --quality 70   # 只要中文，大约 180 MB
```

其他选项见 `npm run images -- --help`。

## 功能

- **卡牌阅览**：按职业、费用、类型、稀有度、系列、关键词和法术派系筛选，支持分页。搜索支持中文、拼音和英文。点开卡牌进入详情，详情里有身材、风味文本、衍生物，以及关键词解释。
- **套牌构筑**：选择职业和标准 / 狂野，加入或移除卡牌。奇闻主牌会自动带上附属牌，并在牌表里嵌在主牌下面。传说 1 张、其余 2 张，标准系列、符文、单双数、游客和 40 张套牌会校验。法力曲线、多套牌本地保存，以及官方牌组代码的导入导出。

套牌存在浏览器的 `localStorage` 里。牌组代码是 HearthSim deckstring 版本 1，含副牌块。

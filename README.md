# 烬炉图鉴

炉石传说卡牌阅览和套牌构筑。界面是简体中文，卡牌名称和效果默认使用 HearthstoneJSON 的 zhCN 数据，可以切换成英文。

## 运行

```bash
npm install
npm run data    # 重新拉取 HearthstoneJSON，生成 public/data/catalog.json
npm run images  # 把卡牌图片下载到 public/art，之后优先读本地文件
npm run dev     # http://127.0.0.1:5173
npm test
npm run build
npm run preview # http://127.0.0.1:4173
```

仓库里已经带有一份卡牌快照，不跑 `npm run data` 也能直接启动。没跑 `npm run images` 时，卡牌图片仍从 `art.hearthstonejson.com` 加载。

## 本地图片

`npm run images` 按当前 `public/data/catalog.json` 把渲染图和套牌条图写到 `public/art/`。这个目录不进 git。已下载的文件会跳过，中断后重跑即可续传。

页面优先用本地文件。某张卡还没下载，或这种语言没有图，就继续用远程地址。同一语言只下载了其中一种尺寸时，另一种尺寸会用已有的那张。

全量（中文、英文、256、512、条图）大约 13 GB。只要中文 256 和条图：

```bash
npm run images -- --locales zhCN --sizes 256
```

其他选项见 `npm run images -- --help`。

## 功能

- **卡牌阅览**：按职业、费用、类型、稀有度、系列、关键词和法术派系筛选，支持分页。搜索支持中文、拼音和英文。点开卡牌进入详情，详情里有身材、风味文本、衍生物，以及关键词解释。
- **套牌构筑**：选择职业和标准 / 狂野，加入或移除卡牌。奇闻主牌会自动带上附属牌，并在牌表里嵌在主牌下面。传说 1 张、其余 2 张，标准系列、符文、单双数、游客和 40 张套牌会校验。法力曲线、多套牌本地保存，以及官方牌组代码的导入导出。

套牌存在浏览器的 `localStorage` 里。牌组代码是 HearthSim deckstring 版本 1，含副牌块。

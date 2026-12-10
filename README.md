# 烬炉图鉴

炉石传说卡牌阅览、单卡查询和套牌构筑。界面是简体中文，卡牌名称和效果默认使用 HearthstoneJSON 的 zhCN 数据，可以切换成英文。

## 运行

```bash
npm install
npm run data    # 重新拉取 HearthstoneJSON，生成 public/data/catalog.json
npm run dev     # http://127.0.0.1:5173
npm test
npm run build
npm run preview # http://127.0.0.1:4173
```

仓库里已经带有一份卡牌快照，不跑 `npm run data` 也能直接启动。卡牌图片在浏览时从 `art.hearthstonejson.com` 加载。

## 功能

- **卡牌阅览**：按职业、费用、类型、稀有度、系列、关键词和法术派系筛选，支持分页。
- **单卡查询**：中文、拼音（无声调或声母）和英文名都能搜。详情页有身材、稀有度、职业、系列、种族、关键词、风味文本，以及衍生物、任务奖励和其他版本。
- **套牌构筑**：选择职业和标准 / 狂野，加入或移除卡牌。传说 1 张、其余 2 张，标准系列、符文、单双数、游客和 40 张套牌（雷纳索尔、拉法姆）会校验。法力曲线、多套牌本地保存，以及官方牌组代码的导入导出。

套牌存在浏览器的 `localStorage` 里。牌组代码是 HearthSim deckstring 版本 1，含副牌块。

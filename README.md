# 烬炉图鉴

炉石传说卡牌阅览和套牌构筑。界面是简体中文，卡牌名称和效果默认使用 HearthstoneJSON 的 zhCN 数据，可以切换成英文。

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

## 卡牌数据更新

卡牌「数据库」是静态文件 `public/data/catalog.json`，由 HearthstoneJSON 的 `latest` 接口生成（费用、身材、文本等平衡性改动都会反映进去）。

- **手动更新**：`npm run data`。脚本会对比旧快照；若卡牌内容没变则不改写文件。
- **自动更新**：GitHub Actions 工作流 `.github/workflows/update-catalog.yml` 每天定时拉取一次，也可在 Actions 里手动 `Run workflow`。有变更时会直接提交并推送到默认分支。

数据源：[HearthstoneJSON](https://hearthstonejson.com/)（通常在官方补丁后几小时内更新）。

## 功能

- **卡牌阅览**：按职业、费用、类型、稀有度、系列、关键词和法术派系筛选，支持分页。搜索支持中文、拼音和英文。点开卡牌进入详情，详情里有身材、风味文本、衍生物，以及关键词解释。
- **套牌构筑**：选择职业和标准 / 狂野，加入或移除卡牌。奇闻主牌会自动带上附属牌，并在牌表里嵌在主牌下面。传说 1 张、其余 2 张，标准系列、符文、单双数、游客和 40 张套牌会校验。法力曲线、多套牌本地保存，以及官方牌组代码的导入导出。

套牌存在浏览器的 `localStorage` 里。牌组代码是 HearthSim deckstring 版本 1，含副牌块。

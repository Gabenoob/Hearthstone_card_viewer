import { NavLink, Outlet } from "react-router-dom"
import { classLabel } from "../labels"
import { deckCardCount, deckSizeLimit, uniqueCards } from "../lib/rules"
import { useCatalog } from "../data/catalog"
import { useDecks } from "../state/decks"
import { useLocale } from "../state/locale"

export function Shell() {
  const { status, error, index } = useCatalog()
  const { locale, setLocale } = useLocale()
  const { active } = useDecks()
  const present = index ? uniqueCards(active.cards, index) : []
  const limit = deckSizeLimit(present)
  const when = index?.sourceModified
    ? new Date(index.sourceModified).toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" })
    : ""

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/browse" className="brand" aria-label="烬炉图鉴首页">
          <Flame />
          <span className="brand-text">
            <strong>烬炉图鉴</strong>
            <small>炉边翻牌</small>
          </span>
        </NavLink>
        <nav>
          <NavLink to="/browse">卡牌阅览</NavLink>
          <NavLink to="/lookup">单卡查询</NavLink>
          <NavLink to="/deck">套牌构筑</NavLink>
        </nav>
        <div className="top-actions">
          <NavLink to="/deck" className="deck-chip">
            {classLabel(active.heroClass)} · {deckCardCount(active)}/{limit}
          </NavLink>
          <div className="seg lang" role="group" aria-label="卡牌语言">
            <button type="button" className={locale === "zh" ? "active" : ""} onClick={() => setLocale("zh")}>
              中文
            </button>
            <button type="button" className={locale === "en" ? "active" : ""} onClick={() => setLocale("en")}>
              EN
            </button>
          </div>
        </div>
      </header>
      <main>
        {status === "loading" && (
          <div className="loader">
            <Flame />
            <p>正在翻开牌库…</p>
          </div>
        )}
        {status === "error" && <p className="banner">{error}</p>}
        {status === "ready" && <Outlet />}
      </main>
      <footer>
        卡牌数据来自 HearthstoneJSON 中文（zhCN）{when && `· 更新于 ${when}`}。本站不是暴雪官方产品，卡牌图片使用社区渲染。
      </footer>
    </div>
  )
}

function Flame() {
  return (
    <svg className="flame" viewBox="0 0 32 32" aria-hidden="true">
      <path
        fill="#e6c27a"
        d="M16 2.5c1.4 4.6.4 7.2-2 9.8 3.2-.8 6.2 1.2 7.1 4.2 1.8 5.2-2 10.8-8.2 12.2C6.2 30.2 2 25.2 2 19.2 2 14.2 4.6 11.2 6.8 8.6c1.2 3 3 4.2 4.4 4C10 8.4 12.8 5.2 16 2.5z"
      />
      <path
        fill="#e07040"
        d="M16.4 8c.7 2.8-.1 4.6-1.6 6.4 2-.3 3.8 1 4.3 2.8 1.1 3.2-1.3 6.8-5 7.4-4 .7-7-2.2-7-6 0-2.8 1.7-4.6 3.1-6.4.9 1.8 2.2 2.4 3.1 2.2-.5-2.4 1.3-4.4 3.1-6.4z"
      />
    </svg>
  )
}

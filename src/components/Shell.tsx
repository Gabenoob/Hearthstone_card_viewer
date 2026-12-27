import { NavLink, Outlet } from "react-router-dom"
import { CLASS_COLORS, classLabel } from "../labels"
import { deckCardCount, deckSizeLimit, uniqueCards, validateDeck } from "../lib/rules"
import { useCatalog } from "../data/catalog"
import { useDecks } from "../state/decks"
import { useLocale } from "../state/locale"
import { ArtSettings } from "./ArtSettings"

export function Shell() {
  const { status, error, index } = useCatalog()
  const { locale, setLocale } = useLocale()
  const { active } = useDecks()
  const present = index ? uniqueCards(active.cards, index) : []
  const limit = deckSizeLimit(present)
  const count = deckCardCount(active, index?.cards)
  const hasErrors = index ? validateDeck(active, index).some((issue) => issue.level === "error") : false
  const chipState = hasErrors ? "bad" : count === limit && count > 0 ? "ok" : "mid"
  const progress = Math.min(100, Math.round((count / Math.max(1, limit)) * 100))
  const classColor = CLASS_COLORS[active.heroClass] || "#e6c27a"
  const when = index?.sourceModified
    ? new Date(index.sourceModified).toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" })
    : ""

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/browse" className="brand" aria-label="烬炉图鉴首页">
            <span className="brand-mark">
              <Flame />
            </span>
            <span className="brand-text">
              <strong>烬炉图鉴</strong>
              <small>炉边翻牌 · 典藏卷宗</small>
            </span>
          </NavLink>
          <nav aria-label="主导航">
            <NavLink to="/browse">
              <CardsIcon />
              <span>卡牌阅览</span>
            </NavLink>
            <NavLink to="/deck">
              <DeckIcon />
              <span>套牌构筑</span>
            </NavLink>
          </nav>
          <div className="top-actions">
            <NavLink to="/deck" className={`deck-chip ${chipState}`} title={`当前套牌：${active.name}`}>
              <span className="deck-chip-dot" style={{ background: classColor }} aria-hidden="true" />
              <span className="deck-chip-name">{classLabel(active.heroClass)}</span>
              <span className="deck-chip-count">
                {count}/{limit}
              </span>
              <span className="deck-chip-bar" aria-hidden="true">
                <span style={{ width: `${progress}%` }} />
              </span>
            </NavLink>
            <div className="seg lang" role="group" aria-label="卡牌语言">
              <button type="button" className={locale === "zh" ? "active" : ""} onClick={() => setLocale("zh")}>
                中文
              </button>
              <button type="button" className={locale === "en" ? "active" : ""} onClick={() => setLocale("en")}>
                EN
              </button>
            </div>
            <ArtSettings />
          </div>
        </div>
      </header>
      <main>
        {status === "loading" && (
          <div className="loader">
            <div className="loader-emblem">
              <Flame />
            </div>
            <p className="loader-title">正在翻开牌库…</p>
            <p className="loader-sub">载入 HearthstoneJSON 全量中文卡牌卷宗</p>
          </div>
        )}
        {status === "error" && <p className="banner">{error}</p>}
        {status === "ready" && <Outlet />}
      </main>
      <footer>
        <div className="footer-inner">
          <span>
            卡牌数据来自 HearthstoneJSON 中文（zhCN）{when && ` · 更新于 ${when}`}。本站不是暴雪官方产品，卡牌图片使用社区渲染。
          </span>
          <span className="footer-hint">
            按 <kbd>/</kbd> 快速聚焦搜索
          </span>
        </div>
      </footer>
      <nav className="tabbar" aria-label="手机导航">
        <NavLink to="/browse">
          <CardsIcon />
          <span>卡牌阅览</span>
        </NavLink>
        <NavLink to="/deck">
          <DeckIcon />
          <span>套牌构筑</span>
        </NavLink>
      </nav>
    </div>
  )
}

function Flame() {
  return (
    <svg className="flame" viewBox="0 0 32 32" aria-hidden="true">
      <path
        fill="#f0ca82"
        d="M16 2.5c1.4 4.6.4 7.2-2 9.8 3.2-.8 6.2 1.2 7.1 4.2 1.8 5.2-2 10.8-8.2 12.2C6.2 30.2 2 25.2 2 19.2 2 14.2 4.6 11.2 6.8 8.6c1.2 3 3 4.2 4.4 4C10 8.4 12.8 5.2 16 2.5z"
      />
      <path
        fill="#e07040"
        d="M16.4 8c.7 2.8-.1 4.6-1.6 6.4 2-.3 3.8 1 4.3 2.8 1.1 3.2-1.3 6.8-5 7.4-4 .7-7-2.2-7-6 0-2.8 1.7-4.6 3.1-6.4.9 1.8 2.2 2.4 3.1 2.2-.5-2.4 1.3-4.4 3.1-6.4z"
      />
    </svg>
  )
}

function CardsIcon() {
  return (
    <svg className="nav-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="3" y="3.5" width="9" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 5.5h2.5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function DeckIcon() {
  return (
    <svg className="nav-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 3L3 6.5 10 10l7-3.5L10 3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M3 10.5L10 14l7-3.5M3 14l7 3.5 7-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

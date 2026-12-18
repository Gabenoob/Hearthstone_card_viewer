import { useEffect, useMemo, useRef, useState } from "react"
import {
  CLASS_LABELS,
  MECHANIC_LABELS,
  RACE_LABELS,
  RARITY_LABELS,
  SCHOOL_LABELS,
  TYPE_LABELS,
  setLabel,
} from "../labels"
import { defaultFilters, filterCards } from "../lib/search"
import type { Card, Filters } from "../types"
import { useCatalog } from "../data/catalog"
import { useDecks } from "../state/decks"
import { useLocale } from "../state/locale"
import { useCardDetail } from "./CardDetailDialog"
import { CardArt } from "./CardArt"
import { Filters as FilterPanel } from "./Filters"

type ActiveChip = {
  key: string
  label: string
  clear: () => void
}

export function CardBrowser({
  filters,
  onFilters,
  onActivate,
  addLabel = "+ 加入",
  predicate,
  emphasis = false,
  hideClass = false,
  pageSizeDefault = 24,
}: {
  filters: Filters
  onFilters: (next: Filters) => void
  onActivate?: (card: Card) => void
  addLabel?: string
  predicate?: (card: Card) => boolean
  emphasis?: boolean
  hideClass?: boolean
  pageSizeDefault?: number
}) {
  const { index } = useCatalog()
  const { locale, nameOf } = useLocale()
  const { active } = useDecks()
  const { openCard } = useCardDetail()
  const tableRef = useRef<HTMLElement>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(pageSizeDefault)
  const results = useMemo(
    () => (index ? filterCards(index.cards, filters, locale, predicate) : []),
    [index, filters, locale, predicate],
  )
  const filterKey = JSON.stringify(filters)
  useEffect(() => setPage(1), [filterKey, pageSize])
  const pages = Math.max(1, Math.ceil(results.length / pageSize))
  const safePage = Math.min(page, pages)
  const slice = results.slice((safePage - 1) * pageSize, safePage * pageSize)
  const counts = useMemo(() => {
    const map = new Map<number, number>()
    for (const entry of active.cards) map.set(entry.dbfId, entry.count)
    return map
  }, [active.cards])

  const patch = (partial: Partial<Filters>) => onFilters({ ...filters, ...partial })

  const activeChips: ActiveChip[] = []
  if (filters.q.trim()) {
    activeChips.push({ key: "q", label: `搜索：${filters.q.trim()}`, clear: () => patch({ q: "" }) })
  }
  if (filters.scope === "standard") {
    activeChips.push({ key: "scope", label: "仅标准", clear: () => patch({ scope: "all" }) })
  }
  if (!hideClass && filters.cls) {
    activeChips.push({ key: "cls", label: CLASS_LABELS[filters.cls] || filters.cls, clear: () => patch({ cls: "" }) })
  }
  if (filters.cost !== null) {
    activeChips.push({
      key: "cost",
      label: filters.cost === 10 ? "10+ 费" : `${filters.cost} 费`,
      clear: () => patch({ cost: null }),
    })
  }
  if (filters.type) {
    activeChips.push({
      key: "type",
      label: TYPE_LABELS[filters.type] || filters.type,
      clear: () => patch({ type: "", school: "", race: "" }),
    })
  }
  if (filters.rarity) {
    activeChips.push({
      key: "rarity",
      label: RARITY_LABELS[filters.rarity] || filters.rarity,
      clear: () => patch({ rarity: "" }),
    })
  }
  if (filters.set) {
    activeChips.push({ key: "set", label: setLabel(filters.set), clear: () => patch({ set: "" }) })
  }
  if (filters.mech) {
    activeChips.push({
      key: "mech",
      label: MECHANIC_LABELS[filters.mech] || filters.mech,
      clear: () => patch({ mech: "" }),
    })
  }
  if (filters.school) {
    activeChips.push({
      key: "school",
      label: SCHOOL_LABELS[filters.school] || filters.school,
      clear: () => patch({ school: "" }),
    })
  }
  if (filters.race) {
    activeChips.push({
      key: "race",
      label: RACE_LABELS[filters.race] || filters.race,
      clear: () => patch({ race: "" }),
    })
  }
  if (filters.showTokens) {
    activeChips.push({ key: "tokens", label: "含衍生物", clear: () => patch({ showTokens: false }) })
  }

  const goPage = (next: number) => {
    setPage(next)
    if (tableRef.current) {
      const top = tableRef.current.getBoundingClientRect().top + window.scrollY - 84
      if (window.scrollY > top) {
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" })
      }
    }
  }

  return (
    <div className="layout">
      <FilterPanel value={filters} onChange={onFilters} emphasis={emphasis} hideClass={hideClass} />
      <section className="table" ref={tableRef}>
        <div className="toolbar">
          <div className="toolbar-meta">
            <strong className="result-count">
              共 <em>{results.length.toLocaleString("zh-CN")}</em> 张
            </strong>
            <label className="page-size">
              <span>每页</span>
              <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}>
                {[12, 24, 48, 96].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Pager page={safePage} pages={pages} onPage={goPage} />
        </div>

        {activeChips.length > 0 && (
          <div className="active-filters" aria-label="已启用的筛选">
            {activeChips.map((chip) => (
              <button type="button" key={chip.key} className="active-pill" onClick={chip.clear}>
                <span>{chip.label}</span>
                <span className="pill-x" aria-hidden="true">
                  ×
                </span>
              </button>
            ))}
            {activeChips.length > 1 && (
              <button
                type="button"
                className="active-pill clear-all"
                onClick={() => onFilters(hideClass ? { ...defaultFilters(), cls: "" } : defaultFilters())}
              >
                全部清除
              </button>
            )}
          </div>
        )}

        {slice.length === 0 ? (
          <div className="empty-state">
            <EmptyCardIcon />
            <h3>没有找到符合条件的卡牌</h3>
            <p>试试输入中文、拼音首字母或英文名，或者放宽左侧的筛选条件。</p>
            {activeChips.length > 0 && (
              <button
                type="button"
                className="btn"
                onClick={() => onFilters(hideClass ? { ...defaultFilters(), cls: "" } : defaultFilters())}
              >
                清空全部筛选
              </button>
            )}
          </div>
        ) : (
          <div className={`card-grid${onActivate ? " deck-mode" : ""}`}>
            {slice.map((card) => {
              const count = counts.get(card.dbfId) ?? 0
              return (
                <div className={`card-tile${count > 0 ? " in-deck" : ""}`} key={card.id}>
                  <button
                    type="button"
                    className="tile-main"
                    onClick={() => openCard(card.id)}
                    title={`查看「${nameOf(card)}」详情`}
                  >
                    <CardArt card={card} size={256} />
                    {count > 0 && <span className="count-badge">×{count}</span>}
                  </button>
                  {onActivate && (
                    <button
                      type="button"
                      className="tile-add"
                      onClick={(event) => {
                        event.stopPropagation()
                        onActivate(card)
                      }}
                    >
                      {addLabel}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
        {pages > 1 && (
          <div className="toolbar bottom">
            <span className="pager-range">
              第 {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, results.length)} 张
            </span>
            <Pager page={safePage} pages={pages} onPage={goPage} />
          </div>
        )}
      </section>
    </div>
  )
}

function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  return (
    <div className="pager">
      <button
        type="button"
        className="btn ghost icon-btn"
        disabled={page <= 1}
        aria-label="第一页"
        title="第一页"
        onClick={() => onPage(1)}
      >
        «
      </button>
      <button type="button" className="btn ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        上一页
      </button>
      <span className="pager-status">
        <strong>{page}</strong> / {pages}
      </span>
      <button type="button" className="btn ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        下一页
      </button>
      <button
        type="button"
        className="btn ghost icon-btn"
        disabled={page >= pages}
        aria-label="最后一页"
        title="最后一页"
        onClick={() => onPage(pages)}
      >
        »
      </button>
    </div>
  )
}

function EmptyCardIcon() {
  return (
    <svg className="empty-icon" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="10" y="6" width="24" height="34" rx="5" stroke="currentColor" strokeWidth="2" opacity="0.55" />
      <rect x="16" y="10" width="22" height="32" rx="5" fill="rgba(230,194,122,0.06)" stroke="currentColor" strokeWidth="2" />
      <path d="M23 22l8 8M31 22l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

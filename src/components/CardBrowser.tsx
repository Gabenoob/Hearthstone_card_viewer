import { useEffect, useMemo, useState } from "react"
import { filterCards } from "../lib/search"
import type { Card, Filters } from "../types"
import { useCatalog } from "../data/catalog"
import { useDecks } from "../state/decks"
import { useLocale } from "../state/locale"
import { useCardDetail } from "./CardDetailDialog"
import { CardArt } from "./CardArt"
import { Filters as FilterPanel } from "./Filters"

export function CardBrowser({
  filters,
  onFilters,
  onActivate,
  predicate,
  emphasis = false,
  hideClass = false,
  pageSizeDefault = 24,
}: {
  filters: Filters
  onFilters: (next: Filters) => void
  onActivate?: (card: Card) => void
  predicate?: (card: Card) => boolean
  emphasis?: boolean
  hideClass?: boolean
  pageSizeDefault?: number
}) {
  const { index } = useCatalog()
  const { locale } = useLocale()
  const { active } = useDecks()
  const { openCard } = useCardDetail()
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

  return (
    <div className="layout">
      <FilterPanel value={filters} onChange={onFilters} emphasis={emphasis} hideClass={hideClass} />
      <section className="table">
        <div className="toolbar">
          <strong>共 {results.length.toLocaleString("zh-CN")} 张</strong>
          <label className="page-size">
            每页
            <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}>
              {[12, 24, 48, 96].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <Pager page={safePage} pages={pages} onPage={setPage} />
        </div>
        {slice.length === 0 ? (
          <p className="empty">没有符合条件的卡牌。试试拼音、英文名，或放宽筛选。</p>
        ) : (
          <div className="card-grid">
            {slice.map((card) => {
              const count = counts.get(card.dbfId) ?? 0
              return (
                <div className="card-tile" key={card.id}>
                  <button type="button" className="tile-main" onClick={() => openCard(card.id)}>
                    <CardArt card={card} size={256} />
                    {count > 0 && <span className="count-badge">{count}</span>}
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
                      加入
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
        <div className="toolbar bottom">
          <Pager page={safePage} pages={pages} onPage={setPage} />
        </div>
      </section>
    </div>
  )
}

function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  return (
    <div className="pager">
      <button type="button" className="btn ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        上一页
      </button>
      <span>
        {page} / {pages}
      </span>
      <button type="button" className="btn ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        下一页
      </button>
    </div>
  )
}

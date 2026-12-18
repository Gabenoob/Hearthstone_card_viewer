import { useEffect, useMemo, useRef, useState } from "react"
import {
  CLASS_COLORS,
  CLASS_LABELS,
  CLASS_ORDER,
  MECHANIC_FILTERS,
  MECHANIC_LABELS,
  RACE_LABELS,
  RARITY_LABELS,
  SCHOOL_LABELS,
  SET_ORDER,
  STANDARD_SET_IDS,
  setLabel,
} from "../labels"
import type { Filters as FilterState } from "../types"
import { useCatalog } from "../data/catalog"
import { ClassIcon } from "./ClassIcon"
import { ManaCrystal } from "./ManaCrystal"

const TYPES = ["MINION", "SPELL", "WEAPON", "LOCATION", "HERO"]
const TYPE_LABEL: Record<string, string> = {
  MINION: "随从",
  SPELL: "法术",
  WEAPON: "武器",
  LOCATION: "地标",
  HERO: "英雄",
}
const RARITIES = ["FREE", "COMMON", "RARE", "EPIC", "LEGENDARY"]

export function countActiveFilters(value: FilterState, hideClass = false): number {
  let count = 0
  if (value.q.trim()) count += 1
  if (value.scope !== "all") count += 1
  if (!hideClass && value.cls) count += 1
  if (value.cost !== null) count += 1
  if (value.type) count += 1
  if (value.rarity) count += 1
  if (value.set) count += 1
  if (value.mech) count += 1
  if (value.school) count += 1
  if (value.race) count += 1
  if (value.showTokens) count += 1
  return count
}

export function Filters({
  value,
  onChange,
  emphasis = false,
  hideClass = false,
}: {
  value: FilterState
  onChange: (next: FilterState) => void
  emphasis?: boolean
  hideClass?: boolean
}) {
  const { index } = useCatalog()
  const searchRef = useRef<HTMLInputElement>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [focusRequest, setFocusRequest] = useState(0)

  const sets = useMemo(() => {
    const present = new Set(
      (index?.cards ?? []).filter((card) => card.collectible && card.set !== "HERO_SKINS").map((card) => card.set),
    )
    const ordered = SET_ORDER.filter((id) => present.has(id))
    for (const id of present) if (!ordered.includes(id)) ordered.push(id)
    return ordered
  }, [index])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target
      const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement
      if (event.key === "/" && !typing) {
        event.preventDefault()
        setMobileOpen(true)
        setFocusRequest((count) => count + 1)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    if (focusRequest === 0) return
    const frame = window.requestAnimationFrame(() => {
      searchRef.current?.focus()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [focusRequest, mobileOpen])

  const patch = (partial: Partial<FilterState>) => onChange({ ...value, ...partial })
  const reset = () =>
    onChange({
      ...value,
      q: "",
      cls: "",
      cost: null,
      type: "",
      rarity: "",
      set: "",
      mech: "",
      school: "",
      race: "",
      scope: "all",
      showTokens: false,
    })

  const standardSets = sets.filter((id) => STANDARD_SET_IDS.has(id))
  const otherSets = sets.filter((id) => !STANDARD_SET_IDS.has(id))
  const activeCount = countActiveFilters(value, hideClass)

  return (
    <aside className={`filters${emphasis ? " emphasis" : ""}${mobileOpen ? " mobile-open" : ""}`}>
      <div className="filters-head">
        <button
          type="button"
          className="filters-mobile-toggle"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
        >
          <FilterIcon />
          <span>筛选条件</span>
          {activeCount > 0 && <span className="filter-badge">{activeCount}</span>}
          <i className="chevron" aria-hidden="true" />
        </button>
        <div className="filters-title">
          <FilterIcon />
          <span>筛选条件</span>
          {activeCount > 0 && <span className="filter-badge">{activeCount}</span>}
        </div>
        {activeCount > 0 && (
          <button type="button" className="filters-reset-link" onClick={reset}>
            重置
          </button>
        )}
      </div>

      <div className="filters-body">
        <div className="filter-block search-block">
          <span className="filter-label">搜索卡牌</span>
          <div className="search-wrap">
            <SearchIcon />
            <input
              ref={searchRef}
              className="search"
              value={value.q}
              placeholder="名称、效果、拼音或英文"
              onChange={(event) => patch({ q: event.target.value })}
            />
            {value.q ? (
              <button
                type="button"
                className="search-clear"
                aria-label="清空搜索"
                onClick={() => {
                  patch({ q: "" })
                  searchRef.current?.focus()
                }}
              >
                ×
              </button>
            ) : (
              <kbd className="search-kbd" aria-hidden="true">
                /
              </kbd>
            )}
          </div>
        </div>

        <div className="seg seg-full" role="group" aria-label="系列范围">
          <button type="button" className={value.scope === "all" ? "active" : ""} onClick={() => patch({ scope: "all" })}>
            全部系列
          </button>
          <button
            type="button"
            className={value.scope === "standard" ? "active" : ""}
            onClick={() => patch({ scope: "standard" })}
          >
            仅标准
          </button>
        </div>

        {!hideClass && (
          <div className="filter-block">
            <div className="filter-label-row">
              <span className="filter-label">职业</span>
              <button
                type="button"
                className={value.cls === "" ? "mini-pill active" : "mini-pill"}
                onClick={() => patch({ cls: "" })}
              >
                全部
              </button>
            </div>
            <div className="chips class-grid">
              {CLASS_ORDER.map((cls) => (
                <button
                  type="button"
                  key={cls}
                  className={value.cls === cls ? "chip active" : "chip"}
                  onClick={() => patch({ cls: value.cls === cls ? "" : cls })}
                  style={{ ["--chip" as string]: CLASS_COLORS[cls] }}
                >
                  <span className="chip-medallion" aria-hidden="true">
                    <ClassIcon cls={cls} />
                  </span>
                  <span className="chip-name">{CLASS_LABELS[cls]}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="filter-block">
          <div className="filter-label-row">
            <span className="filter-label">法力值消耗</span>
            <button
              type="button"
              className={value.cost === null ? "mini-pill active" : "mini-pill"}
              onClick={() => patch({ cost: null })}
            >
              任意
            </button>
          </div>
          <div className="mana-row" role="group" aria-label="法力值筛选">
            {Array.from({ length: 11 }, (_, cost) => (
              <ManaCrystal
                key={cost}
                label={cost === 10 ? "10+" : String(cost)}
                active={value.cost === cost}
                onClick={() => patch({ cost: value.cost === cost ? null : cost })}
              />
            ))}
          </div>
        </div>

        <div className="filter-pair">
          <label className="filter-block">
            <span className="filter-label">类型</span>
            <select
              value={value.type}
              onChange={(event) => {
                const type = event.target.value
                patch({
                  type,
                  school: type === "SPELL" ? value.school : "",
                  race: type === "MINION" ? value.race : "",
                })
              }}
            >
              <option value="">全部</option>
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {TYPE_LABEL[type]}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-block">
            <span className="filter-label">稀有度</span>
            <select value={value.rarity} onChange={(event) => patch({ rarity: event.target.value })}>
              <option value="">全部</option>
              {RARITIES.map((rarity) => (
                <option key={rarity} value={rarity}>
                  {RARITY_LABELS[rarity]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="filter-block">
          <span className="filter-label">系列</span>
          <select value={value.set} onChange={(event) => patch({ set: event.target.value })}>
            <option value="">全部系列</option>
            <optgroup label="标准">
              {standardSets.map((id) => (
                <option key={id} value={id}>
                  {setLabel(id)}
                </option>
              ))}
            </optgroup>
            <optgroup label="狂野及其他">
              {otherSets.map((id) => (
                <option key={id} value={id}>
                  {setLabel(id)}
                </option>
              ))}
            </optgroup>
          </select>
        </label>

        <label className="filter-block">
          <span className="filter-label">关键词</span>
          <select value={value.mech} onChange={(event) => patch({ mech: event.target.value })}>
            <option value="">全部关键词</option>
            {MECHANIC_FILTERS.map((mech) => (
              <option key={mech} value={mech}>
                {MECHANIC_LABELS[mech]}
              </option>
            ))}
          </select>
        </label>

        {value.type === "SPELL" && (
          <label className="filter-block">
            <span className="filter-label">法术派系</span>
            <select value={value.school} onChange={(event) => patch({ school: event.target.value })}>
              <option value="">全部派系</option>
              {Object.entries(SCHOOL_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}

        {value.type === "MINION" && (
          <label className="filter-block">
            <span className="filter-label">随从类型</span>
            <select value={value.race} onChange={(event) => patch({ race: event.target.value })}>
              <option value="">全部随从类型</option>
              {Object.entries(RACE_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="filters-footer">
          <label className="toggle-row">
            <span className="toggle-copy">
              <span>显示衍生物</span>
            </span>
            <span className="toggle-switch">
              <input
                type="checkbox"
                checked={value.showTokens}
                onChange={(event) => patch({ showTokens: event.target.checked })}
              />
              <span className="toggle-track" aria-hidden="true" />
            </span>
          </label>
          <button type="button" className="btn ghost full" disabled={activeCount === 0} onClick={reset}>
            清空筛选
          </button>
        </div>
      </div>
    </aside>
  )
}

function SearchIcon() {
  return (
    <svg className="search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.7" />
      <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

function FilterIcon() {
  return (
    <svg className="filter-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3 5h14M6 10h8M8.5 15h3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

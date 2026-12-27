import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { DEFAULT_HEROES } from "../labels"
import type { DeckEntry, SavedDeck } from "../types"

const KEY = "jinlu-decks-v1"

type DeckContextValue = {
  decks: SavedDeck[]
  active: SavedDeck
  select: (id: string) => void
  createDeck: () => void
  deleteActive: () => void
  deleteDeck: (id: string) => void
  rename: (name: string) => void
  renameDeck: (id: string, name: string) => void
  setClass: (heroClass: string) => void
  chooseClass: (heroClass: string, format?: number) => void
  saveActive: () => void
  setFormat: (format: number) => void
  addCopy: (dbfId: number) => void
  addCards: (dbfIds: number[]) => void
  removeCards: (dbfIds: number[]) => void
  removeCopy: (dbfId: number) => void
  setCards: (cards: DeckEntry[]) => void
  addSide: (dbfId: number, ownerDbfId: number) => void
  removeSide: (dbfId: number, ownerDbfId: number) => void
  clearCards: () => void
  applyImport: (next: Pick<SavedDeck, "heroClass" | "heroDbfId" | "format" | "cards" | "sideboards">) => void
}

const DeckContext = createContext<DeckContextValue | null>(null)

function blankDeck(heroClass = "MAGE"): SavedDeck {
  return {
    id: crypto.randomUUID(),
    name: "未命名套牌",
    heroClass,
    heroDbfId: DEFAULT_HEROES[heroClass] ?? null,
    format: 2,
    cards: [],
    sideboards: [],
    classChosen: false,
    saved: false,
    updatedAt: Date.now(),
  }
}

function normalize(deck: Partial<SavedDeck>): SavedDeck {
  const heroClass = deck.heroClass || "MAGE"
  return {
    id: deck.id || crypto.randomUUID(),
    name: deck.name || "未命名套牌",
    heroClass,
    heroDbfId: deck.heroDbfId ?? DEFAULT_HEROES[heroClass] ?? null,
    format: deck.format || 2,
    cards: Array.isArray(deck.cards) ? deck.cards.filter((entry) => entry.count > 0) : [],
    sideboards: Array.isArray(deck.sideboards) ? deck.sideboards.filter((entry) => entry.count > 0) : [],
    classChosen: typeof deck.classChosen === "boolean" ? deck.classChosen : (deck.cards?.length ?? 0) > 0,
    saved: typeof deck.saved === "boolean" ? deck.saved : (deck.cards?.length ?? 0) > 0,
    updatedAt: deck.updatedAt || Date.now(),
  }
}

export function DeckProvider({ children }: { children: ReactNode }) {
  const initial = blankDeck()
  const [decks, setDecks] = useState<SavedDeck[]>([initial])
  const [activeId, setActiveId] = useState(initial.id)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as { decks?: Partial<SavedDeck>[]; activeId?: string }
        const restored = (parsed.decks ?? []).map(normalize).slice(0, 40)
        if (restored.length > 0) {
          setDecks(restored)
          setActiveId(restored.some((deck) => deck.id === parsed.activeId) ? parsed.activeId! : restored[0].id)
        }
      }
    } catch {
      /* keep the blank deck */
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    localStorage.setItem(KEY, JSON.stringify({ decks, activeId }))
  }, [decks, activeId, ready])

  const value = useMemo<DeckContextValue>(() => {
    const active = decks.find((deck) => deck.id === activeId) ?? decks[0]
    const patch = (recipe: (deck: SavedDeck) => SavedDeck) => {
      setDecks((current) =>
        current.map((deck) => (deck.id === active.id ? recipe({ ...deck, updatedAt: Date.now() }) : deck)),
      )
    }
    const changeMain = (dbfId: number, delta: number) => {
      patch((deck) => {
        const cards = deck.cards.map((entry) => ({ ...entry }))
        const found = cards.find((entry) => entry.dbfId === dbfId)
        if (found) found.count += delta
        else if (delta > 0) cards.push({ dbfId, count: delta })
        const nextCards = cards.filter((entry) => entry.count > 0)
        const stillThere = nextCards.some((entry) => entry.dbfId === dbfId)
        return {
          ...deck,
          cards: nextCards,
          sideboards: stillThere ? deck.sideboards : deck.sideboards.filter((entry) => entry.ownerDbfId !== dbfId),
        }
      })
    }
    return {
      decks,
      active,
      select: setActiveId,
      createDeck: () => {
        const deck = blankDeck(active.heroClass)
        setDecks((current) => [deck, ...current].slice(0, 40))
        setActiveId(deck.id)
      },
      deleteActive: () => {
        setDecks((current) => {
          const next = current.filter((deck) => deck.id !== active.id)
          if (next.length === 0) {
            const deck = blankDeck()
            setActiveId(deck.id)
            return [deck]
          }
          if (!next.some((deck) => deck.id === activeId)) setActiveId(next[0].id)
          return next
        })
      },
      rename: (name) => patch((deck) => ({ ...deck, name: name.slice(0, 40) })),
      renameDeck: (id, name) =>
        setDecks((current) =>
          current.map((deck) => (deck.id === id ? { ...deck, name: name.slice(0, 40), updatedAt: Date.now() } : deck)),
        ),
      deleteDeck: (id) => {
        const next = decks.filter((deck) => deck.id !== id)
        if (next.length === 0) {
          const deck = blankDeck()
          setDecks([deck])
          setActiveId(deck.id)
          return
        }
        setDecks(next)
        if (!next.some((deck) => deck.id === activeId)) setActiveId(next[0].id)
      },
      setClass: (heroClass) =>
        patch((deck) => ({
          ...deck,
          heroClass,
          heroDbfId: DEFAULT_HEROES[heroClass] ?? deck.heroDbfId,
          classChosen: true,
        })),
      chooseClass: (heroClass, format) =>
        patch((deck) => ({
          ...deck,
          heroClass,
          heroDbfId: DEFAULT_HEROES[heroClass] ?? null,
          classChosen: true,
          format: format === 1 || format === 2 ? format : deck.format,
        })),
      saveActive: () => {
        patch((deck) => ({ ...deck, saved: true }))
      },
      setFormat: (format) => patch((deck) => ({ ...deck, format })),
      addCopy: (dbfId) => changeMain(dbfId, 1),
      addCards: (dbfIds) =>
        patch((deck) => {
          const cards = deck.cards.map((entry) => ({ ...entry }))
          for (const dbfId of dbfIds) {
            const found = cards.find((entry) => entry.dbfId === dbfId)
            if (found) found.count += 1
            else cards.push({ dbfId, count: 1 })
          }
          return { ...deck, cards }
        }),
      removeCards: (dbfIds) => {
        const drop = new Set(dbfIds)
        patch((deck) => ({ ...deck, cards: deck.cards.filter((entry) => !drop.has(entry.dbfId)) }))
      },
      removeCopy: (dbfId) => changeMain(dbfId, -1),
      setCards: (cards) => patch((deck) => ({ ...deck, cards })),
      addSide: (dbfId, ownerDbfId) =>
        patch((deck) => {
          const sideboards = deck.sideboards.map((entry) => ({ ...entry }))
          const found = sideboards.find((entry) => entry.dbfId === dbfId && entry.ownerDbfId === ownerDbfId)
          if (found) found.count += 1
          else sideboards.push({ dbfId, count: 1, ownerDbfId })
          return { ...deck, sideboards }
        }),
      removeSide: (dbfId, ownerDbfId) =>
        patch((deck) => ({
          ...deck,
          sideboards: deck.sideboards
            .map((entry) =>
              entry.dbfId === dbfId && entry.ownerDbfId === ownerDbfId ? { ...entry, count: entry.count - 1 } : entry,
            )
            .filter((entry) => entry.count > 0),
        })),
      clearCards: () => patch((deck) => ({ ...deck, cards: [], sideboards: [] })),
      applyImport: (next) =>
        patch((deck) => ({
          ...deck,
          ...next,
          classChosen: true,
          saved: true,
          name: deck.name === "未命名套牌" ? "导入的套牌" : deck.name,
        })),
    }
  }, [decks, activeId])

  return <DeckContext.Provider value={value}>{children}</DeckContext.Provider>
}

export function useDecks(): DeckContextValue {
  const value = useContext(DeckContext)
  if (!value) throw new Error("useDecks 需要放在 DeckProvider 里")
  return value
}

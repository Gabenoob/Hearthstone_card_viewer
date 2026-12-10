import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import type { Card, Locale } from "../types"

const KEY = "jinlu-locale"

type LocaleValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  nameOf: (card: Card) => string
  textOf: (card: Card) => string
  flavorOf: (card: Card) => string
}

const LocaleContext = createContext<LocaleValue | null>(null)

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("zh")
  useEffect(() => {
    const stored = localStorage.getItem(KEY)
    if (stored === "en" || stored === "zh") setLocaleState(stored)
  }, [])
  const setLocale = (next: Locale) => {
    setLocaleState(next)
    localStorage.setItem(KEY, next)
  }
  const value = useMemo<LocaleValue>(
    () => ({
      locale,
      setLocale,
      nameOf: (card) => (locale === "en" ? card.nameEn : card.name),
      textOf: (card) => (locale === "en" ? card.textEn : card.text),
      flavorOf: (card) => (locale === "en" ? card.flavorEn : card.flavor),
    }),
    [locale],
  )
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale(): LocaleValue {
  const value = useContext(LocaleContext)
  if (!value) throw new Error("useLocale 需要放在 LocaleProvider 里")
  return value
}

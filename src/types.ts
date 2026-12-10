export type Locale = "zh" | "en"

export type RuneCost = {
  blood: number
  frost: number
  unholy: number
}

export type Card = {
  id: string
  dbfId: number
  name: string
  nameEn: string
  text: string
  textEn: string
  flavor: string
  flavorEn: string
  cost: number | null
  attack: number | null
  health: number | null
  durability: number | null
  armor: number | null
  rarity: string
  cardClass: string
  classes: string[]
  set: string
  type: string
  races: string[]
  mechanics: string[]
  spellSchool: string | null
  runes: RuneCost | null
  collectible: boolean
  artist: string
  copyOf: number | null
  questReward: string | null
  heroPowerDbfId: number | null
  relatedDbfs: number[]
  py: string
  ini: string
  blob: string
}

export type DeckEntry = {
  dbfId: number
  count: number
}

export type SideEntry = {
  dbfId: number
  count: number
  ownerDbfId: number
}

export type SavedDeck = {
  id: string
  name: string
  heroClass: string
  heroDbfId: number | null
  format: number
  cards: DeckEntry[]
  sideboards: SideEntry[]
  classChosen: boolean
  saved: boolean
  updatedAt: number
}

export type Filters = {
  q: string
  cls: string
  cost: number | null
  type: string
  rarity: string
  set: string
  mech: string
  school: string
  race: string
  scope: "all" | "standard"
  showSkins: boolean
  showRetired: boolean
  showClassic: boolean
  showTokens: boolean
}

export type AddCheck = {
  ok: boolean
  reason?: string
}

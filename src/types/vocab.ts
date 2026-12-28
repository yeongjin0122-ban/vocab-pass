export interface WordItem {
  id: number
  day: number
  word: string
  meaning: string
}

export interface PassedWordEntry extends WordItem {
  passedAt: number
}

export type SortOrder = 'sequential' | 'random'

export type VaultSortOrder = 'recent' | 'day'

export type TabId = 'scope' | 'review' | 'vault'

export interface ReviewSettings {
  selectedDays: number[]
  sortOrder: SortOrder
  skipMeaningOnPass: boolean
  hideVaultMeanings: boolean
  wordRangeEnabled: boolean
  wordRangeStart: number
  wordRangeEnd: number
}

export interface ReviewSession {
  id: number
  source: 'scope' | 'vault' | 'session-passed'
  label: string
  words: WordItem[]
}

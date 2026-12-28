import defaultWordsRaw from '../data/words.json'
import type { PassedWordEntry, ReviewSettings, WordItem } from '../types/vocab'

export const STORAGE_KEYS = {
  WORDS: 'vocabpass:words:v1',
  PASSED: 'vocabpass:passed:v1',
  SETTINGS: 'vocabpass:settings:v1',
} as const

export const DEFAULT_WORDS: WordItem[] = defaultWordsRaw as WordItem[]

export function getUniqueDays(words: WordItem[]): number[] {
  const days = new Set<number>()
  for (const item of words) {
    days.add(item.day)
  }
  return Array.from(days).sort((a, b) => a - b)
}

export function getDefaultSettings(words: WordItem[]): ReviewSettings {
  const days = getUniqueDays(words)
  return {
    selectedDays: days,
    sortOrder: 'sequential',
    skipMeaningOnPass: false,
    hideVaultMeanings: false,
    wordRangeEnabled: false,
    wordRangeStart: 1,
    wordRangeEnd: Math.max(1, words.length),
  }
}

export function loadStoredWords(): { words: WordItem[]; isCustom: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WORDS)
    if (!raw) {
      return { words: DEFAULT_WORDS, isCustom: false }
    }
    const parsed = parseAndValidateWordsJson(raw)
    if (parsed.ok) {
      return { words: parsed.words, isCustom: true }
    }
  } catch {
    // Fallback to default dataset if storage is unavailable or corrupted
  }
  return { words: DEFAULT_WORDS, isCustom: false }
}

export function saveStoredWords(words: WordItem[] | null): void {
  try {
    if (words === null) {
      localStorage.removeItem(STORAGE_KEYS.WORDS)
    } else {
      localStorage.setItem(STORAGE_KEYS.WORDS, JSON.stringify(words))
    }
  } catch {
    // Ignore storage quota errors safely
  }
}

export function loadPassedWords(): PassedWordEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PASSED)
    if (!raw) return []
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    return data
      .filter(
        (item): item is PassedWordEntry =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as PassedWordEntry).id === 'number' &&
          typeof (item as PassedWordEntry).day === 'number' &&
          typeof (item as PassedWordEntry).word === 'string' &&
          typeof (item as PassedWordEntry).meaning === 'string',
      )
      .map((item) => ({
        id: item.id,
        day: item.day,
        word: item.word,
        meaning: item.meaning,
        passedAt: typeof item.passedAt === 'number' ? item.passedAt : Date.now(),
      }))
  } catch {
    return []
  }
}

export function savePassedWords(entries: PassedWordEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PASSED, JSON.stringify(entries))
  } catch {
    // Ignore storage quota errors safely
  }
}

export function loadSettings(words: WordItem[]): ReviewSettings {
  const defaults = getDefaultSettings(words)
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<ReviewSettings>
    const availableDays = new Set(getUniqueDays(words))
    const validSelectedDays = Array.isArray(parsed.selectedDays)
      ? parsed.selectedDays.filter((d) => typeof d === 'number' && availableDays.has(d))
      : defaults.selectedDays

    return {
      selectedDays: validSelectedDays,
      sortOrder: parsed.sortOrder === 'random' ? 'random' : 'sequential',
      skipMeaningOnPass: Boolean(parsed.skipMeaningOnPass),
      hideVaultMeanings: Boolean(parsed.hideVaultMeanings),
      wordRangeEnabled: Boolean(parsed.wordRangeEnabled),
      wordRangeStart:
        typeof parsed.wordRangeStart === 'number' && parsed.wordRangeStart >= 1
          ? Math.floor(parsed.wordRangeStart)
          : 1,
      wordRangeEnd:
        typeof parsed.wordRangeEnd === 'number' && parsed.wordRangeEnd >= 1
          ? Math.floor(parsed.wordRangeEnd)
          : defaults.wordRangeEnd,
    }
  } catch {
    return defaults
  }
}

export function saveSettings(settings: ReviewSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings))
  } catch {
    // Ignore storage quota errors safely
  }
}

export type ValidationResult =
  | { ok: true; words: WordItem[] }
  | { ok: false; error: string }

export function parseAndValidateWordsJson(rawText: string): ValidationResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return {
      ok: false,
      error: '올바른 JSON 형식이 아닙니다. 대괄호([ ])와 쉼표, 큰따옴표를 확인해 주세요.',
    }
  }

  if (!Array.isArray(parsed)) {
    return {
      ok: false,
      error: '단어 데이터는 배열([ ... ]) 형태여야 합니다.',
    }
  }

  if (parsed.length === 0) {
    return {
      ok: false,
      error: '최소 1개 이상의 단어 항목이 필요합니다.',
    }
  }

  const usedIds = new Set<number>()
  let nextFallbackId = 1
  const normalized: WordItem[] = []

  for (let i = 0; i < parsed.length; i++) {
    const row = parsed[i]
    if (typeof row !== 'object' || row === null || Array.isArray(row)) {
      return {
        ok: false,
        error: `${i + 1}번째 항목이 올바른 객체 형식이 아닙니다.`,
      }
    }

    const record = row as Record<string, unknown>
    const dayNum = Number(record.day)
    if (!Number.isInteger(dayNum) || dayNum < 1) {
      return {
        ok: false,
        error: `${i + 1}번째 항목의 "day"는 1 이상의 정수여야 합니다.`,
      }
    }

    const wordStr = typeof record.word === 'string' ? record.word.trim() : ''
    if (!wordStr) {
      return {
        ok: false,
        error: `${i + 1}번째 항목의 "word"가 비어 있습니다.`,
      }
    }

    const meaningStr = typeof record.meaning === 'string' ? record.meaning.trim() : ''
    if (!meaningStr) {
      return {
        ok: false,
        error: `${i + 1}번째 항목의 "meaning"이 비어 있습니다.`,
      }
    }

    let idNum = Number(record.id)
    if (!Number.isInteger(idNum) || idNum < 1 || usedIds.has(idNum)) {
      while (usedIds.has(nextFallbackId)) {
        nextFallbackId++
      }
      idNum = nextFallbackId
      nextFallbackId++
    }
    usedIds.add(idNum)

    normalized.push({
      id: idNum,
      day: dayNum,
      word: wordStr,
      meaning: meaningStr,
    })
  }

  return { ok: true, words: normalized }
}

export function getScopedWords(
  allWords: WordItem[],
  selectedDays: number[],
  wordRangeEnabled: boolean,
  wordRangeStart: number,
  wordRangeEnd: number,
): { pool: WordItem[]; scoped: WordItem[]; effectiveStart: number; effectiveEnd: number } {
  const daySet = new Set(selectedDays)
  const pool = allWords
    .filter((w) => daySet.has(w.day))
    .sort((a, b) => (a.day !== b.day ? a.day - b.day : a.id - b.id))

  if (pool.length === 0) {
    return { pool: [], scoped: [], effectiveStart: 0, effectiveEnd: 0 }
  }

  if (!wordRangeEnabled) {
    return {
      pool,
      scoped: pool,
      effectiveStart: 1,
      effectiveEnd: pool.length,
    }
  }

  const clampedStart = Math.max(1, Math.min(wordRangeStart, pool.length))
  const clampedEnd = Math.max(clampedStart, Math.min(wordRangeEnd, pool.length))
  return {
    pool,
    scoped: pool.slice(clampedStart - 1, clampedEnd),
    effectiveStart: clampedStart,
    effectiveEnd: clampedEnd,
  }
}

export function shuffleWords<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

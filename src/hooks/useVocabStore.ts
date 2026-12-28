import { useCallback, useEffect, useMemo, useState } from 'react'
import type { PassedWordEntry, ReviewSettings, WordItem } from '../types/vocab'
import {
  DEFAULT_WORDS,
  getDefaultSettings,
  getUniqueDays,
  loadPassedWords,
  loadSettings,
  loadStoredWords,
  savePassedWords,
  saveSettings,
  saveStoredWords,
} from '../utils/storage'

export function useVocabStore() {
  const initialWordState = useMemo(() => loadStoredWords(), [])

  const [words, setWords] = useState<WordItem[]>(initialWordState.words)
  const [isCustomDataset, setIsCustomDataset] = useState<boolean>(initialWordState.isCustom)
  const [passedWords, setPassedWords] = useState<PassedWordEntry[]>(() => loadPassedWords())
  const [settings, setSettings] = useState<ReviewSettings>(() =>
    loadSettings(initialWordState.words),
  )

  useEffect(() => {
    savePassedWords(passedWords)
  }, [passedWords])

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  const availableDays = useMemo(() => getUniqueDays(words), [words])

  const updateSettings = useCallback(
    (updater: Partial<ReviewSettings> | ((prev: ReviewSettings) => ReviewSettings)) => {
      setSettings((prev) =>
        typeof updater === 'function' ? updater(prev) : { ...prev, ...updater },
      )
    },
    [],
  )

  const addPassedWord = useCallback((word: WordItem) => {
    setPassedWords((prev) => {
      const normalizedKey = word.word.trim().toLowerCase()
      const existingIndex = prev.findIndex(
        (entry) =>
          entry.id === word.id ||
          (entry.day === word.day && entry.word.trim().toLowerCase() === normalizedKey),
      )

      const updatedEntry: PassedWordEntry = {
        ...word,
        passedAt: Date.now(),
      }

      if (existingIndex >= 0) {
        const next = [...prev]
        next[existingIndex] = updatedEntry
        return next
      }

      return [updatedEntry, ...prev]
    })
  }, [])

  const removePassedWord = useCallback((wordId: number) => {
    setPassedWords((prev) => prev.filter((entry) => entry.id !== wordId))
  }, [])

  const clearPassedWords = useCallback(() => {
    setPassedWords([])
  }, [])

  const replaceWordsDataset = useCallback((nextWords: WordItem[]) => {
    setWords(nextWords)
    setIsCustomDataset(true)
    saveStoredWords(nextWords)
    const nextDays = getUniqueDays(nextWords)
    setSettings((prev) => ({
      ...prev,
      selectedDays: nextDays,
      wordRangeEnabled: false,
      wordRangeStart: 1,
      wordRangeEnd: Math.max(1, nextWords.length),
    }))
  }, [])

  const appendWordsDataset = useCallback(
    (incomingWords: WordItem[]): { addedCount: number; skippedCount: number } => {
      const existingKeys = new Set(
        words.map((w) => `${w.day}::${w.word.trim().toLowerCase()}`),
      )
      let maxId = words.reduce((acc, item) => Math.max(acc, item.id), 0)
      const toAdd: WordItem[] = []
      let skippedCount = 0

      for (const item of incomingWords) {
        const key = `${item.day}::${item.word.trim().toLowerCase()}`
        if (existingKeys.has(key)) {
          skippedCount++
          continue
        }
        existingKeys.add(key)
        maxId += 1
        toAdd.push({
          ...item,
          id: maxId,
        })
      }

      if (toAdd.length > 0) {
        const merged = [...words, ...toAdd]
        setWords(merged)
        setIsCustomDataset(true)
        saveStoredWords(merged)

        const addedDays = getUniqueDays(toAdd)
        setSettings((prev) => {
          const nextDays = Array.from(new Set([...prev.selectedDays, ...addedDays])).sort(
            (a, b) => a - b,
          )
          return {
            ...prev,
            selectedDays: nextDays,
            wordRangeEnd: prev.wordRangeEnabled ? prev.wordRangeEnd : merged.length,
          }
        })
      }

      return { addedCount: toAdd.length, skippedCount }
    },
    [words],
  )

  const resetWordsToDefault = useCallback(() => {
    setWords(DEFAULT_WORDS)
    setIsCustomDataset(false)
    saveStoredWords(null)
    const defaults = getDefaultSettings(DEFAULT_WORDS)
    setSettings((prev) => ({
      ...prev,
      selectedDays: defaults.selectedDays,
      wordRangeEnabled: false,
      wordRangeStart: 1,
      wordRangeEnd: DEFAULT_WORDS.length,
    }))
  }, [])

  return {
    words,
    availableDays,
    isCustomDataset,
    passedWords,
    settings,
    updateSettings,
    addPassedWord,
    removePassedWord,
    clearPassedWords,
    replaceWordsDataset,
    appendWordsDataset,
    resetWordsToDefault,
  }
}

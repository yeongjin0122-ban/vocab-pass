import { useCallback, useMemo, useRef, useState } from 'react'
import { Navigation } from './components/Navigation'
import { PassedVault } from './components/PassedVault'
import { ReviewScreen } from './components/ReviewScreen'
import { ScopeSelector } from './components/ScopeSelector'
import { SettingsModal } from './components/SettingsModal'
import { useVocabStore } from './hooks/useVocabStore'
import type { ReviewSession, TabId, WordItem } from './types/vocab'
import { getScopedWords, shuffleWords } from './utils/storage'

export function App() {
  const {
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
  } = useVocabStore()

  const [activeTab, setActiveTab] = useState<TabId>('scope')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [session, setSession] = useState<ReviewSession | null>(null)
  const sessionCounterRef = useRef(1)

  const currentScoped = useMemo(
    () =>
      getScopedWords(
        words,
        settings.selectedDays,
        settings.wordRangeEnabled,
        settings.wordRangeStart,
        settings.wordRangeEnd,
      ),
    [
      words,
      settings.selectedDays,
      settings.wordRangeEnabled,
      settings.wordRangeStart,
      settings.wordRangeEnd,
    ],
  )

  const launchSession = useCallback(
    (sourceWords: WordItem[], source: ReviewSession['source'], label: string) => {
      if (sourceWords.length === 0) {
        setSession(null)
        setActiveTab('review')
        return
      }

      const orderedWords =
        settings.sortOrder === 'random' ? shuffleWords(sourceWords) : [...sourceWords]

      const nextId = sessionCounterRef.current++
      setSession({
        id: nextId,
        source,
        label,
        words: orderedWords,
      })
      setActiveTab('review')
    },
    [settings.sortOrder],
  )

  const handleSelectTab = useCallback(
    (tab: TabId) => {
      if (tab === 'review' && !session && currentScoped.scoped.length > 0) {
        launchSession(currentScoped.scoped, 'scope', '선택한 범위 복습')
        return
      }
      setActiveTab(tab)
    },
    [session, currentScoped.scoped, launchSession],
  )

  const handleStartFromScope = useCallback(
    (scopedWords: WordItem[], label: string) => {
      launchSession(scopedWords, 'scope', label)
    },
    [launchSession],
  )

  const handleStartFromVault = useCallback(
    (vaultWords: WordItem[], label: string) => {
      launchSession(vaultWords, 'vault', label)
    },
    [launchSession],
  )

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900">
      <Navigation
        activeTab={activeTab}
        passedCount={passedWords.length}
        onSelectTab={handleSelectTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="mx-auto max-w-3xl px-4 pt-5 sm:px-6 sm:pt-7">
        {activeTab === 'scope' && (
          <ScopeSelector
            words={words}
            availableDays={availableDays}
            isCustomDataset={isCustomDataset}
            settings={settings}
            onUpdateSettings={updateSettings}
            onStartReview={handleStartFromScope}
            onReplaceWords={replaceWordsDataset}
            onAppendWords={appendWordsDataset}
            onResetDefault={resetWordsToDefault}
          />
        )}

        {activeTab === 'review' && (
          <ReviewScreen
            key={session?.id ?? 'none'}
            session={session}
            settings={settings}
            onUpdateSettings={updateSettings}
            onPassWord={addPassedWord}
            onRestartSession={launchSession}
            onGoToScope={() => setActiveTab('scope')}
            isModalOpen={isSettingsOpen}
          />
        )}

        {activeTab === 'vault' && (
          <PassedVault
            passedWords={passedWords}
            hideMeanings={settings.hideVaultMeanings}
            onToggleHideMeanings={() =>
              updateSettings({ hideVaultMeanings: !settings.hideVaultMeanings })
            }
            onRemoveWord={removePassedWord}
            onClearAll={clearPassedWords}
            onReviewVaultWords={handleStartFromVault}
            onGoToScope={() => setActiveTab('scope')}
          />
        )}
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        words={words}
        isCustomDataset={isCustomDataset}
        onReplaceWords={replaceWordsDataset}
        onAppendWords={appendWordsDataset}
        onResetDefault={resetWordsToDefault}
      />
    </div>
  )
}

export default App

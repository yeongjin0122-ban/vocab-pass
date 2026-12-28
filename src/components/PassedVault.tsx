import {
  ArrowRight,
  BookmarkCheck,
  Check,
  Clock,
  Eye,
  EyeOff,
  ListOrdered,
  Play,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import type { PassedWordEntry, VaultSortOrder, WordItem } from '../types/vocab'

interface PassedVaultProps {
  passedWords: PassedWordEntry[]
  hideMeanings: boolean
  onToggleHideMeanings: () => void
  onRemoveWord: (wordId: number) => void
  onClearAll: () => void
  onReviewVaultWords: (wordsToReview: WordItem[], label: string) => void
  onGoToScope: () => void
}

export function PassedVault({
  passedWords,
  hideMeanings,
  onToggleHideMeanings,
  onRemoveWord,
  onClearAll,
  onReviewVaultWords,
  onGoToScope,
}: PassedVaultProps) {
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all')
  const [sortBy, setSortBy] = useState<VaultSortOrder>('recent')
  const [confirmClear, setConfirmClear] = useState(false)
  const [peekedIds, setPeekedIds] = useState<Set<number>>(new Set())

  const availableDays = useMemo(() => {
    const map = new Map<number, number>()
    for (const item of passedWords) {
      map.set(item.day, (map.get(item.day) ?? 0) + 1)
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0])
  }, [passedWords])

  // If the selected Day filter has no remaining words, smoothly reset to 'all'
  const effectiveDay =
    selectedDay === 'all' || availableDays.some(([d]) => d === selectedDay) ? selectedDay : 'all'

  const filteredWords = useMemo(() => {
    const base =
      effectiveDay === 'all'
        ? passedWords
        : passedWords.filter((item) => item.day === effectiveDay)

    return [...base].sort((a, b) => {
      if (sortBy === 'recent') {
        return b.passedAt - a.passedAt
      }
      return a.day !== b.day ? a.day - b.day : a.id - b.id
    })
  }, [passedWords, effectiveDay, sortBy])

  const togglePeek = (id: number) => {
    if (!hideMeanings) return
    setPeekedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const handleToggleGlobalHide = () => {
    setPeekedIds(new Set())
    onToggleHideMeanings()
  }

  const handleStartVaultReview = () => {
    if (filteredWords.length === 0) return
    const label =
      effectiveDay === 'all'
        ? `패스 보관함 전체 (${filteredWords.length}개)`
        : `패스 보관함 · Day ${effectiveDay} (${filteredWords.length}개)`
    onReviewVaultWords(filteredWords, label)
  }

  if (passedWords.length === 0) {
    return (
      <div className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center pb-24 text-center md:pb-8">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <BookmarkCheck className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">패스한 단어가 없습니다</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
          복습 중 [모른다 / 패스]를 누른 단어가 이곳에 자동으로 모여 집중 복습할 수 있습니다.
        </p>
        <button
          type="button"
          onClick={onGoToScope}
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
        >
          <span>복습 범위 선택하기</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-28 md:pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
            패스한 단어 보관함
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            헷갈렸던 단어만 빠르게 훑어보거나 바로 다시 복습하세요.
          </p>
        </div>
        <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold tabular-nums text-rose-600">
          총 {passedWords.length}개
        </span>
      </div>

      {/* Primary Review Vault CTA */}
      <button
        type="button"
        id="review-vault-btn"
        onClick={handleStartVaultReview}
        disabled={filteredWords.length === 0}
        className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-bold text-white shadow-[0_8px_22px_rgb(15,23,42,0.14)] transition-all hover:bg-slate-800 active:scale-[0.99] disabled:bg-slate-200 disabled:text-slate-400"
      >
        <Play className="h-4 w-4 fill-current" />
        <span>
          {effectiveDay === 'all'
            ? `보관함 단어 복습하기 (${filteredWords.length}개)`
            : `Day ${effectiveDay} 패스 단어 복습하기 (${filteredWords.length}개)`}
        </span>
      </button>

      {/* Toolbar: Hide/Show Meanings, Sort, Clear All */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            id="toggle-vault-meanings-btn"
            onClick={handleToggleGlobalHide}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
              hideMeanings
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
            }`}
          >
            {hideMeanings ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{hideMeanings ? '뜻 보기' : '뜻 가리기'}</span>
          </button>

          <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
            <button
              type="button"
              id="vault-sort-recent-btn"
              onClick={() => setSortBy('recent')}
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-all ${
                sortBy === 'recent'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>최신순</span>
            </button>
            <button
              type="button"
              id="vault-sort-day-btn"
              onClick={() => setSortBy('day')}
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-all ${
                sortBy === 'day'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ListOrdered className="h-3.5 w-3.5" />
              <span>Day순</span>
            </button>
          </div>
        </div>

        {/* Clear All with inline safe confirm */}
        {confirmClear ? (
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-rose-600">전부 비울까요?</span>
            <button
              type="button"
              id="confirm-clear-vault-btn"
              onClick={() => {
                onClearAll()
                setConfirmClear(false)
              }}
              className="h-8 rounded-lg bg-rose-600 px-2.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              비우기
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="h-8 rounded-lg bg-slate-100 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-200"
            >
              취소
            </button>
          </div>
        ) : (
          <button
            type="button"
            id="clear-vault-btn"
            onClick={() => setConfirmClear(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>전체 비우기</span>
          </button>
        )}
      </div>

      {/* Day Filter Chips */}
      {availableDays.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="보관함 Day 필터">
          <button
            type="button"
            onClick={() => setSelectedDay('all')}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              effectiveDay === 'all'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            전체 ({passedWords.length})
          </button>
          {availableDays.map(([day, count]) => (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                effectiveDay === day
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              Day {day} ({count})
            </button>
          ))}
        </div>
      )}

      {/* Passed Word List */}
      <ul
        id="passed-words-list"
        className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgb(15,23,42,0.03)]"
      >
        {filteredWords.map((item) => {
          const isMeaningHidden = hideMeanings && !peekedIds.has(item.id)
          return (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/70 sm:px-5 sm:py-4"
            >
              <button
                type="button"
                onClick={() => togglePeek(item.id)}
                className="min-w-0 flex-1 text-left focus:outline-none"
              >
                <div className="flex items-center gap-2">
                  <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-500">
                    D{item.day}
                  </span>
                  <span className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-[17px]">
                    {item.word}
                  </span>
                </div>

                <div className="mt-1 pl-0.5">
                  {isMeaningHidden ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-400">
                      탭하여 뜻 확인
                    </span>
                  ) : (
                    <p className="text-sm text-slate-600">{item.meaning}</p>
                  )}
                </div>
              </button>

              <button
                type="button"
                aria-label={`${item.word} 암기 완료`}
                onClick={() => onRemoveWord(item.id)}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-emerald-200/90 bg-emerald-50/70 px-3 text-xs font-semibold text-emerald-700 transition-all hover:bg-emerald-100 active:scale-[0.97]"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span>암기 완료</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

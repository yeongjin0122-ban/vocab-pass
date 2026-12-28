import {
  ArrowDownNarrowWide,
  ChevronDown,
  ChevronUp,
  Database,
  Play,
  Shuffle,
  Sliders,
  Zap,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import type { ReviewSettings, WordItem } from '../types/vocab'
import { getScopedWords } from '../utils/storage'
import { DataImportPanel } from './DataImportPanel'

interface ScopeSelectorProps {
  words: WordItem[]
  availableDays: number[]
  isCustomDataset: boolean
  settings: ReviewSettings
  onUpdateSettings: (updater: Partial<ReviewSettings>) => void
  onStartReview: (scopedWords: WordItem[], label: string) => void
  onReplaceWords: (nextWords: WordItem[]) => void
  onAppendWords: (incomingWords: WordItem[]) => { addedCount: number; skippedCount: number }
  onResetDefault: () => void
}

export function ScopeSelector({
  words,
  availableDays,
  isCustomDataset,
  settings,
  onUpdateSettings,
  onStartReview,
  onReplaceWords,
  onAppendWords,
  onResetDefault,
}: ScopeSelectorProps) {
  const [rangeStartDay, setRangeStartDay] = useState<number>(() => availableDays[0] ?? 1)
  const [rangeEndDay, setRangeEndDay] = useState<number>(
    () => availableDays[availableDays.length - 1] ?? 1,
  )
  const [showDataPanel, setShowDataPanel] = useState(false)

  const effectiveRangeStartDay = availableDays.includes(rangeStartDay)
    ? rangeStartDay
    : (availableDays[0] ?? 1)
  const effectiveRangeEndDay = availableDays.includes(rangeEndDay)
    ? rangeEndDay
    : (availableDays[availableDays.length - 1] ?? 1)

  const dayWordCounts = useMemo(() => {
    const counts = new Map<number, number>()
    for (const w of words) {
      counts.set(w.day, (counts.get(w.day) ?? 0) + 1)
    }
    return counts
  }, [words])

  const { pool, scoped, effectiveStart, effectiveEnd } = useMemo(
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

  const selectedDaySet = useMemo(() => new Set(settings.selectedDays), [settings.selectedDays])
  const allSelected =
    availableDays.length > 0 && settings.selectedDays.length === availableDays.length

  const toggleDay = (day: number) => {
    const next = selectedDaySet.has(day)
      ? settings.selectedDays.filter((d) => d !== day)
      : [...settings.selectedDays, day].sort((a, b) => a - b)

    onUpdateSettings({ selectedDays: next })
  }

  const handleSelectAll = () => {
    onUpdateSettings({ selectedDays: [...availableDays] })
  }

  const handleClearAll = () => {
    onUpdateSettings({ selectedDays: [] })
  }

  const applyDayRange = (startDay: number, endDay: number) => {
    const minDay = Math.min(startDay, endDay)
    const maxDay = Math.max(startDay, endDay)
    const nextDays = availableDays.filter((d) => d >= minDay && d <= maxDay)
    onUpdateSettings({ selectedDays: nextDays })
  }

  const handleRangeStartDayChange = (day: number) => {
    setRangeStartDay(day)
    applyDayRange(day, effectiveRangeEndDay)
  }

  const handleRangeEndDayChange = (day: number) => {
    setRangeEndDay(day)
    applyDayRange(effectiveRangeStartDay, day)
  }

  const handleToggleWordRange = (enabled: boolean) => {
    onUpdateSettings({
      wordRangeEnabled: enabled,
      wordRangeStart: 1,
      wordRangeEnd: Math.max(1, pool.length),
    })
  }

  const handleWordStartChange = (raw: string) => {
    const val = Math.max(1, Number.parseInt(raw, 10) || 1)
    onUpdateSettings({
      wordRangeEnabled: true,
      wordRangeStart: val,
      wordRangeEnd: Math.max(val, settings.wordRangeEnd),
    })
  }

  const handleWordEndChange = (raw: string) => {
    const val = Math.max(1, Number.parseInt(raw, 10) || 1)
    onUpdateSettings({
      wordRangeEnabled: true,
      wordRangeEnd: val,
    })
  }

  const handleStart = () => {
    if (scoped.length === 0) return
    const sortedDays = [...settings.selectedDays].sort((a, b) => a - b)
    const dayLabel =
      sortedDays.length === availableDays.length
        ? '전체 Day'
        : sortedDays.length <= 3
          ? sortedDays.map((d) => `Day ${d}`).join(', ')
          : `Day ${sortedDays[0]} 외 ${sortedDays.length - 1}개`

    const rangeSuffix = settings.wordRangeEnabled
      ? ` (${effectiveStart}~${effectiveEnd}번)`
      : ''

    onStartReview(scoped, `${dayLabel}${rangeSuffix}`)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-28 md:pb-12">
      {/* Page Heading */}
      <div className="flex items-end justify-between gap-3 pt-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
            복습 범위 선택
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            암기한 Day와 단어 구간을 선택해 빠르게 점검하세요.
          </p>
        </div>
        <div className="shrink-0 rounded-full border border-slate-200/80 bg-white px-3 py-1 text-xs font-semibold text-slate-600 tabular-nums shadow-2xs">
          전체 {words.length}개{isCustomDataset ? ' · 커스텀' : ''}
        </div>
      </div>

      {/* Card 1: Day Multi-Select & Day Range */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_14px_rgb(15,23,42,0.03)] sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Day 선택</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600">
                {settings.selectedDays.length}/{availableDays.length} Day
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              원하는 Day를 여러 개 선택하거나 구간을 지정할 수 있습니다.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              id="select-all-days-btn"
              onClick={handleSelectAll}
              disabled={allSelected}
              className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
            >
              전체 선택
            </button>
            <button
              type="button"
              id="clear-all-days-btn"
              onClick={handleClearAll}
              disabled={settings.selectedDays.length === 0}
              className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40"
            >
              전체 해제
            </button>
          </div>
        </div>

        {/* Day Range Quick Picker */}
        {availableDays.length > 1 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-xs font-semibold text-slate-600">Day 구간 빠른 지정</span>
            <div className="flex items-center gap-2">
              <select
                id="day-range-start"
                aria-label="시작 Day"
                value={effectiveRangeStartDay}
                onChange={(e) => handleRangeStartDayChange(Number(e.target.value))}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
              >
                {availableDays.map((d) => (
                  <option key={d} value={d}>
                    Day {d}
                  </option>
                ))}
              </select>
              <span className="text-xs font-medium text-slate-400">~</span>
              <select
                id="day-range-end"
                aria-label="끝 Day"
                value={effectiveRangeEndDay}
                onChange={(e) => handleRangeEndDayChange(Number(e.target.value))}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
              >
                {availableDays.map((d) => (
                  <option key={d} value={d}>
                    Day {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Multi-select Day Chips */}
        <div
          className={
            availableDays.length > 12
              ? 'grid max-h-[264px] grid-cols-3 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-5 sm:gap-2'
              : 'flex flex-wrap gap-2'
          }
          role="group"
          aria-label="Day 다중 선택"
        >
          {availableDays.map((day) => {
            const selected = selectedDaySet.has(day)
            const count = dayWordCounts.get(day) ?? 0
            return (
              <button
                key={day}
                type="button"
                id={`day-chip-${day}`}
                aria-pressed={selected}
                onClick={() => toggleDay(day)}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-2xl border px-2.5 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.97] sm:px-3 sm:text-sm ${
                  selected
                    ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="whitespace-nowrap">Day {day}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${
                    selected ? 'bg-white/15 text-slate-200' : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Card 2: Word Number Range & Sort & Pass Behavior */}
      <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_14px_rgb(15,23,42,0.03)] sm:p-6">
        {/* Word Index Range */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-slate-400" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">단어 번호 범위 지정</h2>
                <p className="text-xs text-slate-500">
                  선택한 Day 내 단어 중 특정 구간만 골라 복습합니다.
                </p>
              </div>
            </div>

            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                id="word-range-toggle"
                checked={settings.wordRangeEnabled}
                disabled={pool.length === 0}
                onChange={(e) => handleToggleWordRange(e.target.checked)}
                className="sr-only"
              />
              <span
                className={`inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.wordRangeEnabled && pool.length > 0 ? 'bg-slate-900' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                    settings.wordRangeEnabled && pool.length > 0
                      ? 'translate-x-5.5'
                      : 'translate-x-0.5'
                  }`}
                />
              </span>
            </label>
          </div>

          {settings.wordRangeEnabled && pool.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <input
                    id="word-range-start-input"
                    type="number"
                    min={1}
                    max={pool.length}
                    value={effectiveStart}
                    onChange={(e) => handleWordStartChange(e.target.value)}
                    aria-label="시작 단어 번호"
                    className="h-10 w-20 rounded-xl border border-slate-200 bg-white px-3 text-center text-sm font-semibold tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                  <span className="text-xs font-medium text-slate-500">번 ~</span>
                  <input
                    id="word-range-end-input"
                    type="number"
                    min={effectiveStart}
                    max={pool.length}
                    value={effectiveEnd}
                    onChange={(e) => handleWordEndChange(e.target.value)}
                    aria-label="끝 단어 번호"
                    className="h-10 w-20 rounded-xl border border-slate-200 bg-white px-3 text-center text-sm font-semibold tabular-nums text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                  <span className="text-xs font-medium text-slate-500">
                    번 <span className="text-slate-400">(최대 {pool.length})</span>
                  </span>
                </div>

                {(effectiveStart !== 1 || effectiveEnd !== pool.length) && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ wordRangeStart: 1, wordRangeEnd: pool.length })
                    }
                    className="text-xs font-semibold text-slate-500 underline decoration-slate-300 underline-offset-4 hover:text-slate-800"
                  >
                    전체 구간
                  </button>
                )}
              </div>

              {scoped.length > 0 && (
                <p className="mt-2.5 text-xs text-slate-500 tabular-nums">
                  미리보기:{' '}
                  <span className="font-semibold text-slate-700">
                    {effectiveStart}. {scoped[0].word}
                  </span>{' '}
                  ~{' '}
                  <span className="font-semibold text-slate-700">
                    {effectiveEnd}. {scoped[scoped.length - 1].word}
                  </span>{' '}
                  ({scoped.length}개)
                </p>
              )}
            </div>
          )}
        </div>

        <hr className="border-slate-100" />

        {/* Sort Order Toggle */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-bold text-slate-900">출제 순서</h2>
            <p className="text-xs text-slate-500">단어를 순서대로 보거나 무작위로 섞습니다.</p>
          </div>
          <div
            className="grid grid-cols-2 rounded-2xl bg-slate-100 p-1 sm:w-auto"
            role="radiogroup"
            aria-label="정렬 옵션"
          >
            <button
              type="button"
              id="sort-sequential-btn"
              role="radio"
              aria-checked={settings.sortOrder === 'sequential'}
              onClick={() => onUpdateSettings({ sortOrder: 'sequential' })}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-all ${
                settings.sortOrder === 'sequential'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ArrowDownNarrowWide className="h-3.5 w-3.5" />
              <span>순서대로</span>
            </button>
            <button
              type="button"
              id="sort-random-btn"
              role="radio"
              aria-checked={settings.sortOrder === 'random'}
              onClick={() => onUpdateSettings({ sortOrder: 'random' })}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-all ${
                settings.sortOrder === 'random'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>랜덤 섞기</span>
            </button>
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* Instant Skip on Pass Quick Toggle */}
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Zap className="h-4 w-4 text-slate-400" />
            <div>
              <div className="text-sm font-bold text-slate-900">
                패스 시 뜻 보지 않고 즉시 넘기기
              </div>
              <p className="text-xs text-slate-500">
                초고속 복습이 필요할 때 뜻을 생략하고 보관함에만 저장합니다.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            id="scope-skip-meaning-toggle"
            checked={settings.skipMeaningOnPass}
            onChange={(e) => onUpdateSettings({ skipMeaningOnPass: e.target.checked })}
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              settings.skipMeaningOnPass ? 'bg-slate-900' : 'bg-slate-200'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                settings.skipMeaningOnPass ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </span>
        </label>
      </section>

      {/* Primary Start Review CTA */}
      <div>
        <button
          type="button"
          id="start-review-btn"
          disabled={scoped.length === 0}
          onClick={handleStart}
          className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-slate-900 px-6 text-base font-bold text-white shadow-[0_10px_24px_rgb(15,23,42,0.16)] transition-all hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
        >
          <Play className="h-4.5 w-4.5 fill-current" />
          <span>
            {scoped.length > 0
              ? `복습 시작 (${scoped.length}개)`
              : '복습할 Day를 1개 이상 선택하세요'}
          </span>
        </button>
      </div>

      {/* Collapsible Bottom Data Replacement Section */}
      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgb(15,23,42,0.03)]">
        <button
          type="button"
          id="toggle-inline-data-panel-btn"
          onClick={() => setShowDataPanel((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-slate-50/70 sm:px-6"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
              <Database className="h-4 w-4" />
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900">단어장 데이터 교체 · 추가</div>
              <div className="text-xs text-slate-500">
                JSON 붙여넣기 또는 .json 파일 업로드 (브라우저에 영구 저장)
              </div>
            </div>
          </div>
          {showDataPanel ? (
            <ChevronUp className="h-4.5 w-4.5 text-slate-400" />
          ) : (
            <ChevronDown className="h-4.5 w-4.5 text-slate-400" />
          )}
        </button>

        {showDataPanel && (
          <div className="border-t border-slate-100 px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
            <DataImportPanel
              words={words}
              isCustomDataset={isCustomDataset}
              onReplaceWords={onReplaceWords}
              onAppendWords={onAppendWords}
              onResetDefault={onResetDefault}
              compact
            />
          </div>
        )}
      </section>
    </div>
  )
}

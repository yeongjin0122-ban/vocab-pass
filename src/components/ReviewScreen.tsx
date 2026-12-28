import {
  ArrowRight,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Eye,
  RotateCcw,
  SlidersHorizontal,
  X,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReviewSession, ReviewSettings, WordItem } from '../types/vocab'

interface ReviewScreenProps {
  session: ReviewSession | null
  settings: ReviewSettings
  onUpdateSettings: (updater: Partial<ReviewSettings>) => void
  onPassWord: (word: WordItem) => void
  onRestartSession: (words: WordItem[], source: ReviewSession['source'], label: string) => void
  onGoToScope: () => void
  isModalOpen: boolean
}

const PASS_PREVIEW_DURATION_MS = 1350

export function ReviewScreen({
  session,
  settings,
  onUpdateSettings,
  onPassWord,
  onRestartSession,
  onGoToScope,
  isModalOpen,
}: ReviewScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [meaningVisible, setMeaningVisible] = useState(false)
  const [passPreviewWord, setPassPreviewWord] = useState<WordItem | null>(null)
  const [knownCount, setKnownCount] = useState(0)
  const [sessionPassed, setSessionPassed] = useState<WordItem[]>([])
  const [isCompleted, setIsCompleted] = useState(false)

  const timerRef = useRef<number | null>(null)

  const clearPassTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => clearPassTimer()
  }, [clearPassTimer])

  const totalCount = session?.words.length ?? 0
  const currentWord =
    session && currentIndex < session.words.length ? session.words[currentIndex] : null

  const advanceToNext = useCallback(() => {
    clearPassTimer()
    setPassPreviewWord(null)
    setMeaningVisible(false)

    setCurrentIndex((prev) => {
      const next = prev + 1
      if (next >= totalCount) {
        setIsCompleted(true)
        return prev
      }
      return next
    })
  }, [clearPassTimer, totalCount])

  const handleKnow = useCallback(() => {
    if (!currentWord || isCompleted) return
    if (passPreviewWord) {
      advanceToNext()
      return
    }
    setKnownCount((c) => c + 1)
    advanceToNext()
  }, [currentWord, isCompleted, passPreviewWord, advanceToNext])

  const handlePass = useCallback(() => {
    if (!currentWord || isCompleted) return
    if (passPreviewWord) {
      advanceToNext()
      return
    }

    onPassWord(currentWord)
    setSessionPassed((prev) =>
      prev.some((item) => item.id === currentWord.id) ? prev : [...prev, currentWord],
    )

    if (settings.skipMeaningOnPass) {
      advanceToNext()
      return
    }

    setPassPreviewWord(currentWord)
    setMeaningVisible(true)
    clearPassTimer()
    timerRef.current = window.setTimeout(() => {
      advanceToNext()
    }, PASS_PREVIEW_DURATION_MS)
  }, [
    currentWord,
    isCompleted,
    passPreviewWord,
    onPassWord,
    settings.skipMeaningOnPass,
    advanceToNext,
    clearPassTimer,
  ])

  const handleCardTap = useCallback(() => {
    if (!currentWord || isCompleted) return
    if (passPreviewWord) {
      advanceToNext()
      return
    }
    setMeaningVisible((v) => !v)
  }, [currentWord, isCompleted, passPreviewWord, advanceToNext])

  // Keyboard shortcuts: Left/1 = Pass, Right/2 = Know, Space = Toggle meaning / Skip preview
  useEffect(() => {
    if (!session || isCompleted || isModalOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return

      if (e.key === 'ArrowLeft' || e.key === '1') {
        e.preventDefault()
        handlePass()
      } else if (e.key === 'ArrowRight' || e.key === '2') {
        e.preventDefault()
        handleKnow()
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault()
        handleCardTap()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [session, isCompleted, isModalOpen, handlePass, handleKnow, handleCardTap])

  // Empty state if no words are available
  if (!session || totalCount === 0) {
    return (
      <div className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center text-center pb-24 md:pb-8">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <SlidersHorizontal className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">선택된 복습 범위가 없습니다</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          범위 선택 탭에서 복습할 Day를 선택하고 시작해 주세요.
        </p>
        <button
          type="button"
          onClick={onGoToScope}
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
        >
          <span>범위 선택으로 이동</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    )
  }

  // Session Completed Screen
  if (isCompleted) {
    const accuracy = totalCount > 0 ? Math.round((knownCount / totalCount) * 100) : 0
    return (
      <div className="mx-auto max-w-lg py-4 pb-28 sm:py-8 md:pb-12">
        <div
          id="review-complete-card"
          className="animate-card-enter rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-[0_8px_30px_rgb(15,23,42,0.05)] sm:p-8"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>

          <p className="mt-4 text-xs font-semibold text-slate-400">{session.label}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            복습을 완료했어요
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {sessionPassed.length > 0
              ? `패스한 ${sessionPassed.length}개 단어가 보관함에 자동 저장되었습니다.`
              : '범위 내 모든 단어를 완벽하게 알고 있어요!'}
          </p>

          {/* Stats Grid */}
          <div className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl bg-slate-50 p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">총 복습</div>
              <div
                id="stat-total"
                className="mt-1 text-2xl font-bold tabular-nums text-slate-900"
              >
                {totalCount}
              </div>
            </div>
            <div className="rounded-2xl bg-emerald-50/70 p-3.5">
              <div className="text-[11px] font-semibold text-emerald-700">안다 (O)</div>
              <div
                id="stat-known"
                className="mt-1 text-2xl font-bold tabular-nums text-emerald-700"
              >
                {knownCount}
              </div>
            </div>
            <div className="rounded-2xl bg-rose-50/70 p-3.5">
              <div className="text-[11px] font-semibold text-rose-700">패스 (X)</div>
              <div
                id="stat-passed"
                className="mt-1 text-2xl font-bold tabular-nums text-rose-600"
              >
                {sessionPassed.length}
              </div>
            </div>
          </div>

          {/* Accuracy bar */}
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-500">암기 정확도</span>
              <span className="font-bold tabular-nums text-slate-800">{accuracy}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${accuracy}%` }}
              />
            </div>
          </div>

          {/* CTAs */}
          <div className="mt-7 space-y-2.5">
            {sessionPassed.length > 0 && (
              <button
                type="button"
                id="review-session-passed-btn"
                onClick={() =>
                  onRestartSession(
                    sessionPassed,
                    'session-passed',
                    `방금 패스한 단어 (${sessionPassed.length}개)`,
                  )
                }
                className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-bold text-white shadow-[0_8px_20px_rgb(15,23,42,0.14)] transition-all hover:bg-slate-800 active:scale-[0.99]"
              >
                <BookmarkCheck className="h-4.5 w-4.5" />
                <span>패스한 단어만 바로 복습하기 ({sessionPassed.length}개)</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                id="review-again-btn"
                onClick={() => onRestartSession(session.words, session.source, session.label)}
                className="inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4 text-slate-400" />
                <span>다시 복습</span>
              </button>
              <button
                type="button"
                id="complete-go-scope-btn"
                onClick={onGoToScope}
                className="inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <span>범위 선택</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const progressPercent = Math.round(((currentIndex + 1) / totalCount) * 100)

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-10.5rem)] max-w-xl flex-col justify-between pb-24 sm:min-h-[calc(100dvh-8.5rem)] md:pb-8">
      <h1 className="sr-only">영단어 빠른 복습</h1>

      {/* Top Progress Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {currentWord && (
              <span
                id="review-word-day"
                className="inline-flex items-center rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white tabular-nums"
              >
                Day {currentWord.day}
              </span>
            )}
            {session.source !== 'scope' && (
              <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600">
                {session.source === 'vault' ? '패스 보관함' : '방금 패스한 단어'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              id="review-instant-skip-toggle"
              onClick={() =>
                onUpdateSettings({ skipMeaningOnPass: !settings.skipMeaningOnPass })
              }
              title="패스 시 뜻 보지 않고 즉시 넘기기"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                settings.skipMeaningOnPass
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
              }`}
            >
              <Zap className="h-3 w-3" />
              <span>즉시 넘김 {settings.skipMeaningOnPass ? 'ON' : 'OFF'}</span>
            </button>

            <span
              id="review-progress-text"
              className="text-sm font-bold tabular-nums text-slate-700"
            >
              {currentIndex + 1} <span className="font-medium text-slate-400">/ {totalCount}</span>
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80"
          role="progressbar"
          aria-valuenow={currentIndex + 1}
          aria-valuemin={1}
          aria-valuemax={totalCount}
        >
          <div
            className="h-full rounded-full bg-slate-900 transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Center Word Card */}
      <div className="my-5 flex flex-1 items-center justify-center sm:my-7">
        {currentWord && (
          <button
            key={`${session.id}-${currentWord.id}-${currentIndex}`}
            type="button"
            id="review-word-card"
            onClick={handleCardTap}
            className="animate-card-enter group relative flex min-h-[270px] w-full flex-col items-center justify-center overflow-hidden rounded-[2rem] border border-slate-200/85 bg-white px-6 py-10 text-center shadow-[0_12px_36px_rgb(15,23,42,0.05)] transition-all duration-150 hover:border-slate-300/90 active:scale-[0.995] focus:outline-none sm:min-h-[340px] sm:px-10"
          >
            {/* English Word */}
            <div
              id="review-current-word"
              className="w-full break-words text-4xl font-bold tracking-[-0.025em] text-slate-900 sm:text-5xl md:text-[54px]"
            >
              {currentWord.word}
            </div>

            {/* Meaning Display Slot (fixed height prevents layout shift) */}
            <div className="mt-7 flex min-h-[60px] w-full flex-col items-center justify-center">
              {passPreviewWord ? (
                <div
                  id="review-pass-meaning"
                  className="animate-meaning-reveal w-full max-w-md rounded-2xl bg-rose-50/90 px-4 py-2.5 text-center"
                >
                  <p className="truncate text-base font-semibold text-rose-700 sm:text-lg">
                    {passPreviewWord.meaning}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-rose-400">
                    패스 보관함에 저장됨 · 탭하면 즉시 이동
                  </p>
                </div>
              ) : meaningVisible ? (
                <div
                  id="review-card-meaning"
                  className="animate-meaning-reveal text-lg font-medium text-slate-600 sm:text-xl"
                >
                  {currentWord.meaning}
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-400 transition-colors group-hover:bg-slate-100 group-hover:text-slate-500">
                  <Eye className="h-3.5 w-3.5" />
                  <span>카드를 탭해 뜻 확인</span>
                </span>
              )}
            </div>

            {/* Bottom auto-advance progress hairline when pass preview is active */}
            {passPreviewWord && (
              <div className="absolute inset-x-0 bottom-0 h-1 bg-rose-100">
                <div
                  className="animate-pass-timer h-full bg-rose-500"
                  style={
                    { '--pass-duration': `${PASS_PREVIEW_DURATION_MS}ms` } as React.CSSProperties
                  }
                />
              </div>
            )}
          </button>
        )}
      </div>

      {/* Bottom 2 Large Action Buttons */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <button
            type="button"
            id="review-pass-btn"
            onClick={handlePass}
            className="flex h-16 flex-col items-center justify-center rounded-2xl border border-rose-200/90 bg-rose-50/85 px-4 text-rose-700 shadow-2xs transition-all hover:bg-rose-100/85 active:scale-[0.97] sm:h-[74px]"
          >
            <div className="flex items-center gap-1.5 text-base font-bold sm:text-lg">
              <X className="h-5 w-5" strokeWidth={2.6} />
              <span>모른다 · 패스</span>
            </div>
            <span className="mt-0.5 hidden font-mono text-[11px] font-medium text-rose-400 sm:inline">
              ← 또는 1
            </span>
          </button>

          <button
            type="button"
            id="review-know-btn"
            onClick={handleKnow}
            className="flex h-16 flex-col items-center justify-center rounded-2xl border border-emerald-200/90 bg-emerald-50/85 px-4 text-emerald-700 shadow-2xs transition-all hover:bg-emerald-100/85 active:scale-[0.97] sm:h-[74px]"
          >
            <div className="flex items-center gap-1.5 text-base font-bold sm:text-lg">
              <Check className="h-5 w-5" strokeWidth={2.6} />
              <span>안다 (O)</span>
            </div>
            <span className="mt-0.5 hidden font-mono text-[11px] font-medium text-emerald-500/80 sm:inline">
              → 또는 2
            </span>
          </button>
        </div>

        <p className="hidden text-center text-[11px] text-slate-400 sm:block">
          단축키: <span className="font-mono font-semibold text-slate-500">← / 1</span> 패스 ·{' '}
          <span className="font-mono font-semibold text-slate-500">→ / 2</span> 안다 ·{' '}
          <span className="font-mono font-semibold text-slate-500">Space</span> 뜻 확인
        </p>
      </div>
    </div>
  )
}

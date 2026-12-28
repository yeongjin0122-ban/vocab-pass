import { Keyboard, X, Zap } from 'lucide-react'
import { useEffect } from 'react'
import type { ReviewSettings, WordItem } from '../types/vocab'
import { DataImportPanel } from './DataImportPanel'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  settings: ReviewSettings
  onUpdateSettings: (updater: Partial<ReviewSettings>) => void
  words: WordItem[]
  isCustomDataset: boolean
  onReplaceWords: (nextWords: WordItem[]) => void
  onAppendWords: (incomingWords: WordItem[]) => { addedCount: number; skippedCount: number }
  onResetDefault: () => void
}

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  words,
  isCustomDataset,
  onReplaceWords,
  onAppendWords,
  onResetDefault,
}: SettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 id="settings-modal-title" className="text-lg font-bold text-slate-900">
              복습 설정 및 단어장 관리
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              모든 설정과 커스텀 단어장은 브라우저에 자동 저장됩니다.
            </p>
          </div>
          <button
            type="button"
            id="close-settings-btn"
            onClick={onClose}
            aria-label="설정 닫기"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Review behavior */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              복습 방식
            </h3>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-2xs ring-1 ring-slate-200/80">
                  <Zap className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    패스 시 뜻 보지 않고 즉시 넘기기
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    켜면 [모른다 / 패스] 클릭 시 뜻을 표시하지 않고 보관함에 저장한 뒤 바로 다음
                    단어로 이동합니다.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                id="modal-skip-meaning-toggle"
                checked={settings.skipMeaningOnPass}
                onChange={(e) => onUpdateSettings({ skipMeaningOnPass: e.target.checked })}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  settings.skipMeaningOnPass ? 'bg-slate-900' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                    settings.skipMeaningOnPass ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </label>

            {/* Keyboard shortcuts info */}
            <div className="rounded-2xl border border-slate-200/70 bg-white px-4 py-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Keyboard className="h-3.5 w-3.5 text-slate-400" />
                <span>키보드 단축키 (복습 화면)</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs text-slate-600">
                <div className="rounded-xl bg-slate-50 px-2.5 py-2 text-center">
                  <div className="font-mono font-bold text-rose-600">← / 1</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">모른다 · 패스</div>
                </div>
                <div className="rounded-xl bg-slate-50 px-2.5 py-2 text-center">
                  <div className="font-mono font-bold text-emerald-600">→ / 2</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">안다 (O)</div>
                </div>
                <div className="rounded-xl bg-slate-50 px-2.5 py-2 text-center">
                  <div className="font-mono font-bold text-slate-700">Space</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">뜻 확인/숨김</div>
                </div>
              </div>
            </div>
          </section>

          {/* Word dataset management */}
          <section className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                단어장 JSON 데이터 교체 · 추가
              </h3>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                현재 {words.length}개 {isCustomDataset ? '(커스텀)' : '(기본)'}
              </span>
            </div>

            <DataImportPanel
              words={words}
              isCustomDataset={isCustomDataset}
              onReplaceWords={onReplaceWords}
              onAppendWords={onAppendWords}
              onResetDefault={onResetDefault}
            />
          </section>
        </div>
      </div>
    </div>
  )
}

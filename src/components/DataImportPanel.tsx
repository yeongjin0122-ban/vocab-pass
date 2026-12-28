import { AlertCircle, CheckCircle2, Download, FileJson, RotateCcw, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import type { WordItem } from '../types/vocab'
import { DEFAULT_WORDS, parseAndValidateWordsJson } from '../utils/storage'

interface DataImportPanelProps {
  words: WordItem[]
  isCustomDataset: boolean
  onReplaceWords: (nextWords: WordItem[]) => void
  onAppendWords: (incomingWords: WordItem[]) => { addedCount: number; skippedCount: number }
  onResetDefault: () => void
  compact?: boolean
}

const SAMPLE_JSON = `[
  { "id": 1, "day": 1, "word": "resilient", "meaning": "회복력 있는, 탄력 있는" },
  { "id": 2, "day": 1, "word": "pragmatic", "meaning": "실용적인, 현실적인" },
  { "id": 3, "day": 2, "word": "articulate", "meaning": "분명히 표현하다; 또렷한" }
]`

export function DataImportPanel({
  words,
  isCustomDataset,
  onReplaceWords,
  onAppendWords,
  onResetDefault,
  compact = false,
}: DataImportPanelProps) {
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace')
  const [jsonInput, setJsonInput] = useState('')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  )
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const applyRawJson = (rawText: string, mode: 'replace' | 'append') => {
    const trimmed = rawText.trim()
    if (!trimmed) {
      setFeedback({ type: 'error', message: 'JSON 텍스트를 입력하거나 파일을 선택해 주세요.' })
      return
    }

    const result = parseAndValidateWordsJson(trimmed)
    if (!result.ok) {
      setFeedback({ type: 'error', message: result.error })
      return
    }

    if (mode === 'replace') {
      onReplaceWords(result.words)
      setFeedback({
        type: 'success',
        message: `단어장을 교체했습니다. 총 ${result.words.length}개 단어가 저장되었습니다.`,
      })
    } else {
      const { addedCount, skippedCount } = onAppendWords(result.words)
      setFeedback({
        type: 'success',
        message:
          skippedCount > 0
            ? `${addedCount}개 단어를 추가했습니다. (중복 ${skippedCount}개 제외)`
            : `${addedCount}개 단어를 기존 단어장에 추가했습니다.`,
      })
    }
    setJsonInput('')
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      setJsonInput(text)
      applyRawJson(text, importMode)
    } catch {
      setFeedback({ type: 'error', message: '파일을 읽는 중 오류가 발생했습니다.' })
    } finally {
      event.target.value = ''
    }
  }

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(words, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'words.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleReset = () => {
    onResetDefault()
    setFeedback({
      type: 'success',
      message: `기본 단어장(총 ${DEFAULT_WORDS.length.toLocaleString()}개)으로 복원했습니다.`,
    })
  }

  return (
    <div className="space-y-4">
      {/* Mode selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setImportMode('replace')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              importMode === 'replace'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            단어장 교체
          </button>
          <button
            type="button"
            onClick={() => setImportMode('append')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              importMode === 'append'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            기존에 추가
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setJsonInput(SAMPLE_JSON)
            setFeedback(null)
          }}
          className="text-xs font-medium text-slate-500 underline decoration-slate-300 underline-offset-4 hover:text-slate-800"
        >
          예시 JSON 넣기
        </button>
      </div>

      {/* File Upload */}
      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
          id={compact ? 'scope-json-file-input' : 'modal-json-file-input'}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-100/70"
        >
          <Upload className="h-4 w-4 text-slate-500" />
          <span>.json 파일 업로드하여 바로 {importMode === 'replace' ? '교체' : '추가'}</span>
        </button>
      </div>

      {/* JSON Textarea */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor={compact ? 'scope-json-textarea' : 'modal-json-textarea'}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600"
          >
            <FileJson className="h-3.5 w-3.5 text-slate-400" />
            <span>JSON 텍스트 직접 붙여넣기</span>
          </label>
          <span className="text-[11px] text-slate-400">
            필수 키: day, word, meaning
          </span>
        </div>
        <textarea
          id={compact ? 'scope-json-textarea' : 'modal-json-textarea'}
          value={jsonInput}
          onChange={(e) => {
            setJsonInput(e.target.value)
            if (feedback) setFeedback(null)
          }}
          rows={compact ? 4 : 5}
          placeholder='[{"id": 1, "day": 1, "word": "abandon", "meaning": "버리다, 포기하다"}]'
          spellCheck={false}
          className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
        />
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800'
              : 'bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          id={compact ? 'scope-json-apply-btn' : 'modal-json-apply-btn'}
          onClick={() => applyRawJson(jsonInput, importMode)}
          className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 active:scale-[0.99]"
        >
          {importMode === 'replace' ? '붙여넣은 JSON으로 교체' : '붙여넣은 JSON 추가'}
        </button>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" />
          <span>내보내기</span>
        </button>

        {isCustomDataset && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>기본 복원</span>
          </button>
        )}
      </div>
    </div>
  )
}

import { BookmarkX, Layers, PlayCircle, Settings } from 'lucide-react'
import type { TabId } from '../types/vocab'

interface NavigationProps {
  activeTab: TabId
  passedCount: number
  onSelectTab: (tab: TabId) => void
  onOpenSettings: () => void
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Layers }[] = [
  { id: 'scope', label: '범위 선택', icon: Layers },
  { id: 'review', label: '복습하기', icon: PlayCircle },
  { id: 'vault', label: '패스한 단어', icon: BookmarkX },
]

export function Navigation({
  activeTab,
  passedCount,
  onSelectTab,
  onOpenSettings,
}: NavigationProps) {
  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:h-16 sm:px-6">
          <button
            type="button"
            id="brand-home-btn"
            onClick={() => onSelectTab('scope')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold tracking-tight text-white shadow-xs">
              VP
            </span>
            <div className="flex flex-col">
              <span className="text-[15px] font-bold tracking-tight text-slate-900 leading-tight">
                VocabPass
              </span>
              <span className="text-[11px] font-medium text-slate-400 leading-tight">
                빠른 영단어 복습
              </span>
            </div>
          </button>

          {/* Desktop / Tablet Top Tabs */}
          <nav
            aria-label="주요 메뉴"
            className="hidden items-center gap-1 rounded-2xl bg-slate-100/90 p-1 md:flex"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id
              return (
                <button
                  key={id}
                  id={`desktop-tab-${id}`}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  className={`relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={isActive ? 2.2 : 1.9} />
                  <span>{label}</span>
                  {id === 'vault' && (
                    <span
                      id="desktop-passed-badge"
                      className={`ml-0.5 inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums leading-none transition-colors ${
                        passedCount > 0
                          ? 'bg-rose-500 text-white'
                          : 'bg-slate-200/90 text-slate-500'
                      }`}
                    >
                      {passedCount}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Settings Button */}
          <button
            type="button"
            id="open-settings-btn"
            onClick={onOpenSettings}
            aria-label="설정 및 단어장 관리"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
          >
            <Settings className="h-4 w-4 text-slate-500" />
            <span className="hidden sm:inline">설정 · 데이터</span>
          </button>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="하단 탭 메뉴"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-3 px-2 pt-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                id={`mobile-tab-${id}`}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] font-semibold transition-colors ${
                  isActive ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <div className="relative flex items-center justify-center">
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.3 : 1.8} />
                  {id === 'vault' && (
                    <span
                      id="mobile-passed-badge"
                      className={`absolute -right-4 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full px-1 py-0.5 text-[10px] font-bold tabular-nums leading-none ${
                        passedCount > 0
                          ? 'bg-rose-500 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {passedCount}
                    </span>
                  )}
                </div>
                <span>{label}</span>
                {isActive && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-slate-900" />
                )}
              </button>
            )
          })}
        </div>
      </nav>
    </>
  )
}

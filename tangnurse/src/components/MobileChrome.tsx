import {
  BookOpen,
  CalendarDays,
  MessageCircle,
  Package,
  RefreshCw,
  ShoppingBasket,
  type LucideIcon,
} from 'lucide-react'
import type { ViewKey } from '../types'
import { content } from '../content'

const tabs: { key: ViewKey; label: string; icon: LucideIcon }[] = [
  { key: 'plan', label: content.nav.plan, icon: CalendarDays },
  { key: 'recipes', label: content.nav.recipes, icon: BookOpen },
  { key: 'groceries', label: content.nav.groceries, icon: ShoppingBasket },
  { key: 'pantry', label: content.nav.pantry, icon: Package },
  { key: 'ask', label: content.nav.ask, icon: MessageCircle },
]

export function MobileHeader({ onSendWeek }: { onSendWeek: () => void }) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-oat bg-linen/90 px-4 py-2.5 backdrop-blur-md md:hidden">
      <div className="flex min-w-0 items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-herb font-display text-[13px] font-bold text-white">
          糖
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-[14.5px] font-semibold leading-tight">
            {content.brand}
          </p>
          <p className="truncate text-[10px] text-ink/45">{content.household}</p>
        </div>
      </div>
      <button
        onClick={onSendWeek}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-herb px-3 py-1.5 text-[11.5px] font-medium text-white transition-colors active:bg-herb/90"
      >
        <RefreshCw size={11} />
        同步采购单
      </button>
    </header>
  )
}

export function MobileTabBar({ view, onView }: { view: ViewKey; onView: (v: ViewKey) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 h-16 border-t border-oat bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <ul className="grid h-16 grid-cols-5">
        {tabs.map(({ key, label, icon: Icon }) => {
          const active = view === key
          return (
            <li key={key}>
              <button
                onClick={() => onView(key)}
                aria-current={active ? 'page' : undefined}
                className={`flex h-full w-full flex-col items-center justify-center gap-1 text-[10.5px] transition-colors ${
                  active ? 'font-medium text-herb' : 'text-ink/45'
                }`}
              >
                <Icon size={19} strokeWidth={active ? 2.4 : 1.8} />
                {label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

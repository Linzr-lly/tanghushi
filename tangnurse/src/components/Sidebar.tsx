import { BookOpen, CalendarDays, MessageCircle, Package, ShoppingBasket, Send, type LucideIcon } from 'lucide-react'
import type { ViewKey } from '../types'
import { content } from '../content'

interface Props {
  view: ViewKey
  onView: (v: ViewKey) => void
  plannedCount: number
  onSendWeek: () => void
}

const navItems: { key: ViewKey; label: string; icon: LucideIcon }[] = [
  { key: 'plan', label: content.nav.plan, icon: CalendarDays },
  { key: 'recipes', label: content.nav.recipes, icon: BookOpen },
  { key: 'groceries', label: content.nav.groceries, icon: ShoppingBasket },
  { key: 'pantry', label: content.nav.pantry, icon: Package },
  { key: 'ask', label: content.nav.ask, icon: MessageCircle },
]

export default function Sidebar({ view, onView, plannedCount, onSendWeek }: Props) {
  return (
    <aside className="sticky top-0 hidden h-screen w-[236px] shrink-0 flex-col border-r border-oat bg-white/45 md:flex">
      <div className="px-5 pb-5 pt-6">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-herb font-display text-[15px] font-bold text-white">
            糖
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-[16px] font-semibold leading-tight">
              {content.brand}
            </p>
            <p className="truncate text-[10.5px] text-ink/45">{content.sidebar.tagline}</p>
          </div>
        </div>

        <div className="mt-5 rounded-slot bg-linen px-3 py-2.5">
          <p className="text-[10.5px] text-ink/40">当前厨房</p>
          <p className="mt-0.5 truncate text-[12.5px] font-medium">{content.household}</p>
        </div>
      </div>

      <nav className="space-y-1 px-3">
        {navItems.map(({ key, label, icon: Icon }) => {
          const active = view === key
          return (
            <button
              key={key}
              onClick={() => onView(key)}
              className={`flex w-full items-center gap-2.5 rounded-slot px-3 py-2.5 text-[13px] transition-colors ${
                active
                  ? 'bg-herb/10 font-medium text-herb'
                  : 'text-ink/55 hover:bg-oat/50 hover:text-ink'
              }`}
            >
              <Icon size={16} strokeWidth={active ? 2.3 : 1.9} />
              {label}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-herb" />}
            </button>
          )
        })}
      </nav>

      <div className="mt-auto p-3">
        <div className="rounded-slot bg-linen px-3 py-3">
          <p className="text-[10.5px] text-ink/40">{content.sidebar.plannedLabel}</p>
          <p className="mt-0.5 font-mono text-[19px] font-medium leading-none">
            {plannedCount}
            <span className="ml-1 text-[10.5px] font-normal text-ink/35">/ 21 餐</span>
          </p>
        </div>

        <button
          onClick={onSendWeek}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full bg-herb py-2.5 text-[12.5px] font-medium text-white transition-colors hover:bg-herb/90"
        >
          <Send size={12} />
          {content.sidebar.sendWeek}
        </button>

        <p className="mt-4 text-center text-[9.5px] text-ink/30">
          <a
            href="https://vibefather.ai/t/meal-planner-grocery-list-app"
            target="_blank"
            rel="noreferrer"
            className="hover:text-ink/50"
          >
            Template by VibeFather
          </a>
        </p>
      </div>
    </aside>
  )
}

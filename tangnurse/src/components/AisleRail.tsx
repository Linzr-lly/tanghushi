import type { GroceryItem } from '../types'
import GroceryList from './GroceryList'

interface Props {
  items: GroceryItem[]
  onToggle: (id: string) => void
  onSendWeek: () => void
}

export default function AisleRail({ items, onToggle, onSendWeek }: Props) {
  const remaining = items.filter((i) => !i.checked).length

  return (
    <aside className="sticky top-0 hidden h-screen w-[320px] shrink-0 flex-col border-l border-oat bg-white/35 lg:flex">
      <header className="border-b border-oat px-4 py-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[17px] font-semibold">采购清单</h2>
          <span className="rounded-full bg-herb/10 px-2.5 py-1 font-mono text-[11px] font-medium text-herb">
            {remaining}
          </span>
        </div>
        <p className="mt-0.5 text-[11.5px] text-ink/45">按超市货架分组，一趟买齐</p>
      </header>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        <GroceryList items={items} onToggle={onToggle} compact />
      </div>

      <footer className="border-t border-oat p-3">
        <button
          onClick={onSendWeek}
          className="w-full rounded-full bg-herb py-2.5 text-[12.5px] font-medium text-white transition-colors hover:bg-herb/90"
        >
          整周生成采购单
        </button>
      </footer>
    </aside>
  )
}

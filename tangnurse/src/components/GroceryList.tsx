import { Check } from 'lucide-react'
import type { Aisle, GroceryItem } from '../types'
import { aisleOrder, aisles } from '../content'
import { formatAmount } from '../utils'

interface Props {
  items: GroceryItem[]
  onToggle: (id: string) => void
  compact?: boolean
}

export default function GroceryList({ items, onToggle, compact }: Props) {
  const groups = aisleOrder
    .map((aisle: Aisle) => ({ aisle, rows: items.filter((i) => i.aisle === aisle) }))
    .filter((g) => g.rows.length > 0)

  if (items.length === 0) {
    return (
      <div className="rounded-slot border border-dashed border-oat bg-white/60 px-4 py-10 text-center">
        <p className="text-[13px] font-medium text-ink/55">清单是空的</p>
        <p className="mt-1 text-[11.5px] text-ink/40">
          回计划页点「整周生成采购单」，食材会按货架排好
        </p>
      </div>
    )
  }

  return (
    <div className={compact ? 'space-y-2.5' : 'grid gap-3 md:grid-cols-2'}>
      {groups.map(({ aisle, rows }) => {
        const left = rows.filter((r) => !r.checked).length
        return (
          <section key={aisle} className="overflow-hidden rounded-slot border border-oat bg-white">
            <header className="flex items-center justify-between border-b border-oat/60 px-3 py-2">
              <span className="text-[11.5px] font-semibold tracking-wide text-ink/70">
                {aisles[aisle].label}
              </span>
              <span className="font-mono text-[10.5px] text-ink/35">
                {left}/{rows.length}
              </span>
            </header>
            <ul>
              {rows.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => onToggle(item.id)}
                    className={`flex w-full items-center gap-2.5 px-3 text-left transition-colors hover:bg-linen/70 ${
                      compact ? 'py-1.5' : 'py-2.5'
                    }`}
                  >
                    <span
                      className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[6px] border transition-colors duration-200 ${
                        item.checked ? 'border-herb bg-herb text-white' : 'border-oat text-transparent'
                      }`}
                    >
                      <Check size={11} strokeWidth={3} />
                    </span>
                    <span
                      className={`min-w-0 flex-1 truncate text-[13px] transition-colors duration-200 ${
                        item.checked ? 'text-ink/30 line-through' : 'text-ink/80'
                      }`}
                    >
                      {item.name}
                      {item.custom && (
                        <span className="ml-1.5 rounded-full bg-oat/70 px-1.5 py-0.5 text-[9.5px] text-ink/40">
                          自定义
                        </span>
                      )}
                    </span>
                    <span
                      className={`shrink-0 font-mono text-[11px] tabular-nums transition-colors duration-200 ${
                        item.checked ? 'text-ink/25' : 'text-ink/45'
                      }`}
                    >
                      {formatAmount(item.amount)} {item.unit}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

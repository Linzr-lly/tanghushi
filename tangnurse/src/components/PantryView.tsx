import { AlertTriangle, Package } from 'lucide-react'
import type { PantryItem } from '../types'

interface Props {
  items: PantryItem[]
  onToggle: (id: string) => void
}

export default function PantryView({ items, onToggle }: Props) {
  const low = items.filter((i) => i.stock === 'low')

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-semibold leading-tight md:text-[28px]">储物柜</h1>
        <p className="mt-1 text-[13px] text-ink/55">家里常备的调料与主食</p>
      </header>

      {low.length > 0 && (
        <div className="flex items-start gap-3 rounded-card border border-tomato/20 bg-tomato/[0.06] px-4 py-3.5">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-tomato" />
          <div>
            <p className="text-[13px] font-semibold text-tomato">需要补货</p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-ink/55">
              {low.map((i) => i.name).join('、')} 已经见底，下次采购记得带上。
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => {
          const isLow = item.stock === 'low'
          return (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-slot border border-oat bg-white px-4 py-3"
            >
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                  isLow ? 'bg-tomato/10 text-tomato' : 'bg-herb/10 text-herb'
                }`}
              >
                <Package size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{item.name}</p>
                <p className={`mt-0.5 text-[11.5px] ${isLow ? 'text-tomato' : 'text-herb'}`}>
                  {isLow ? '快用完了' : '库存充足'}
                </p>
              </div>
              <button
                onClick={() => onToggle(item.id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
                  isLow
                    ? 'border-tomato/25 bg-tomato/[0.07] text-tomato hover:bg-tomato/15'
                    : 'border-herb/20 bg-herb/[0.07] text-herb hover:bg-herb/15'
                }`}
              >
                {isLow ? '标记为有货' : '标记为见底'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { Aisle, GroceryItem } from '../types'
import { aisleOrder, aisles } from '../content'
import GroceryList from './GroceryList'

interface Props {
  items: GroceryItem[]
  onToggle: (id: string) => void
  onClearChecked: () => void
  onAdd: (name: string, aisle: Aisle) => void
}

export default function GroceriesView({ items, onToggle, onClearChecked, onAdd }: Props) {
  const [name, setName] = useState('')
  const [aisle, setAisle] = useState<Aisle>('produce')

  const remaining = items.filter((i) => !i.checked).length
  const checked = items.length - remaining

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    onAdd(trimmed, aisle)
    setName('')
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold leading-tight md:text-[28px]">采购清单</h1>
          <p className="mt-1 text-[13px] text-ink/55">按超市货架分组，一趟买齐</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-herb/10 px-3 py-1.5 font-mono text-[12px] font-medium text-herb">
            {remaining} 项待购
          </span>
          <button
            onClick={onClearChecked}
            disabled={checked === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-oat bg-white px-3 py-1.5 text-[12px] font-medium text-ink/60 transition-colors hover:text-ink disabled:opacity-40"
          >
            <Trash2 size={12} />
            清除已购
          </button>
        </div>
      </header>

      <GroceryList items={items} onToggle={onToggle} />

      <div className="rounded-slot border border-oat bg-white p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder="添加自定义项，比如：无糖酸奶"
            className="min-w-0 flex-1 rounded-full border border-oat bg-linen px-4 py-2 text-[13px] outline-none transition-colors placeholder:text-ink/35 focus:border-herb/40"
          />
          <select
            value={aisle}
            onChange={(e) => setAisle(e.target.value as Aisle)}
            aria-label="选择货架"
            className="rounded-full border border-oat bg-linen px-3 py-2 text-[13px] text-ink/70 outline-none focus:border-herb/40"
          >
            {aisleOrder.map((a) => (
              <option key={a} value={a}>
                {aisles[a].label}
              </option>
            ))}
          </select>
          <button
            onClick={submit}
            disabled={!name.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-herb px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-herb/90 disabled:opacity-40"
          >
            <Plus size={14} />
            添加
          </button>
        </div>
      </div>
    </div>
  )
}

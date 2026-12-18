import { useEffect, useState } from 'react'
import { Check, Clock, Flame, Leaf, Minus, Plus, Sparkles } from 'lucide-react'
import type { Recipe } from '../types'
import { aisles, content } from '../content'
import { formatAmount } from '../utils'
import Sheet from './Sheet'

const giTone: Record<Recipe['nutrition']['gi'], string> = {
  low: 'bg-herb/12 text-herb',
  medium: 'bg-amber-500/15 text-amber-700',
  high: 'bg-tomato/15 text-tomato',
}

interface Props {
  recipe: Recipe | null
  onClose: () => void
}

export default function RecipeSheet({ recipe, onClose }: Props) {
  const [multiplier, setMultiplier] = useState(1)
  const [tab, setTab] = useState<'ingredients' | 'steps'>('ingredients')
  const [done, setDone] = useState<Set<number>>(new Set())

  useEffect(() => {
    if (!recipe) return
    setMultiplier(1)
    setTab('ingredients')
    setDone(new Set())
  }, [recipe])

  if (!recipe) return null

  const servings = recipe.baseServings * multiplier

  const toggle = (i: number) => {
    setDone((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={recipe.name}
      subtitle={recipe.tags.join(' · ')}
    >
      <img
        src={recipe.image}
        alt={recipe.alt}
        className="aspect-[16/9] w-full rounded-slot object-cover"
      />

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-linen px-3 py-1.5 text-[12px] text-ink/65">
          <Clock size={13} />共 <span className="font-mono font-medium">{recipe.prepMinutes + recipe.cookMinutes}</span> 分钟
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-linen px-3 py-1.5 text-[12px] text-ink/65">
          <Flame size={13} />备料 <span className="font-mono">{recipe.prepMinutes}</span> · 烹饪{' '}
          <span className="font-mono">{recipe.cookMinutes}</span>
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 rounded-slot border border-oat bg-linen/70 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[12.5px] font-medium">份数</p>
          <p className="text-[11.5px] text-ink/45">食材用量随份数自动换算</p>
        </div>
        <div className="flex shrink-0 items-center rounded-full border border-oat bg-white p-1">
          <button
            onClick={() => setMultiplier((m) => Math.max(1, m - 1))}
            disabled={multiplier <= 1}
            aria-label="减少份数"
            className="rounded-full p-1.5 text-ink/60 transition-colors hover:bg-oat disabled:opacity-25 disabled:hover:bg-transparent"
          >
            <Minus size={14} />
          </button>
          <span className="w-16 text-center font-mono text-[13px] font-medium tabular-nums">
            {multiplier}×
            <span className="ml-1 text-[11px] font-normal text-ink/40">{servings}人</span>
          </span>
          <button
            onClick={() => setMultiplier((m) => Math.min(6, m + 1))}
            disabled={multiplier >= 6}
            aria-label="增加份数"
            className="rounded-full p-1.5 text-ink/60 transition-colors hover:bg-oat disabled:opacity-25 disabled:hover:bg-transparent"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* 控糖营养卡片 */}
      <div className="mt-4 rounded-card border border-herb/20 bg-herb/[0.04] p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-herb">
            <Leaf size={14} /> {content.nutrition.title}
          </p>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${giTone[recipe.nutrition.gi]}`}
          >
            {content.nutrition.gi[recipe.nutrition.gi]} · {content.nutrition.giHint[recipe.nutrition.gi]}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2">
          {([
            ['calories', content.nutrition.calories, recipe.nutrition.calories, content.nutrition.kcal],
            ['carbs', content.nutrition.carbs, recipe.nutrition.carbs, content.nutrition.gram],
            ['fiber', content.nutrition.fiber, recipe.nutrition.fiber, content.nutrition.gram],
            ['protein', content.nutrition.protein, recipe.nutrition.protein, content.nutrition.gram],
          ] as const).map(([key, label, value, unit]) => (
            <div key={key} className="rounded-slot bg-white px-2 py-2 text-center">
              <p className="font-mono text-[17px] font-semibold leading-none text-ink">{value}</p>
              <p className="mt-1 text-[10px] text-ink/45">{label}</p>
              <p className="text-[9px] text-ink/30">{unit}/份</p>
            </div>
          ))}
        </div>

        <div className="mt-3 space-y-2">
          <div className="flex gap-2 rounded-slot bg-white px-3 py-2.5">
            <Sparkles size={13} className="mt-0.5 shrink-0 text-herb" />
            <div>
              <p className="text-[11px] font-semibold text-herb">{content.nutrition.tipTitle}</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink/70">{recipe.diabetesTip}</p>
            </div>
          </div>
          {recipe.swapNote && (
            <div className="flex gap-2 rounded-slot bg-linen px-3 py-2.5">
              <Leaf size={13} className="mt-0.5 shrink-0 text-ink/40" />
              <div>
                <p className="text-[11px] font-semibold text-ink/60">{content.nutrition.swapTitle}</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink/55">{recipe.swapNote}</p>
              </div>
            </div>
          )}
        </div>

        <p className="mt-2.5 text-center text-[9.5px] text-ink/30">{content.nutrition.disclaimer}</p>
      </div>

      <div className="mt-4 flex gap-1 rounded-full bg-linen p-1">
        <button
          onClick={() => setTab('ingredients')}
          className={`flex-1 rounded-full py-1.5 text-[12.5px] font-medium transition-colors ${
            tab === 'ingredients' ? 'bg-white text-ink' : 'text-ink/50 hover:text-ink/70'
          }`}
        >
          食材
        </button>
        <button
          onClick={() => setTab('steps')}
          className={`flex-1 rounded-full py-1.5 text-[12.5px] font-medium transition-colors ${
            tab === 'steps' ? 'bg-white text-ink' : 'text-ink/50 hover:text-ink/70'
          }`}
        >
          烹饪步骤
          <span className="ml-1 font-mono text-[11px] text-ink/35">
            {done.size}/{recipe.steps.length}
          </span>
        </button>
      </div>

      {tab === 'ingredients' ? (
        <ul className="mt-1">
          {recipe.ingredients.map((ing) => (
            <li
              key={ing.id}
              className="flex items-center justify-between gap-3 border-b border-oat/60 py-2.5 last:border-0"
            >
              <span className="flex min-w-0 items-center gap-2 text-[13.5px]">
                <span className="truncate">{ing.name}</span>
                <span className="shrink-0 rounded-full bg-linen px-1.5 py-0.5 text-[10px] text-ink/40">
                  {aisles[ing.aisle].short}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[12.5px] tabular-nums text-ink/60 transition-all duration-200">
                {formatAmount(ing.amount * multiplier)} {ing.unit}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <ol className="mt-1">
          {recipe.steps.map((step, i) => {
            const checked = done.has(i)
            return (
              <li key={i}>
                <button onClick={() => toggle(i)} className="flex w-full gap-3 py-2.5 text-left">
                  <span
                    className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors ${
                      checked ? 'border-herb bg-herb text-white' : 'border-oat text-transparent'
                    }`}
                  >
                    <Check size={12} strokeWidth={3} />
                  </span>
                  <span className="flex-1">
                    <span className="mr-1.5 font-mono text-[11px] text-ink/35">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`text-[13.5px] leading-relaxed transition-colors ${
                        checked ? 'text-ink/30 line-through' : 'text-ink/80'
                      }`}
                    >
                      {step}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      )}
    </Sheet>
  )
}

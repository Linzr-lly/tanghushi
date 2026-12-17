import { Check } from 'lucide-react'
import type { DayKey, MealType } from '../types'
import { days, meals } from '../content'
import { recipes } from '../data/mealSeed'
import Sheet from './Sheet'

interface Props {
  open: boolean
  day: DayKey | null
  meal: MealType | null
  currentRecipeId: string
  onPick: (recipeId: string) => void
  onClose: () => void
}

export default function SwapSheet({ open, day, meal, currentRecipeId, onPick, onClose }: Props) {
  const dayLabel = days.find((d) => d.key === day)?.label ?? ''
  const mealLabel = meal ? meals[meal] : ''

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="换一道菜"
      subtitle={`${dayLabel} ${mealLabel} · 从 6 道家常菜里挑一道`}
    >
      <div className="grid gap-2.5 sm:grid-cols-2">
        {recipes.map((recipe) => {
          const current = recipe.id === currentRecipeId
          return (
            <button
              key={recipe.id}
              onClick={() => onPick(recipe.id)}
              className={`flex items-center gap-3 rounded-slot border p-2 text-left transition-colors ${
                current ? 'border-herb bg-herb/[0.06]' : 'border-oat hover:border-herb/40'
              }`}
            >
              <img
                src={recipe.image}
                alt={recipe.alt}
                loading="lazy"
                className="h-14 w-14 shrink-0 rounded-lg object-cover"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-[13.5px] font-semibold">
                  {recipe.name}
                </span>
                <span className="mt-0.5 block text-[11px] text-ink/45">
                  <span className="font-mono">{recipe.prepMinutes + recipe.cookMinutes}</span> 分钟 ·{' '}
                  {recipe.tags[0]}
                </span>
              </span>
              {current && (
                <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-herb px-2 py-0.5 text-[10px] font-medium text-white">
                  <Check size={10} strokeWidth={3} />
                  当前
                </span>
              )}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}

import { ChefHat, Clock, Leaf, RefreshCw } from 'lucide-react'
import type { MealType, Recipe } from '../types'
import { content, meals } from '../content'

interface Props {
  recipe: Recipe
  meal: MealType
  onSwap: () => void
  onCook: () => void
}

export default function MealCard({ recipe, meal, onSwap, onCook }: Props) {
  const total = recipe.prepMinutes + recipe.cookMinutes

  return (
    <article className="group flex flex-col overflow-hidden rounded-slot border border-oat bg-white">
      <div className="relative aspect-[16/10] overflow-hidden bg-oat">
        <img
          src={recipe.image}
          alt={recipe.alt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <span
          className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide ${
            meal === 'dinner' ? 'bg-tomato text-white' : 'bg-white/90 text-ink backdrop-blur-sm'
          }`}
        >
          {meals[meal]}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="font-display text-[15px] font-semibold leading-snug text-ink">{recipe.name}</h3>
        <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-ink/50">
          <Clock size={12} strokeWidth={2} />
          <span className="font-mono">{total}</span>
          <span>分钟</span>
          <span className="text-ink/25">·</span>
          <span className="truncate">{recipe.tags[0]}</span>
        </div>
        <div className="mt-1.5 flex items-center gap-2 text-[10.5px]">
          <span className="inline-flex items-center gap-0.5 rounded-full bg-herb/10 px-1.5 py-0.5 font-medium text-herb">
            <Leaf size={9} />
            {content.nutrition.gi[recipe.nutrition.gi]}
          </span>
          <span className="text-ink/45">
            碳水 <span className="font-mono text-ink/60">{recipe.nutrition.carbs}</span>g
          </span>
        </div>

        <div className="mt-auto flex gap-1.5 pt-3">
          <button
            onClick={onSwap}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-oat py-1.5 text-[11.5px] font-medium text-ink/70 transition-colors hover:bg-oat/60 hover:text-ink"
          >
            <RefreshCw size={11} />
            换一道
          </button>
          <button
            onClick={onCook}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-herb py-1.5 text-[11.5px] font-medium text-white transition-colors hover:bg-herb/90"
          >
            <ChefHat size={11} />
            开始做
          </button>
        </div>
      </div>
    </article>
  )
}

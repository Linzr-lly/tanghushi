import { Clock, Users } from 'lucide-react'
import { recipes } from '../data/mealSeed'

interface Props {
  onOpen: (recipeId: string) => void
}

export default function RecipesView({ onOpen }: Props) {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-semibold leading-tight md:text-[28px]">家常菜谱</h1>
        <p className="mt-1 text-[13px] text-ink/55">六道菜，份数一调，用量自动换算</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {recipes.map((recipe) => (
          <button
            key={recipe.id}
            onClick={() => onOpen(recipe.id)}
            className="group overflow-hidden rounded-card border border-oat bg-white text-left transition-colors hover:border-herb/30"
          >
            <div className="aspect-[4/3] overflow-hidden bg-oat">
              <img
                src={recipe.image}
                alt={recipe.alt}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </div>
            <div className="p-4">
              <h3 className="font-display text-[16px] font-semibold leading-snug">{recipe.name}</h3>
              <p className="mt-1 truncate text-[12px] text-ink/45">{recipe.tags.join(' · ')}</p>

              <div className="mt-3 flex items-center gap-3 text-[11.5px] text-ink/50">
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} />
                  <span className="font-mono">{recipe.prepMinutes + recipe.cookMinutes}</span>分钟
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users size={12} />
                  <span className="font-mono">{recipe.baseServings}</span>人份
                </span>
                <span className="ml-auto text-[11.5px] font-medium text-herb opacity-0 transition-opacity group-hover:opacity-100">
                  查看菜谱 →
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

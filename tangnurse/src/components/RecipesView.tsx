import { Clock, Leaf, Users } from 'lucide-react'
import { recipes } from '../data/mealSeed'
import { content } from '../content'

interface Props {
  onOpen: (recipeId: string) => void
}

export default function RecipesView({ onOpen }: Props) {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-semibold leading-tight md:text-[28px]">
          {content.recipes.title}
        </h1>
        <p className="mt-1 text-[13px] text-ink/55">{content.recipes.subtitle}</p>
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
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-[16px] font-semibold leading-snug">{recipe.name}</h3>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-herb/10 px-2 py-0.5 text-[10px] font-semibold text-herb">
                  <Leaf size={10} />
                  {content.nutrition.gi[recipe.nutrition.gi]}
                </span>
              </div>
              <p className="mt-1 truncate text-[12px] text-ink/45">{recipe.tags.join(' · ')}</p>
              <p className="mt-1.5 text-[11px] text-ink/40">
                每份碳水 <span className="font-mono font-medium text-ink/60">{recipe.nutrition.carbs}</span> 克
                <span className="mx-1.5 text-ink/20">·</span>
                纤维 <span className="font-mono font-medium text-ink/60">{recipe.nutrition.fiber}</span> 克
              </p>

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

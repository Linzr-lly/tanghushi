import type { DayKey, MealType, PlanSlot } from '../types'
import { days, meals } from '../content'
import { recipes } from '../data/mealSeed'
import MealCard from './MealCard'

interface Props {
  plan: PlanSlot[]
  activeDay: DayKey | 'all'
  onSelectDay: (day: DayKey | 'all') => void
  onSwap: (day: DayKey, meal: MealType) => void
  onCook: (recipeId: string) => void
}

const mealOrder: MealType[] = ['breakfast', 'lunch', 'dinner']

export default function PlanView({ plan, activeDay, onSelectDay, onSwap, onCook }: Props) {
  const visible = activeDay === 'all' ? days : days.filter((d) => d.key === activeDay)

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <div>
          <h1 className="font-display text-2xl font-semibold leading-tight md:text-[28px]">
            每周餐桌计划
          </h1>
          <p className="mt-1 text-[13px] text-ink/55">七天三餐排好，一键变成采购清单</p>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-herb/[0.07] px-3 py-1 text-[11px] text-herb">
            <span className="h-1.5 w-1.5 rounded-full bg-herb" />
            全部菜品按低 GI、控添加糖、高纤维原则搭配 · 点开菜品看控糖要点
          </p>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <button
            onClick={() => onSelectDay('all')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
              activeDay === 'all'
                ? 'bg-herb text-white'
                : 'border border-oat bg-white text-ink/60 hover:text-ink'
            }`}
          >
            本周
          </button>
          {days.map((d) => (
            <button
              key={d.key}
              onClick={() => onSelectDay(d.key)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                activeDay === d.key
                  ? 'bg-herb text-white'
                  : 'border border-oat bg-white text-ink/60 hover:text-ink'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </header>

      <div className="space-y-6">
        {visible.map((day) => {
          const slots = mealOrder.map((meal) => ({
            meal,
            recipeId: plan.find((s) => s.day === day.key && s.meal === meal)?.recipeId ?? '',
          }))
          const filled = slots.filter((s) => s.recipeId).length

          return (
            <section key={day.key} className="scroll-mt-4">
              <div className="mb-2.5 flex items-baseline justify-between">
                <h2 className="font-display text-lg font-semibold">{day.label}</h2>
                <span className="font-mono text-[11px] text-ink/40">{filled}/3 餐</span>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {slots.map(({ meal, recipeId }) => {
                  const recipe = recipes.find((r) => r.id === recipeId)
                  if (!recipe) {
                    return (
                      <button
                        key={meal}
                        onClick={() => onSwap(day.key, meal)}
                        className="flex min-h-[200px] flex-col items-center justify-center gap-1.5 rounded-slot border border-dashed border-oat bg-white/50 text-ink/40 transition-colors hover:border-herb/40 hover:text-herb"
                      >
                        <span className="text-[12.5px] font-medium">{meals[meal]}</span>
                        <span className="text-[11.5px]">还没排餐，点这里选一道</span>
                      </button>
                    )
                  }
                  return (
                    <MealCard
                      key={meal}
                      recipe={recipe}
                      meal={meal}
                      onSwap={() => onSwap(day.key, meal)}
                      onCook={() => onCook(recipe.id)}
                    />
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

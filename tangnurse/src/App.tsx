import { useMemo, useRef, useState } from 'react'
import type { Aisle, DayKey, GroceryItem, MealType, PlanSlot, ViewKey } from './types'
import { useLocalStorage } from './hooks/useLocalStorage'
import { aggregateWeek, initialPantry, initialPlan, recipes, seedGroceries } from './data/mealSeed'
import PlanView from './components/PlanView'
import RecipesView from './components/RecipesView'
import GroceriesView from './components/GroceriesView'
import PantryView from './components/PantryView'
import AskView from './components/AskView'
import Sidebar from './components/Sidebar'
import AisleRail from './components/AisleRail'
import SwapSheet from './components/SwapSheet'
import RecipeSheet from './components/RecipeSheet'
import { MobileHeader, MobileTabBar } from './components/MobileChrome'

export default function App() {
  const [view, setView] = useState<ViewKey>('plan')
  const [plan, setPlan] = useLocalStorage<PlanSlot[]>('tangnurse.plan', initialPlan)
  const [groceries, setGroceries] = useLocalStorage<GroceryItem[]>(
    'tangnurse.groceries.v3',
    seedGroceries()
  )
  const [pantry, setPantry] = useLocalStorage('tangnurse.pantry.v2', initialPantry)
  const [activeDay, setActiveDay] = useState<DayKey | 'all'>('all')
  const [swapTarget, setSwapTarget] = useState<{ day: DayKey; meal: MealType } | null>(null)
  const [openRecipeId, setOpenRecipeId] = useState<string | null>(null)
  const [flash, setFlash] = useState('')
  const [sessionId, setSessionId] = useState<number | null>(null)
  const flashTimer = useRef<number | null>(null)

  const plannedCount = useMemo(() => plan.filter((s) => s.recipeId).length, [plan])
  const openRecipe = recipes.find((r) => r.id === openRecipeId) ?? null
  const currentSwapRecipe = swapTarget
    ? (plan.find((s) => s.day === swapTarget.day && s.meal === swapTarget.meal)?.recipeId ?? '')
    : ''

  const showFlash = (msg: string) => {
    setFlash(msg)
    if (flashTimer.current) window.clearTimeout(flashTimer.current)
    flashTimer.current = window.setTimeout(() => setFlash(''), 2200)
  }

  const sendWeek = () => {
    const aggregated = aggregateWeek(plan)
    const custom = groceries.filter((g) => g.custom)
    const next: GroceryItem[] = aggregated.map((i) => ({
      id: `${i.name}|${i.unit}`,
      name: i.name,
      amount: i.amount,
      unit: i.unit,
      aisle: i.aisle,
      checked: false,
    }))
    setGroceries([...next, ...custom])
    setView('groceries')
    showFlash(`已生成 ${next.length} 项采购清单`)
  }

  const pickSwap = (recipeId: string) => {
    if (!swapTarget) return
    const target = swapTarget
    setPlan((prev) => {
      const exists = prev.some((s) => s.day === target.day && s.meal === target.meal)
      if (!exists) return [...prev, { ...target, recipeId }]
      return prev.map((s) =>
        s.day === target.day && s.meal === target.meal ? { ...s, recipeId } : s
      )
    })
    setSwapTarget(null)
    showFlash('已换一道菜')
  }

  const toggleGrocery = (id: string) => {
    setGroceries((prev) => prev.map((g) => (g.id === id ? { ...g, checked: !g.checked } : g)))
  }

  const clearChecked = () => {
    setGroceries((prev) => prev.filter((g) => !g.checked))
    showFlash('已清除已购项')
  }

  const addCustom = (name: string, aisle: Aisle) => {
    setGroceries((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        name,
        amount: 1,
        unit: '份',
        aisle,
        checked: false,
        custom: true,
      },
    ])
  }

  const togglePantry = (id: string) => {
    setPantry((prev) =>
      prev.map((p) => (p.id === id ? { ...p, stock: p.stock === 'in' ? 'low' : 'in' } : p))
    )
  }

  return (
    <div className="min-h-screen bg-linen text-ink">
      <div className="md:flex">
        <Sidebar view={view} onView={setView} plannedCount={plannedCount} onSendWeek={sendWeek} />

        <div className="min-w-0 flex-1">
          <MobileHeader onSendWeek={sendWeek} />

          <div className="lg:flex">
            <main className="min-w-0 flex-1 px-4 pb-24 pt-4 md:px-6 md:pb-8 md:pt-6 lg:px-8">
              {view === 'plan' && (
                <PlanView
                  plan={plan}
                  activeDay={activeDay}
                  onSelectDay={setActiveDay}
                  onSwap={(day, meal) => setSwapTarget({ day, meal })}
                  onCook={setOpenRecipeId}
                />
              )}
              {view === 'recipes' && <RecipesView onOpen={setOpenRecipeId} />}
              {view === 'groceries' && (
                <GroceriesView
                  items={groceries}
                  onToggle={toggleGrocery}
                  onClearChecked={clearChecked}
                  onAdd={addCustom}
                />
              )}
              {view === 'pantry' && <PantryView items={pantry} onToggle={togglePantry} />}
              {view === 'ask' && <AskView sessionId={sessionId} onSession={setSessionId} />}

              <footer className="mt-10 border-t border-oat pt-4 text-center text-[10.5px] text-ink/30 md:hidden">
                <a
                  href="https://vibefather.ai/t/meal-planner-grocery-list-app"
                  target="_blank"
                  rel="noreferrer"
                >
                  Template by VibeFather
                </a>
              </footer>
            </main>

            {view !== 'ask' && (
              <AisleRail items={groceries} onToggle={toggleGrocery} onSendWeek={sendWeek} />
            )}
          </div>
        </div>
      </div>

      <SwapSheet
        open={!!swapTarget}
        day={swapTarget?.day ?? null}
        meal={swapTarget?.meal ?? null}
        currentRecipeId={currentSwapRecipe}
        onPick={pickSwap}
        onClose={() => setSwapTarget(null)}
      />
      <RecipeSheet recipe={openRecipe} onClose={() => setOpenRecipeId(null)} />

      {flash && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 animate-fade-in rounded-full bg-ink px-4 py-2 text-[12.5px] text-white md:bottom-8">
          {flash}
        </div>
      )}

      <MobileTabBar view={view} onView={setView} />
    </div>
  )
}

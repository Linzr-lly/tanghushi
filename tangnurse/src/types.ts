export type Aisle = 'produce' | 'dairy' | 'pantry' | 'bakery'
export type MealType = 'breakfast' | 'lunch' | 'dinner'
export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'
export type ViewKey = 'plan' | 'recipes' | 'groceries' | 'pantry'

export interface Ingredient {
  id: string
  name: string
  amount: number
  unit: string
  aisle: Aisle
  scalable: boolean
}

export interface Recipe {
  id: string
  name: string
  image: string
  alt: string
  prepMinutes: number
  cookMinutes: number
  tags: string[]
  baseServings: number
  ingredients: Ingredient[]
  steps: string[]
}

export interface PlanSlot {
  day: DayKey
  meal: MealType
  recipeId: string
}

export interface GroceryItem {
  id: string
  name: string
  amount: number
  unit: string
  aisle: Aisle
  checked: boolean
  custom?: boolean
}

export interface PantryItem {
  id: string
  name: string
  stock: 'in' | 'low'
}

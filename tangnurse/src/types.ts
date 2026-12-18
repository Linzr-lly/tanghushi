export type Aisle = 'produce' | 'dairy' | 'pantry' | 'bakery'
export type MealType = 'breakfast' | 'lunch' | 'dinner'
export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'
export type ViewKey = 'plan' | 'recipes' | 'groceries' | 'pantry' | 'ask'

/** AI 慢病问答：与后端 AskResponse 对齐 */
export interface CiteItem {
  docId: number
  chunkId: number
  chunkNo: number | null
  chapter: string | null
  contentType: number | null
  score: number
}

export interface AskResponse {
  sessionId: number
  messageId: number
  answer: string | null
  citeList: CiteItem[]
  riskTip: string | null
  degraded: boolean
  answerMode: 'llm' | 'extractive' | 'fallback' | 'cache'
  confidenceScore: number
}

export interface ChatTurn {
  id: string
  role: 'user' | 'assistant'
  text: string
  resp?: AskResponse
  pending?: boolean
}

export interface Ingredient {
  id: string
  name: string
  amount: number
  unit: string
  aisle: Aisle
  scalable: boolean
}

/** 每份营养估算（面向糖尿病患者的控糖参考） */
export interface Nutrition {
  /** 每份热量（千卡） */
  calories: number
  /** 每份碳水化合物（克） */
  carbs: number
  /** 每份膳食纤维（克） */
  fiber: number
  /** 每份蛋白质（克） */
  protein: number
  /** 升糖指数等级 */
  gi: 'low' | 'medium' | 'high'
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
  /** 控糖营养估算（每份） */
  nutrition: Nutrition
  /** 面向糖尿病患者的配餐要点 */
  diabetesTip: string
  /** 配料改造说明：从什么不友好做法改成了什么 */
  swapNote?: string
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

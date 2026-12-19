import type { GroceryItem, PantryItem, PlanSlot, Recipe } from '../types'
import { getToken } from './qa'

/**
 * 餐食服务客户端（meal-service :8084，经网关 :8080）。
 * 认证复用 qa 的 JWT token；未登录/网络失败时静默降级，调用方保留 localStorage 数据。
 */
const API_BASE = import.meta.env.VITE_QA_API_BASE?.trim() || 'http://localhost:8081'
const MEAL_ROOT = `${API_BASE.replace(/\/$/, '')}/api/v1/meal`

export interface MealState {
  recipes: Recipe[]
  plan: PlanSlot[]
  groceries: GroceryItem[]
  pantry: PantryItem[]
}

function authHeaders(): HeadersInit {
  const result: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) result['Authorization'] = `Bearer ${token}`
  return result
}

/** 未登录直接返回 null（走 localStorage），避免无谓的 401 请求。 */
export async function loadMealState(): Promise<MealState | null> {
  if (!getToken()) return null
  try {
    const res = await fetch(`${MEAL_ROOT}/state`, { headers: authHeaders() })
    if (!res.ok) return null
    return (await res.json()) as MealState
  } catch {
    return null
  }
}

async function push(path: string, payload: unknown[]): Promise<boolean> {
  if (!getToken()) return false
  try {
    const res = await fetch(`${MEAL_ROOT}/${path}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    })
    return res.ok
  } catch {
    return false
  }
}

export const savePlan = (plan: PlanSlot[]) => push('plan', plan)
export const saveGroceries = (groceries: GroceryItem[]) => push('groceries', groceries)
export const savePantry = (pantry: PantryItem[]) => push('pantry', pantry)

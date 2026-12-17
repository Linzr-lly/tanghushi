import type { Aisle, DayKey, MealType, ViewKey } from './types'

export const content = {
  brand: '糖护士',
  household: '糖护士的厨房',
  weekLabel: '每周餐桌计划',
  marketNote: '按超市货架分组，一趟买齐',
  servingsLabel: '2 人份',
  servingsUnit: '人份',

  nav: {
    plan: '计划',
    recipes: '菜谱',
    groceries: '采购',
    pantry: '储物',
  } as Record<ViewKey, string>,

  sidebar: {
    plannedLabel: '本周已排餐',
    plannedUnit: '餐',
    sendWeek: '整周生成采购单',
    syncGroceries: '同步采购单',
    tagline: '一周三餐，按货架买齐',
  },

  plan: {
    title: '每周餐桌计划',
    subtitle: '七天三餐排好，一键变成采购清单',
    dayAll: '本周',
    swap: '换一道',
    cook: '开始做',
    tonight: '今晚',
    minutes: '分钟',
    emptyDay: '这一天还没排餐',
  },

  swap: {
    title: '换一道菜',
    hint: '从 6 道家常菜里挑一道替换',
    pick: '换成这道',
    current: '当前',
  },

  recipes: {
    title: '家常菜谱',
    subtitle: '六道菜，份数一调，用量自动换算',
    servings: '份数',
    ingredients: '食材',
    steps: '烹饪步骤',
    cookMode: '烹饪模式',
    prep: '备料',
    cookTime: '烹饪',
    open: '查看菜谱',
    stepDone: '已完成',
  },

  groceries: {
    title: '采购清单',
    subtitle: '按超市货架分组，一趟买齐',
    remaining: '项待购',
    clearChecked: '清除已购',
    addPlaceholder: '添加自定义item',
    add: '添加',
    aislePick: '货架',
    empty: '清单是空的，先回计划页点「整周生成采购单」',
    checkedAll: '全部买齐了',
    custom: '自定义',
  },

  pantry: {
    title: '储物柜',
    subtitle: '家里常备的调料与主食',
    inStock: '库存充足',
    runningLow: '快用完了',
    alertTitle: '需要补货',
    alertBody: '这些常备品已经见底，下次采购记得带上。',
  },

  footer: {
    credit: 'Template by VibeFather',
  },
}

export const meals: Record<MealType, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
}

export const days: { key: DayKey; label: string; short: string }[] = [
  { key: 'mon', label: '周一', short: '一' },
  { key: 'tue', label: '周二', short: '二' },
  { key: 'wed', label: '周三', short: '三' },
  { key: 'thu', label: '周四', short: '四' },
  { key: 'fri', label: '周五', short: '五' },
  { key: 'sat', label: '周六', short: '六' },
  { key: 'sun', label: '周日', short: '日' },
]

export const aisles: Record<Aisle, { label: string; short: string }> = {
  produce: { label: '生鲜果蔬', short: '生鲜' },
  dairy: { label: '乳品冷藏', short: '乳品' },
  pantry: { label: '干货储藏', short: '干货' },
  bakery: { label: '烘焙面点', short: '烘焙' },
}

export const aisleOrder: Aisle[] = ['produce', 'dairy', 'pantry', 'bakery']

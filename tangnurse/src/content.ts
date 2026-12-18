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
    ask: 'AI 问诊',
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

  nutrition: {
    title: '控糖营养 · 每份',
    hint: '估算值，供控糖配餐参考',
    calories: '热量',
    carbs: '碳水',
    fiber: '膳食纤维',
    protein: '蛋白质',
    kcal: '千卡',
    gram: '克',
    gi: { low: '低 GI', medium: '中 GI', high: '高 GI' },
    giHint: {
      low: '升糖缓慢',
      medium: '适量食用',
      high: '谨慎食用',
    },
    tipTitle: '糖尿病配餐要点',
    swapTitle: '配料优化',
    disclaimer: '营养数据为估算值，具体请结合个人血糖情况与医嘱调整。',
  },

  recipes: {
    title: '控糖家常菜谱',
    subtitle: '六道低 GI 家常菜，份数一调，用量自动换算',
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

  ask: {
    title: 'AI 慢病问诊',
    subtitle: '基于院内知识库的有据问答，低置信度自动兜底',
    placeholder: '输入你的健康问题，例如：早上血糖高能吃粥吗？',
    send: '发送',
    sending: '思考中…',
    hint: '试试这些问题',
    suggested: ['早上血糖高能吃粥吗？', '2 型糖尿病患者能吃什么水果？', '血压多少需要就医？'],
    confidence: '置信度',
    cited: '参考依据',
    noCite: '本次回答未引用知识库条目',
    riskTitle: '安全提示',
    disclaimer: '本回答仅供参考，不能替代医生诊断。如有不适请及时就医。',
    mode: { llm: '知识库生成', extractive: '原文摘录', fallback: '安全兜底', cache: '热点缓存' },
    degraded: '已降级回答',
    like: '有帮助',
    dislike: '需改进',
    feedbackOk: '感谢反馈',
    offline: 'AI 服务未连接，请确认后端已在 8081 端口启动',
    error: '请求失败，请稍后重试',
    clear: '新会话',
    session: '会话',
    logout: '退出',
    sessionExpired: '登录已过期，请重新登录',
    login: {
      title: '登录后开始问诊',
      desc: '演示账号已内置，登录后可体验流式问答与引用溯源',
      username: '用户名',
      password: '密码',
      submit: '登录',
      submitting: '登录中…',
      error: '登录失败，请检查用户名或密码',
      hint: '演示账号：demo / demo1234',
    },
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

import type { GroceryItem, Ingredient, PantryItem, PlanSlot, Recipe } from '../types'

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`

export const recipes: Recipe[] = [
  {
    id: 'oats',
    name: '枫糖莓果烤燕麦',
    image: img('meal-oats.webp'),
    alt: '枫糖莓果烤燕麦，配烤杏仁与新鲜无花果，盛在麻点陶碗中',
    prepMinutes: 10,
    cookMinutes: 25,
    tags: ['早餐', '烤箱', '高纤'],
    baseServings: 2,
    ingredients: [
      { id: 'o1', name: '燕麦片', amount: 120, unit: '克', aisle: 'pantry', scalable: true },
      { id: 'o2', name: '牛奶', amount: 300, unit: '毫升', aisle: 'dairy', scalable: true },
      { id: 'o3', name: '枫糖浆', amount: 2, unit: '汤匙', aisle: 'pantry', scalable: true },
      { id: 'o4', name: '蓝莓', amount: 100, unit: '克', aisle: 'produce', scalable: true },
      { id: 'o5', name: '树莓', amount: 80, unit: '克', aisle: 'produce', scalable: true },
      { id: 'o6', name: '烤杏仁片', amount: 30, unit: '克', aisle: 'pantry', scalable: true },
      { id: 'o7', name: '无花果', amount: 2, unit: '个', aisle: 'produce', scalable: true },
    ],
    steps: [
      '烤箱预热至 190°C，取一只浅口烤碗，内壁薄薄刷一层油。',
      '燕麦片与牛奶按 1 : 2.5 混合，倒入枫糖浆搅匀，静置 5 分钟让燕麦吸足水分。',
      '拌入一半蓝莓与树莓，把表面铺平。',
      '送入烤箱中层烤 22 分钟，至边缘微焦、中心轻晃有弹性。',
      '出炉撒上烤杏仁片与剩余莓果，切两瓣无花果点缀，趁热上桌。',
    ],
  },
  {
    id: 'salmon',
    name: '香草脆皮三文鱼碗',
    image: img('meal-salmon.webp'),
    alt: '香草脆皮三文鱼配烤芦笋、焦香柠檬与藜麦，盛在陶盘中',
    prepMinutes: 15,
    cookMinutes: 15,
    tags: ['晚餐', '高蛋白', '一锅出'],
    baseServings: 2,
    ingredients: [
      { id: 's1', name: '三文鱼排', amount: 300, unit: '克', aisle: 'produce', scalable: true },
      { id: 's2', name: '芦笋', amount: 200, unit: '克', aisle: 'produce', scalable: true },
      { id: 's3', name: '柠檬', amount: 1, unit: '个', aisle: 'produce', scalable: true },
      { id: 's4', name: '藜麦', amount: 100, unit: '克', aisle: 'pantry', scalable: true },
      { id: 's5', name: '新鲜百里香', amount: 10, unit: '克', aisle: 'produce', scalable: true },
      { id: 's6', name: '橄榄油', amount: 2, unit: '汤匙', aisle: 'pantry', scalable: true },
      { id: 's7', name: '海盐', amount: 1, unit: '茶匙', aisle: 'pantry', scalable: false },
    ],
    steps: [
      '藜麦冲洗后加两倍水煮 12 分钟，关火焖 5 分钟，用叉子拨松。',
      '三文鱼两面抹海盐，鱼皮朝下静置 5 分钟逼出水分，再用厨房纸吸干。',
      '平底锅烧热橄榄油，鱼皮朝下入锅，中火煎 6 分钟不要翻动，翻面再煎 2 分钟。',
      '同锅下芦笋与百里香，撒少许盐，煎 3 分钟至断生。',
      '藜麦铺底，放上三文鱼与芦笋，挤半个柠檬汁，配焦香柠檬角上桌。',
    ],
  },
  {
    id: 'pasta',
    name: '樱桃番茄罗勒通心粉',
    image: img('meal-pasta.webp'),
    alt: '樱桃番茄罗勒通心粉，淋橄榄油，盛在麻点陶碗中',
    prepMinutes: 10,
    cookMinutes: 15,
    tags: ['午餐', '快手', '素食'],
    baseServings: 2,
    ingredients: [
      { id: 'p1', name: '通心粉', amount: 200, unit: '克', aisle: 'pantry', scalable: true },
      { id: 'p2', name: '樱桃番茄', amount: 250, unit: '克', aisle: 'produce', scalable: true },
      { id: 'p3', name: '新鲜罗勒', amount: 20, unit: '克', aisle: 'produce', scalable: true },
      { id: 'p4', name: '大蒜', amount: 3, unit: '瓣', aisle: 'produce', scalable: true },
      { id: 'p5', name: '帕玛森芝士', amount: 40, unit: '克', aisle: 'dairy', scalable: true },
      { id: 'p6', name: '橄榄油', amount: 2, unit: '汤匙', aisle: 'pantry', scalable: true },
    ],
    steps: [
      '大锅烧水，水开后加一撮盐，下通心粉按包装时间少煮 1 分钟。',
      '樱桃番茄对半切，大蒜切片，罗勒叶撕成小片。',
      '平底锅小火热橄榄油，下蒜片煸到微黄，倒入番茄转中火炒 8 分钟至出汁。',
      '捞入通心粉，加半勺煮面水同炒 1 分钟，让酱汁挂住面身。',
      '关火撒罗勒与现刨帕玛森，拌匀立即装盘。',
    ],
  },
  {
    id: 'curry',
    name: '椰香鹰嘴豆咖喱',
    image: img('meal-curry.webp'),
    alt: '金黄椰香鹰嘴豆菠菜咖喱，撒新鲜香菜，配温热印度饼',
    prepMinutes: 10,
    cookMinutes: 25,
    tags: ['晚餐', '素食', '一锅出'],
    baseServings: 2,
    ingredients: [
      { id: 'c1', name: '鹰嘴豆', amount: 250, unit: '克', aisle: 'pantry', scalable: true },
      { id: 'c2', name: '椰浆', amount: 200, unit: '毫升', aisle: 'pantry', scalable: true },
      { id: 'c3', name: '菠菜', amount: 150, unit: '克', aisle: 'produce', scalable: true },
      { id: 'c4', name: '洋葱', amount: 1, unit: '个', aisle: 'produce', scalable: true },
      { id: 'c5', name: '咖喱粉', amount: 2, unit: '茶匙', aisle: 'pantry', scalable: true },
      { id: 'c6', name: '香菜', amount: 15, unit: '克', aisle: 'produce', scalable: true },
      { id: 'c7', name: '印度饼', amount: 2, unit: '张', aisle: 'bakery', scalable: true },
    ],
    steps: [
      '洋葱切丁，中火炒 6 分钟至透明微甜。',
      '下咖喱粉炒 30 秒出香，倒入鹰嘴豆翻匀裹上香料。',
      '注入椰浆，小火煮 10 分钟至汤汁略稠。',
      '下菠菜煮 2 分钟至塌软，尝味补盐。',
      '印度饼用干锅两面各烙 30 秒，咖喱盛碗撒香菜，配饼上桌。',
    ],
  },
  {
    id: 'toast',
    name: '水波蛋牛油果吐司',
    image: img('meal-toast.webp'),
    alt: '酸种牛油果吐司配水波蛋、樱桃萝卜片与微型芽菜，盛在陶盘中',
    prepMinutes: 8,
    cookMinutes: 7,
    tags: ['早餐', '快手', '高蛋白'],
    baseServings: 2,
    ingredients: [
      { id: 't1', name: '酸种面包', amount: 2, unit: '片', aisle: 'bakery', scalable: true },
      { id: 't2', name: '牛油果', amount: 1, unit: '个', aisle: 'produce', scalable: true },
      { id: 't3', name: '鸡蛋', amount: 2, unit: '个', aisle: 'dairy', scalable: true },
      { id: 't4', name: '樱桃萝卜', amount: 3, unit: '个', aisle: 'produce', scalable: true },
      { id: 't5', name: '微型芽菜', amount: 20, unit: '克', aisle: 'produce', scalable: true },
      { id: 't6', name: '柠檬汁', amount: 1, unit: '茶匙', aisle: 'produce', scalable: true },
    ],
    steps: [
      '小锅烧水至微沸，加一勺白醋，用勺背划出旋涡，打入鸡蛋煮 3 分钟。',
      '面包片入烤箱或干锅烤至两面金黄脆边。',
      '牛油果压成粗泥，拌入柠檬汁与一撮盐。',
      '牛油果泥抹在吐司上，摆上沥干的水波蛋。',
      '刨几片樱桃萝卜，撒微型芽菜，再磨一点黑胡椒即可。',
    ],
  },
  {
    id: 'soup',
    name: '烤番茄扁豆浓汤',
    image: img('meal-soup.webp'),
    alt: '丝滑烤番茄红扁豆浓汤，淋香草油，配酥脆面包丁',
    prepMinutes: 10,
    cookMinutes: 35,
    tags: ['午餐', '素食', '高纤'],
    baseServings: 2,
    ingredients: [
      { id: 'g1', name: '番茄', amount: 500, unit: '克', aisle: 'produce', scalable: true },
      { id: 'g2', name: '红扁豆', amount: 120, unit: '克', aisle: 'pantry', scalable: true },
      { id: 'g3', name: '洋葱', amount: 1, unit: '个', aisle: 'produce', scalable: true },
      { id: 'g4', name: '大蒜', amount: 2, unit: '瓣', aisle: 'produce', scalable: true },
      { id: 'g5', name: '蔬菜高汤', amount: 600, unit: '毫升', aisle: 'pantry', scalable: true },
      { id: 'g6', name: '橄榄油', amount: 2, unit: '汤匙', aisle: 'pantry', scalable: true },
      { id: 'g7', name: '面包丁', amount: 50, unit: '克', aisle: 'bakery', scalable: true },
    ],
    steps: [
      '番茄对半切，切面朝上，淋一半橄榄油，200°C 烤 20 分钟至边缘起皱。',
      '汤锅中火炒洋葱与蒜末 5 分钟，下红扁豆翻匀。',
      '倒入高汤与烤好的番茄，小火煮 15 分钟至扁豆散开。',
      '手持搅拌棒打成顺滑浓汤，尝味补盐。',
      '盛碗淋一圈橄榄油，撒面包丁上桌。',
    ],
  },
]

export const initialPlan: PlanSlot[] = [
  { day: 'mon', meal: 'breakfast', recipeId: 'oats' },
  { day: 'mon', meal: 'lunch', recipeId: 'toast' },
  { day: 'mon', meal: 'dinner', recipeId: 'pasta' },
  { day: 'tue', meal: 'breakfast', recipeId: 'oats' },
  { day: 'tue', meal: 'lunch', recipeId: 'soup' },
  { day: 'tue', meal: 'dinner', recipeId: 'salmon' },
  { day: 'wed', meal: 'breakfast', recipeId: 'toast' },
  { day: 'wed', meal: 'lunch', recipeId: 'curry' },
  { day: 'wed', meal: 'dinner', recipeId: 'salmon' },
  { day: 'thu', meal: 'breakfast', recipeId: 'oats' },
  { day: 'thu', meal: 'lunch', recipeId: 'pasta' },
  { day: 'thu', meal: 'dinner', recipeId: 'curry' },
  { day: 'fri', meal: 'breakfast', recipeId: 'toast' },
  { day: 'fri', meal: 'lunch', recipeId: 'soup' },
  { day: 'fri', meal: 'dinner', recipeId: 'salmon' },
  { day: 'sat', meal: 'breakfast', recipeId: 'oats' },
  { day: 'sat', meal: 'lunch', recipeId: 'curry' },
  { day: 'sat', meal: 'dinner', recipeId: 'pasta' },
  { day: 'sun', meal: 'breakfast', recipeId: 'toast' },
  { day: 'sun', meal: 'lunch', recipeId: 'salmon' },
  { day: 'sun', meal: 'dinner', recipeId: 'soup' },
]

export const initialPantry: PantryItem[] = [
  { id: 'pa1', name: '橄榄油', stock: 'in' },
  { id: 'pa2', name: '海盐', stock: 'in' },
  { id: 'pa3', name: '意式烩饭米', stock: 'low' },
  { id: 'pa4', name: '燕麦片', stock: 'in' },
  { id: 'pa5', name: '芝麻酱', stock: 'low' },
  { id: 'pa6', name: '大蒜', stock: 'in' },
]

export function aggregateWeek(plan: PlanSlot[]): Ingredient[] {
  const map = new Map<string, Ingredient>()
  for (const slot of plan) {
    const recipe = recipes.find((r) => r.id === slot.recipeId)
    if (!recipe) continue
    for (const ing of recipe.ingredients) {
      const key = `${ing.name}|${ing.unit}`
      const hit = map.get(key)
      if (hit) hit.amount += ing.amount
      else map.set(key, { ...ing })
    }
  }
  return [...map.values()]
}

export function seedGroceries(): GroceryItem[] {
  return aggregateWeek(initialPlan).map((i) => ({
    id: `${i.name}|${i.unit}`,
    name: i.name,
    amount: i.amount,
    unit: i.unit,
    aisle: i.aisle,
    checked: false,
  }))
}

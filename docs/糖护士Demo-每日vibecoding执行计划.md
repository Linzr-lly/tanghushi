# 糖护士 Demo · 5 天 vibecoding 执行计划

> **目标**：把 RuoYi-Vue 模板改造成「糖护士」面试 demo，D5 结束时能在浏览器里登录 → 看功能列表 → 当场生成健康报告，并配齐可演示证据。
>
> **基线**：RuoYi-Vue 3.9.2 / Java 17 / 后端 6 模块（admin、common、framework、system、generator、quartz）/ SQL：`ry_20260417.sql` + `quartz.sql`。
> **重要**：模板里**没有前端工程**，前端按「Vue3 CDN + Axios 静态页，由 ruoyi-admin 托管」实现，不装 Node、不跑 npm。
>
> **工作目录**：`C:/Users/hp/Desktop/糖护士demo/`（从模板复制一份，不改动原模板）
> **使用方式**：每天把当天「vibecoding prompt」整段发给我，我直接执行并回报验收结果。

---

## 全局红线（每天都遵守）

1. **AI 一律 stub**：不接 qwen-plus、不配 API key、不调外部大模型——用固定模板 + 数据替换，保证输出可复现。
2. **不引入新中间件**：不用 Nacos / Gateway / Seata / XXL-Job / ES；Redis 和 RabbitMQ 只在 D3 用，且都可降级为同步实现。
3. **RuoYi 自带能力直接用**：登录、RBAC、分页、统一返回、日志、代码生成器——不重复造轮子。
4. **每天代码冻结**：当天验收通过才进入下一天；单卡点超 2 小时先降级跳过，记入 `坑与解决.md`。
5. **演示路径唯一**：只保「健康报告生成」一条链路能当场跑通，其余 4 个功能用列表页 + 固定数据展示。

---

## D1 · 基线跑通 + 业务表设计

**当天目标**：RuoYi 原样跑起来 + 糖护士 5 张表建好，接口层还没动。

### 任务清单
- [ ] 复制 `RuoYi-Vue-master` 到 `C:/Users/hp/Desktop/糖护士demo/`
- [ ] MySQL 建库 `tangnurse_demo`，导入 `ry_20260417.sql` + `quartz.sql`
- [ ] 修改 `application-druid.yml` 的数据库账号密码
- [ ] 启动 `RuoYiApplication`，浏览器访问 `http://localhost:80` 出现登录页，admin/admin123 能登录
- [ ] 新建 `sql/tangnurse_business.sql`，建 5 张表并插入演示数据

### 6 张表（字段已按表述文档对齐）
> 完整字段、索引、20 张全表 E-R 与建表 SQL 见《糖护士Demo-数据库表结构梳理与E-R图.md》，第七、八节可直接复制执行。

| 表名 | 用途 | 关键字段 |
|---|---|---|
| `tb_health_user` | 健康档案 | id, user_id, height, weight, diabetes_type, complication, allergy, target_calorie, status |
| `tb_glucose_record` | 血糖记录 | id, user_id, glucose_value, measure_time, period, measure_type |
| `tb_diet_record` | 饮食记录 | id, user_id, food_name, carb_gram, calorie, meal_type, record_time |
| `tb_exercise_record` | 运动记录 | id, user_id, sport_type, duration, calorie_burn, record_time |
| `tb_health_report` | 健康报告 | id, user_id, period_type, period_label, summary, report_status |
| `tb_report_metric` | 报告指标项 | id, report_id, metric_type, value, trend, abnormal_count |

### vibecoding prompt
```
把 C:/Users/hp/Desktop/黑马程序员/压缩文件/RuoYi-Vue-master 复制到 C:/Users/hp/Desktop/糖护士demo（保留 .git 之外的全部文件）。
在 MySQL 里建库 tangnurse_demo 并导入该目录下的 sql/ry_20260417.sql 和 sql/quartz.sql。
修改 ruoyi-admin/src/main/resources/application-druid.yml 的数据库连接为本地 tangnurse_demo。
把《糖护士Demo-数据库表结构梳理与E-R图.md》第七节的 6 张建表 SQL 和第八节演示数据，保存为 sql/tangnurse_business.sql 并执行。
最后启动 RuoYiApplication 验证：访问 localhost:80 能看到登录页且 admin/admin123 可登录。
遇到端口占用就改 server.port 并告诉我改成了多少。
```

### 验收标准
- `localhost:80` 登录页可见、admin 可登录
- 6 张表在 MySQL 里能 `SELECT *` 出数据，`tb_glucose_record` 有 8 条、`tb_diet_record` 3 条、`tb_exercise_record` 3 条
- **交付物**：可运行的 RuoYi 基线 + `sql/tangnurse_business.sql`

---

## D2 · 后端业务骨架 + 5 个列表接口

**当天目标**：五个功能各有接口，Postman 能拿到固定数据。

### 任务清单
- [ ] 在 `ruoyi-admin` 下建 `com.ruoyi.health` 包，按 `domain / mapper / service / controller` 分层
- [ ] 建 D2 需要的 5 张表并灌入演示数据：`tb_sugar_plan`、`tb_food_recommend`、`tb_consult_session`、`tb_consult_message`、`tb_sport_plan`（字段见《数据库表结构梳理与E-R图.md》第三节）
- [ ] 为这 11 张表各写一套 MyBatis mapper（XML + 接口），遵循 RuoYi 原生风格，不引入 MyBatis-Plus
- [ ] 实现 6 个接口（统一用 RuoYi 的 `AjaxResult` 返回）：

| 接口 | 说明 |
|---|---|
| `GET /demo/plan/list` | 控糖方案列表 |
| `GET /demo/diet/list` | 饮食推荐列表 |
| `POST /demo/qa/ask` | AI 问答（stub：按问题关键词返回固定答案 + 引用来源） |
| `GET /demo/exercise/list` | 运动方案列表 |
| `GET /demo/report/list` | 健康报告列表 |
| `GET /demo/report/detail/{id}` | 报告详情 |

- [ ] 全部接口加 `@Anonymous` 或保留登录校验（**建议保留**，演示时体现鉴权）

### vibecoding prompt
```
在 C:/Users/hp/Desktop/糖护士demo/ruoyi-admin 的 com.ruoyi.health 包下，为 D1 的 6 张表 + D2 新建的 5 张表（tb_sugar_plan、tb_food_recommend、tb_consult_session、tb_consult_message、tb_sport_plan）写 domain / mapper / service / controller 四层代码，用 RuoYi 原生 MyBatis（Mapper 接口 + XML），不要引入 MyBatis-Plus。
实现 6 个接口：GET /demo/plan/list、GET /demo/diet/list、POST /demo/qa/ask、GET /demo/exercise/list、GET /demo/report/list、GET /demo/report/detail/{id}。
全部用 AjaxResult 返回，保留 RuoYi 的登录鉴权。
POST /demo/qa/ask 是 stub：接收 question 字段，按关键词（血糖/饮食/运动/报告）返回固定答案，并带 sources 数组模拟 RAG 引用来源，不调用任何外部 API。
写完后启动服务，用 curl 或 Postman 逐个验证 6 个接口返回 200 且有数据，把每个接口的返回示例贴给我。
```

### 验收标准
- 6 个接口全部返回 200，数据来自 D1 的演示数据
- `/demo/qa/ask` 不触发任何外网请求
- **交付物**：`com.ruoyi.health` 全套代码 + 接口返回示例

---

## D3 · 主链路：健康报告生成（当场可演示）

**当天目标**：这是面试现场唯一当场跑的链路，必须稳定、可复现。

### 任务清单
- [ ] 实现 `POST /demo/report/generate`：接收 `healthUserId` + `reportPeriod`（如 `2026-W48`）
- [ ] 聚合链路：查 `t_glucose_record` + `t_diet_record` + `t_exercise_record` → 拼固定模板 → 生成 `report_json` → 写回 `t_health_report`
- [ ] 模板里带三段：**指标概览 / 饮食运动建议 / 风险提示**，文字用固定句式 + 真实数据填充（保证每次生成结果一致）
- [ ] 状态机：`GENERATING → SUCCESS`，状态写 Redis（无 Redis 时降级为 MySQL 字段轮询）
- [ ] RabbitMQ 异步可选：默认同步返回；加一个 `demo.async=true` 开关，打开后走 MQ（演示时**不开**）
- [ ] 写一条演示脚本 `demo/run_demo.sh`：curl 登录 → 触发生成 → 查详情 → 打印报告

### vibecoding prompt
```
在 D2 的基础上实现主链路 POST /demo/report/generate，参数 healthUserId 和 reportPeriod。
流程：查 t_glucose_record / t_diet_record / t_exercise_record 三张表 → 用固定模板拼出 report_json（包含"指标概览""饮食运动建议""风险提示"三段，数值用真实查询数据替换）→ 写入 t_health_report → 返回 reportId。
生成状态用 status 字段，先写 GENERATING 再写 SUCCESS；如果本地有 Redis 就把状态也写一份，没有就只用 MySQL 字段，不要让服务因为连不上 Redis 启动失败。
RabbitMQ 做成开关 demo.async=true 时才启用，默认同步。
新建 demo/run_demo.sh：先用 curl 登录拿 token，再调生成接口，再查 detail 接口，把报告的 JSON 格式化打印出来。
写完后跑一遍 run_demo.sh，把生成的报告内容贴给我，确认三次生成结果一致。
```

### 验收标准
- `run_demo.sh` 一次跑通，输出完整报告
- 同一组参数连跑 3 次，`report_json` 完全一致（stub 可复现）
- **交付物**：主链路代码 + `demo/run_demo.sh` + 报告样例

---

## D4 · 前端 3 页（浏览器里能点）

**当天目标**：从「Postman 演示」升级为「浏览器演示」。

### 任务清单
- [ ] 在 `ruoyi-admin/src/main/resources/static/` 下建 3 个静态页（Vue3 CDN + Axios）：

| 页面 | 内容 |
|---|---|
| `login.html` | 调用 RuoYi 的 `/login` 接口，存 token 到 localStorage |
| `index.html` | 五个功能卡片 + 侧边栏，点「健康报告生成」跳到报告页 |
| `report.html` | 输入 userId/周期 → 触发生成 → 三段式展示报告 |

- [ ] 每页顶部放「糖护士 · AI 慢病健康管理」标题栏，蓝白配色，跟表述文档配图风格一致
- [ ] Axios 统一带 `Authorization: Bearer <token>`，401 时跳回登录页
- [ ] 用 Nginx 或直接 springboot 静态资源映射访问

### vibecoding prompt
```
在 C:/Users/hp/Desktop/糖护士demo/ruoyi-admin/src/main/resources/static 下建 3 个静态页：login.html、index.html、report.html。
用 Vue3 CDN（unpkg 或 jsdelivr）+ Axios，不要 npm、不要构建步骤，Spring Boot 直接托管。
login.html 调 RuoYi 的 POST /login，把 token 存 localStorage，成功后跳 index.html。
index.html 显示五个功能卡片（控糖方案、饮食推荐、AI 问答、运动方案、健康报告），蓝白配色，顶部标题"糖护士 · AI 慢病健康管理"，点健康报告跳 report.html。
report.html 有 userId 和周期输入框，点按钮调 D3 的 /demo/report/generate 和 /demo/report/detail/{id}，按"指标概览/饮食运动建议/风险提示"三段展示报告。
所有请求带 Authorization: Bearer token，401 跳回登录页。
完成后启动服务，告诉我三个页面的访问地址。
```

### 验收标准
- 浏览器打开 → 登录 → 功能列表 → 生成报告 → 三段报告展示，全程不用 Postman
- **交付物**：`static/` 下 3 个页面 + 可演示的浏览器链路

---

## D5 · 联调 + 演示证据 + 面试话术

**当天目标**：从「能跑」变成「能讲、能拿出证据」。

### 任务清单
- [ ] 全流程联调，修掉 D1~D4 遗留 bug
- [ ] 录 3 分钟演示视频：登录 → 功能列表 → 生成报告 → 讲一个技术点
- [ ] 写 `README.md`：项目介绍 + 架构图（mermaid）+ 一键启动命令 + 演示步骤 + 截图
- [ ] 写 `坑与解决.md`：从表述文档 4.x.6/4.x.7 提炼 5 个坑（Feign 超时、MQ 幂等、缓存一致性、AI 幻觉约束、报告聚合性能），每个按「现象 → 定位 → 解决 → 面试怎么讲」四段写
- [ ] 写 3 段话术（可直接背）：
  1. **30 秒项目介绍**：一句话定位 + 技术栈 + 你负责的部分
  2. **2 分钟技术选型**：为什么这么拆、为什么用这些中间件
  3. **2 分钟难点故事**：一个坑的完整 STAR
- [ ] 简历 3 条带数字描述（23 张表、5 个功能、4 个中间件等真实数字，不编造 QPS）

### vibecoding prompt
```
基于 D1~D4 完成的糖护士 demo，帮我做交付收尾：
1. 全流程联调，把发现的 bug 修掉；
2. 写 README.md：项目简介、mermaid 架构图、一键启动命令（MySQL 建库导SQL → 启动 RuoYiApplication → 访问页面）、演示步骤、关键截图占位；
3. 写 坑与解决.md：Feign 超时、MQ 幂等、缓存一致性、AI 幻觉约束、报告聚合性能这 5 个坑，每个按"现象→定位→解决→面试怎么讲"写；
4. 写 3 段面试话术到 话术.md：30 秒项目介绍、2 分钟技术选型、2 分钟难点 STAR；
5. 写 简历3条.md，用真实数字（5 个功能、23 张表、4 个中间件等），不编造性能数据。
所有内容基于我已完成的 demo 事实，不要虚构我没做的功能。
```

### 验收标准
- README 按步骤从零能跑通（找人照着做一遍）
- 3 段话术能在不看稿的情况下讲完
- **交付物**：完整 demo + README + 坑与解决.md + 话术.md + 3 分钟录屏

---

## 每天怎么推进

1. 你发当天「vibecoding prompt」给我（直接复制整段）
2. 我执行 → 自动验证（编译 / 启动 / 接口 / 页面）→ 一句话回报结果
3. 验收通过 → 你回复「继续」，进入下一天
4. 卡住时我会说明情况 + 已尝试方案，不盲目补丁

## 时间盒

| 天 | 主题 | 硬交付物 |
|---|---|---|
| D1 | 基线 + 建表 | RuoYi 可登录 + 5 张表有数据 |
| D2 | 后端骨架 | 6 个接口全通 |
| D3 | 主链路 | 报告生成当场可跑、3 次结果一致 |
| D4 | 前端 3 页 | 浏览器全流程可点 |
| D5 | 证据 + 话术 | README + 录屏 + 话术 + 简历描述 |

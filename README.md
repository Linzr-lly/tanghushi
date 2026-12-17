# 糖护士（TangNurse）

面向糖尿病患者的慢病管理 Demo 项目，由两部分组成：**控糖餐食推荐前端** 与 **AI 慢病智能问答后端**。项目以"低 GI 配餐 + 可解释问答"为核心，所有菜品配料、营养估算和回答引用均围绕糖尿病患者的安全使用重新设计。

## 目录结构

```
.
├── tangnurse/        # 前端：七天餐食计划、控糖菜谱、采购清单、AI 问诊
├── tanghushi-ai/     # 后端：AI 慢病智能问答服务（Spring Boot 4 + Spring AI Alibaba）
├── docs/             # 需求表述、数据库设计、排期、答辩与竞品对照文档
│   └── figs/         # 文档配图（图 14～图 28）
```

> 注：后端目录名为 `tanghushi-ai`（项目早期命名），与前端 `tangnurse` 同属一个仓库。

## 核心功能

### 前端 `tangnurse`

- **七天餐桌计划**：三餐排布、份数切换（默认 2 人份），一键生成采购清单
- **控糖菜谱库**：6 道低 GI 家常菜，每道含每份热量 / 碳水 / 膳食纤维 / 蛋白质估算、GI 等级、配餐要点与配料优化说明
- **采购清单**：按超市货架分区自动聚合，支持勾选与库存联动
- **厨房库存**：常备食材维护，减少重复购买
- **AI 问诊**：SSE 流式回答，展示引用来源、置信度、风险提示，支持点赞点踩反馈
- 数据存于浏览器 `localStorage`，刷新不丢；`.env` 可配置后端地址与演示用户 ID

六道菜品均按糖尿病配餐原则改造：

| 菜品 | 关键改造 |
|---|---|
| 无糖莓果烤燕麦 | 去枫糖浆、去高糖无花果 → 肉桂 + 低 GI 莓果 + 无糖希腊酸奶 |
| 香草三文鱼藜麦碗 | 盐减半、油减量，加西兰花，保留藜麦与高蛋白 |
| 番茄罗勒全麦意面 | 精制通心粉 → 全麦意面，加鹰嘴豆与菠菜 |
| 椰香鹰嘴豆咖喱 | 全脂椰浆 → 低脂椰浆 + 无糖酸奶，印度饼 → 全麦薄饼减量 |
| 水波蛋牛油果全麦吐司 | 酸种白面包 → 全麦酸种，保留优质脂肪与蛋白 |
| 烤番茄红扁豆浓汤 | 面包丁 → 烤南瓜籽，高汤 → 低钠 |

### 后端 `tanghushi-ai`

基于 Spring Boot 4.1.3 + Spring AI Alibaba 2.0.3.0 的问答服务，核心链路：

1. **Query 改写**：将口语化问题补全为标准检索 query（无 API Key 时降级为原问题）
2. **混合检索**：关键词 + 向量召回，RRF 融合
3. **重排序**：可插拔 Cross-Encoder / gte-rerank 接口
4. **置信度闸门**：高风险问题或低置信度直接走兜底答案，不调用 LLM
5. **引用强校验**：答案中每条引用必须回查命中片段，防止幻觉
6. **SSE 流式输出** + 会话历史 + 反馈闭环 + 定时知识维护任务

**无 API Key 也能启动**：自动降级为抽取式回答与本地内存检索，方便本地演示；设置 `DASHSCOPE_API_KEY` 后启用真实 LLM 与重排序能力。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vite 5 + React 18 + TypeScript + Tailwind CSS 3.4 + lucide-react |
| 后端 | JDK 17 + Spring Boot 4.1.3 + Spring AI Alibaba 2.0.3.0 + Jackson 3 |
| 数据存储 | H2（默认）/ MySQL，Redis、Elasticsearch、RabbitMQ 可插拔 |
| 检索增强 | Query Rewrite + 混合检索 + RRF + Rerank + 置信度兜底 |

## 快速开始

### 启动后端

需要 JDK 17+ 与 Maven 3.9+：

```bash
cd tanghushi-ai
mvn spring-boot:run
# 或打包后运行
mvn clean package -DskipTests
java -jar target/tanghushi-ai-1.0.0.jar
```

默认监听 `http://localhost:8081`。无 Key 可直接跑；启用真实模型：

```bash
export DASHSCOPE_API_KEY=你的Key   # Windows PowerShell: $env:DASHSCOPE_API_KEY="你的Key"
```

### 启动前端

```bash
cd tangnurse
npm install
cp .env.example .env
npm run dev
```

编辑 `.env` 指向后端地址：

```
VITE_QA_API_BASE=http://localhost:8081
VITE_QA_USER_ID=1001
```

> Vite 环境变量在**构建时内联**，修改 `.env` 后需重启 dev server 或重新 `npm run build`。

### 验证

```bash
cd tanghushi-ai && mvn test          # 59 个测试
cd tangnurse && npm run build        # TypeScript 类型检查 + 生产构建
```

## 文档索引

| 文档 | 内容 |
|---|---|
| `docs/表述文档（按审核标准修订版）.docx` | 完整功能表述文档，含 4.2.8 控糖餐品库与配餐方案落地 |
| `docs/表述文档.docx` | 表述文档初稿 |
| `docs/新增功能（功能三至五）.md` | 新增三个 AI 功能的 Markdown 版与图引用 |
| `docs/糖护士Demo-数据库表结构梳理与E-R图.md` | 表结构与 E-R 设计 |
| `docs/糖护士Demo-每日vibecoding执行计划.md` | 5 天 Demo 开发计划 |
| `docs/7天微服务0-1开发排期表.md` | 单体 / 小型微服务工期与排期 |
| `docs/MediRAG链路对照与答辩能力矩阵.md` | 与 MediRAG 的 RAG 链路对照及二次开发判断 |
| `docs/4.2.8_控餐方案.md` | 控餐方案章节源稿 |

## 说明与免责声明

- 菜品营养数字为基于配料用量的**估算值**，正式使用请按《中国食物成分表》与实际品牌复核。
- 本项目为技术演示 Demo，**不构成医疗诊断或治疗建议**；糖尿病患者的具体饮食与用药请遵医嘱。

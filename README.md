# 糖护士（TangNurse）

面向糖尿病患者的慢病管理**个人项目（独立设计与开发）**，由两部分组成：**控糖餐食推荐前端** 与 **AI 慢病智能问答后端**。项目以"低 GI 配餐 + 可解释问答"为核心，所有菜品配料、营养估算和回答引用均围绕糖尿病患者的安全使用重新设计。

## 项目定位

这是一个**由个人独立完成需求梳理、架构设计、前后端开发、工程化改造与文档沉淀的全栈项目**，不是教学示例或脚手架演示，也不对外提供诊疗服务：

- **完整业务实现**：控糖餐食前端（6 道低 GI 菜谱、七天餐桌计划、采购清单、库存联动）、AI 问答后端 RAG 全链路（问句改写 → BM25/kNN 混合检索 → RRF 融合 → 重排 → 置信度闸门 → 引用强校验 → SSE 流式输出）
- **工程化实践**：JWT 认证与越权治理、dev/test/prod 配置分层、Flyway 版本化迁移、Actuator 健康检查、Docker Compose、可插拔中间件（Elasticsearch / Redis / RabbitMQ）、79 个自动化测试
- **架构演进**：本仓库是单体基线，可独立运行；微服务版（C-1/C-2：common / auth / knowledge / qa + Nginx 网关）已拆到独立仓库 [tanghushi-micro](https://github.com/Linzr-lly/tanghushi-micro)，评估与后续路线见 [docs/微服务改造可行性评估与拆分方案.md](docs/微服务改造可行性评估与拆分方案.md)

> 项目用途限于个人技术实践、学习研究与答辩展示；商业与医疗场景限制见文末免责声明。

## 目录结构

```
.
├── tangnurse/        # 前端：七天餐食计划、控糖菜谱、采购清单、AI 问诊
├── tanghushi-ai/     # 后端单体基线：AI 慢病智能问答服务（Spring Boot 4 + Spring AI Alibaba）
├── docs/             # 需求表述、数据库设计、排期、答辩与竞品对照文档
│   └── figs/         # 文档配图（图 14～图 28）
```

> 微服务版（C-1/C-2）已拆到独立仓库 [Linzr-lly/tanghushi-micro](https://github.com/Linzr-lly/tanghushi-micro)，本仓库只保留单体基线。

> 注：后端目录名为 `tanghushi-ai`（项目早期命名），与前端 `tangnurse` 同属一个仓库。

## 核心功能

### 前端 `tangnurse`

- **七天餐桌计划**：三餐排布、份数切换（默认 2 人份），一键生成采购清单
- **控糖菜谱库**：6 道低 GI 家常菜，每道含每份热量 / 碳水 / 膳食纤维 / 蛋白质估算、GI 等级、配餐要点与配料优化说明
- **采购清单**：按超市货架分区自动聚合，支持勾选与库存联动
- **厨房库存**：常备食材维护，减少重复购买
- **AI 问诊**：SSE 流式回答，展示引用来源、置信度、风险提示，支持点赞点踩反馈
- 数据存于浏览器 `localStorage`，刷新不丢；`.env` 可配置后端服务地址（用户身份由 JWT 决定）
- 前端已内置餐食服务客户端 `src/api/meal.ts`：登录态下优先从后端同步餐食数据，后端不可达或未登录时自动回落 `localStorage`（离线可用）。本仓库单体基线无 meal 接口，默认走离线；微服务版在兄弟仓库 [tanghushi-micro](https://github.com/Linzr-lly/tanghushi-micro)，配 `VITE_QA_API_BASE=http://localhost:8080` 即可启用后端同步。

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
2. **ES 混合检索**（阶段 B）：BM25 match + `dense_vector` kNN（text-embedding-v4，1024 维），RRF(k=60) 融合，自动建索引与向量化灌库
3. **重排序**：可插拔 Cross-Encoder / gte-rerank 接口
4. **置信度闸门**：高风险问题或低置信度直接走兜底答案，不调用 LLM
5. **引用强校验**：答案中每条引用必须回查命中片段，防止幻觉
6. **SSE 流式输出** + 会话历史 + 反馈闭环 + 定时知识维护任务

工程化基础：**JWT 认证与越权治理**（用户身份由服务端令牌决定，跨用户访问会话返回 403）、dev/prod/test 配置分层、Flyway 版本化迁移、Actuator 健康检查。检索侧同样是**可插拔**的：`QA_RETRIEVAL_MODE=memory|es`，未启动 ES 或缺少 Key 时自动降级，不阻塞启动。

**无 API Key 也能启动**：自动降级为抽取式回答与本地内存检索，方便本地运行与功能验证；设置 `DASHSCOPE_API_KEY` 后启用真实 LLM 与重排序能力。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vite 5 + React 18 + TypeScript + Tailwind CSS 3.4 + lucide-react |
| 后端 | JDK 17 + Spring Boot 4.1.3 + Spring AI Alibaba 2.0.3.0 + Spring Security + Jackson 3 |
| 数据存储 | H2（dev/test）/ MySQL（prod，Flyway 迁移）/ Elasticsearch 8（向量检索已接入），Redis、RabbitMQ 可插拔 |
| 检索增强 | Query Rewrite + BM25/kNN 混合检索 + RRF + Rerank + 置信度兜底 |
| 向量化 | 百炼 `text-embedding-v4`（1024 维），无 Key 降级离线哈希向量 |
| 工程化 | JWT 无状态认证、profile 分层、Flyway、Actuator、Docker Compose（MySQL + Elasticsearch） |

## 架构演进

当前交付形态是**单体分层 + 可插拔基础设施**：业务能力集中在一个 Spring Boot 应用内，但检索、缓存、上下文、反馈均已抽象为接口并按 profile 切换实现，天然具备按业务域拆分的条件。

**微服务版已独立成仓**：[Linzr-lly/tanghushi-micro](https://github.com/Linzr-lly/tanghushi-micro)，本仓库作为单体基线一行未动、可独立运行。微服务侧已完成 C-1（`common` + `qa` + `knowledge`，跨服务检索 + 超时降级）与 C-2（`auth` 独占用户表 + Nginx 网关统一入口，auth/qa 共享 `JWT_SECRET` 本地验签），90 个测试全绿。服务边界、落地路线与代价见 [微服务改造可行性评估与拆分方案](docs/微服务改造可行性评估与拆分方案.md)；7 天小型微服务的工期口径见 [7天微服务0-1开发排期表](docs/7天微服务0-1开发排期表.md)。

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

默认监听 `http://localhost:8081`，使用 `dev` profile（H2 内存库，零外部依赖）。无 Key 可直接跑；启用真实模型：

```bash
export DASHSCOPE_API_KEY=你的Key   # Windows PowerShell: $env:DASHSCOPE_API_KEY="你的Key"
```

**登录**：后端提供 `POST /api/v1/auth/login`，dev 内置测试账号 `demo / demo1234`。前端进入「AI 问诊」会先显示登录卡片，登录后自动携带 JWT，无需手工配置用户 ID。

**ES 向量检索模式**（阶段 B）：

```bash
cd tanghushi-ai && docker compose up -d elasticsearch
export QA_RETRIEVAL_MODE=es ES_URL=http://localhost:9200
# Windows: set QA_RETRIEVAL_MODE=es && set ES_URL=http://localhost:9200
export DASHSCOPE_API_KEY=你的Key   # 启用 text-embedding-v4 真实语义向量
java -jar target/tanghushi-ai-1.0.0.jar
```

启动时自动建索引并把 15 条知识片段向量化灌入 ES；无 Key 时降级为离线哈希向量（仅打通 kNN 链路）。链路、配置项与降级策略详见 `tanghushi-ai/README.md`；Linux VM + Docker 的逐步实机验证见 [docs/ES向量检索实机验证指南.md](docs/ES向量检索实机验证指南.md) 与 `tanghushi-ai/scripts/verify-es.sh`。

**prod profile**（MySQL + Flyway）：

```bash
cd tanghushi-ai && docker compose up -d mysql
export SPRING_PROFILES_ACTIVE=prod MYSQL_PASSWORD=tanghushi123
export JWT_SECRET=replace-with-a-random-32-bytes-secret DEMO_PASSWORD=your-demo-password
java -jar target/tanghushi-ai-1.0.0.jar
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
```

用户身份由后端签发的 JWT 决定，前端不再配置用户 ID。

> Vite 环境变量在**构建时内联**，修改 `.env` 后需重启 dev server 或重新 `npm run build`。

### 验证

```bash
cd tanghushi-ai && mvn test          # 79 个测试（含 ES 向量检索与鉴权集成测试）
cd tangnurse && npm run build        # TypeScript 类型检查 + 生产构建
```

## 文档索引

| 文档 | 内容 |
|---|---|
| `docs/表述文档（按审核标准修订版）.docx` | 完整功能表述文档，含 4.2.8 控糖餐品库与配餐方案落地 |
| `docs/表述文档.docx` | 表述文档初稿 |
| `docs/新增功能（功能三至五）.md` | 新增三个 AI 功能的 Markdown 版与图引用 |
| `docs/糖护士Demo-数据库表结构梳理与E-R图.md` | 表结构与 E-R 设计 |
| `docs/糖护士Demo-每日vibecoding执行计划.md` | 5 天开发执行计划 |
| `docs/7天微服务0-1开发排期表.md` | 单体 / 小型微服务工期与排期 |
| `docs/微服务改造可行性评估与拆分方案.md` | 微服务可行性结论、服务边界与分阶段落地路线 |
| `docs/MediRAG链路对照与答辩能力矩阵.md` | 与 MediRAG 的 RAG 链路对照及二次开发判断 |
| `docs/4.2.8_控餐方案.md` | 控餐方案章节源稿 |
| `docs/ES向量检索实机验证指南.md` | Linux VM + Docker 下 ES 灌库与检索的逐步验证 |
| `docs/ES验证_终端速跑命令.md` | 上者的纯命令速跑版 |
| 独立仓库 [tanghushi-micro](https://github.com/Linzr-lly/tanghushi-micro) | 微服务工程（C-1/C-2）结构、启动与验证 |

## 免责声明

> 本项目为**个人独立开发的技术实践与学习研究项目**，不面向真实患者提供诊疗服务。使用前请完整阅读以下条款。

### 1. 医疗健康声明

- 本项目的菜谱、营养估算、配餐建议及 AI 问答内容，**仅供技术实践与信息参考，不构成医疗诊断、治疗、用药建议或任何形式的 medical advice**。
- 糖尿病等慢病的饮食、运动与用药方案存在显著的个体差异，须由具备资质的执业医师或注册营养师结合患者实际情况制定。**请遵医嘱，切勿依据本项目输出自行调整治疗方案或延误正规就医**。
- 如出现不适或急症，请立即前往正规医疗机构就诊。项目方不对因使用本项目内容而产生的任何健康后果承担责任。

### 2. 数据与隐私

- 项目内的知识库、用户 ID、问答记录等均为**虚构的演示数据**，不含真实个人身份信息、病历或健康档案。
- 当前版本将问答历史与反馈存储于本地 H2 数据库、浏览器 `localStorage` 等本地环境，未主动向第三方传输个人信息。
- 如需在真实场景部署并接入真实用户数据，使用方应自行完成《个人信息保护法》《数据安全法》《网络安全法》等法律法规要求的合规评估，落实告知同意、最小必要、加密存储、访问控制、数据脱敏与留痕审计等措施，并依法履行个人信息保护影响评估义务。

### 3. 营养数据与 AI 生成内容

- 菜品热量、碳水化合物、膳食纤维、蛋白质及 GI 等级均为**基于配料用量的粗略估算值**，来源为通用食物成分参考数据，未针对具体品牌、产地、烹饪损耗和个体代谢差异做校正，**不保证准确性与完整性**。正式使用请按《中国食物成分表》及实际产品标签复核。
- AI 问答结果由检索增强与模型生成链路产出，**可能存在事实错误、引用偏差或信息过期**。系统已设置置信度闸门、引用强校验与安全兜底机制，但不能消除全部风险，关键内容务必人工核验。
- 项目输出**不得作为临床决策依据、药品说明书替代物或健康声明使用**。

### 4. 知识产权与第三方依赖

- 前端界面基于 VibeFather 的 `meal-planner-grocery-list-app` 模板进行中文定制，模板版权归原作者所有；菜品配图为 AI 生成或模板自带素材，仅用于本项目界面展示。
- 项目依赖的 Spring Boot、Spring AI Alibaba、React、Vite、Tailwind CSS 等开源组件，其使用与分发分别遵循各自的开源许可证，具体以对应依赖仓库的 LICENSE 文件为准。
- 表述文档、排期表等文档为项目组编写，仅供学习与答辩演示使用。

### 5. 使用限制

- 本项目**不得用于任何商业诊疗、健康建议发布、医疗器械或软件即服务（Saas）场景**，除非使用方自行取得相应资质与审批。
- 使用者应自行评估本地运行、二次开发及公开部署的安全风险。因使用、修改或部署本项目造成的任何直接或间接损失，项目作者不承担法律责任。

---

如对以上内容有疑问，或计划将本项目用于学习研究之外的场景，请先咨询相应的法律与医疗专业人士。

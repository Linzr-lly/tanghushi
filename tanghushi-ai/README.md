# 糖护士 AI 慢病智能问答服务（tanghushi-ai）

《表述文档》4.3「功能三：AI 慢病智能问答」的可运行实现。
Spring Boot 4.1.3 + Spring AI Alibaba 2.0.3.0（DashScope qwen-plus）+ Java 17。
已补齐工程化基础：**JWT 认证、越权治理、dev/prod 配置分层、Flyway 版本化迁移、健康检查**。

## 核心链路

```
POST /api/v1/ai/qa/ask   (Authorization: Bearer <JWT>)
  ↓ JwtAuthenticationFilter 校验签名与过期，写入 SecurityContext
  ↓ 会话定位（新建/校验归属，跨用户 403）
  ↓ 高频问答缓存 qa:hot:{sha256(question)}
  ↓ 闸门 QaGuardService.decide
      ① 问句改写 QwenQueryRewriter      超时/异常/坏 JSON → 原问题直出
      ② 混合召回 KnowledgeRetriever     关键词覆盖率 + 字符 bigram 余弦 → RRF(k=60)
      ③ 置信度评估 ConfidenceEvaluator   词法50% + 语义25% + 均值25%，<0.45 兜底
  ↓ 回答生成 AnswerGenerator            qwen-plus（引用[n]）→ 失败/无引用降级抽取式
  ↓ 引用强校验 CitationChecker          只承认本次召回集合里的 chunkId
  ↓ 落库 tb_consult_message / tb_qa_hit + 上下文 + 高频缓存
```

用户身份由服务端签发的 JWT 决定，**不再信任前端自报的 `X-User-Id`**。

## 目录结构

```
src/main/java/com/tangnurse/ai/qa
├── controller/QaController          # ask(含SSE) / history / feedback
├── controller/AuthController        # login / me
├── security/                        # JwtService / JwtAuthenticationFilter / SecurityConfiguration / CurrentUser
├── service/QaService                # 主流程编排
├── service/QaGuardService           # 闸门：改写→召回→置信度→放行/兜底
├── rewrite/  confidence/  retriever/  rerank/  answer/
├── cache/  context/  feedback/  persistence/  job/  config/
src/main/resources
├── application.yml                  # 公共配置 + profiles.active
├── application-dev.yml              # 默认：H2 内存库 + schema.sql，零外部依赖
├── application-prod.yml             # MySQL + Flyway，密钥走环境变量
├── application-test.yml             # CI 独立 H2 库
├── schema.sql                       # dev/test 建表
├── db/migration/V1__init.sql        # prod Flyway 迁移（MySQL）
├── data/knowledge_base.json         # 15 条慢病知识片段
└── es/slow_disease_kb-mapping.json  # ES 索引 mapping
```

## 快速开始（dev，零外部依赖）

```bat
set JAVA_HOME=D:\Develop\JDK17
D:\Develop\apache-maven-3.9.16\bin\mvn -f D:\code_heima\Java_file\tanghushi\tanghushi-ai\pom.xml spring-boot:run
```

默认端口 **8081**；无 `DASHSCOPE_API_KEY` 时用 H2 + 内存检索 + 抽取式回答。

## 认证

| 接口 | 说明 |
|---|---|
| `POST /api/v1/auth/login` | 演示账号 `demo / demo1234`（dev），返回 `{token,userId,username,expiresIn}` |
| `GET /api/v1/auth/me` | 返回当前令牌对应的用户 |

除登录与健康检查外，`/api/**` 全部要求 `Authorization: Bearer <token>`；无/错/篡改令牌返回 401，跨用户访问会话返回 403。

```bash
TOKEN=$(curl -s -X POST http://localhost:8081/api/v1/auth/login \
  -H "Content-Type: application/json" -d '{"username":"demo","password":"demo1234"}' \
  | python -c "import sys,json;print(json.load(sys.stdin)['token'])")

curl -s -X POST http://localhost:8081/api/v1/ai/qa/ask \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"question":"早上血糖高能吃粥吗"}'
```

> JWT 用 HS256 自实现（避免 Jackson 2/3 冲突），密钥 `JWT_SECRET` 至少 32 字符；dev 有内置开发密钥，**prod 必须显式设置**。
> 演示账号密码启动时用 BCrypt 编码、仅驻留内存；生产应替换为 `tb_app_user` 表与注册/密码管理流程。

## 接口

### 1) 发起问答 `POST /api/v1/ai/qa/ask`

```json
{
  "sessionId": 408916510732455936,
  "messageId": 408916510782787585,
  "answer": "根据慢病知识库资料... [1]",
  "citeList": [{"docId":1001,"chunkId":1001001,"chunkNo":1,"chapter":"第二章 饮食治疗","contentType":3,"score":0.6923}],
  "riskTip": "以上内容仅供健康科普参考，不能替代医生的诊断与治疗建议；如有不适请及时就医。",
  "degraded": true,
  "answerMode": "extractive",
  "confidenceScore": 0.6069
}
```

`answerMode`：`llm` / `extractive` / `fallback` / `cache`。
请求加 `"stream":true` 返回 SSE：多段 `{"type":"delta","text":"..."}`，最后一条 `{"type":"done","payload":{完整 AskResponse}}`。

### 2) 查询历史 `GET /api/v1/ai/qa/message/{sessionId}?page=1&size=20`
### 3) 提交反馈 `POST /api/v1/ai/qa/feedback`

`score`：1 点赞，-1 点踩，0 取消。只能对助手消息反馈；跨用户 403。

## 配置分层与开关

| profile | 用途 | 数据库 |
|---|---|---|
| `dev`（默认） | 本地 / 答辩演示 | H2 内存，`spring.sql.init` 建表 |
| `test` | CI 测试 | 独立 H2 内存库 |
| `prod` | 生产 / Docker | MySQL，Flyway 自动迁移 |

| 配置 | 默认 | 可选项 |
|---|---|---|
| `tangnurse.ai.qa.retrieval.mode` | `memory` | `es` |
| `tangnurse.ai.qa.context.mode` | `memory` | `redis` |
| `tangnurse.ai.qa.cache.mode` | `memory` | `redis` |
| `tangnurse.ai.qa.feedback.mode` | `memory` | `rabbitmq` |
| `tangnurse.ai.qa.rerank.enabled` | `false` | `true`（需 DASHSCOPE_API_KEY） |
| `tangnurse.ai.qa.answer.mode` | `auto` | `llm` / `extractive` |

## 生产接入（prod）

```bat
docker compose up -d mysql
set SPRING_PROFILES_ACTIVE=prod
set MYSQL_PASSWORD=tanghushi123
set JWT_SECRET=replace-with-a-random-32-bytes-secret
set DEMO_PASSWORD=your-demo-password
java -jar target\tanghushi-ai-1.0.0.jar
```

- Flyway 自动执行 `db/migration/V1__init.sql`，表结构变更走新增版本脚本，不再手工执行 SQL
- `DASHSCOPE_API_KEY` 启用 qwen-plus 改写与生成；`tangnurse.ai.qa.rerank.enabled=true` 启用 gte-rerank
- ES / Redis / RabbitMQ 接入方式与索引 mapping 见 `es/slow_disease_kb-mapping.json`，通过上表开关切换
- 健康检查：`GET /actuator/health`

## 测试

```bat
D:\Develop\apache-maven-3.9.16\bin\mvn -f ...\pom.xml test
```

68 个测试：原有 59 个（改写降级/置信度/RRF/检索/引用约束/编排/SSE）+ 新增 9 个鉴权集成测试（401 / 篡改签名 / 登录 / 越权 403 / CORS 预检 / 健康检查）。

## 已知限制

- 演示账号来自配置而非用户表，生产需替换为数据库用户体系与注册流程。
- ES 检索当前实现关键词路（`match` title/content）；向量路需接入 embedding 客户端后与关键词路做 RRF，mapping 已预留 `emb`。
- 反馈的消费端（点踩率统计、高频未答问题清单）未实现。
- `qaKbRefreshJob` 用 `@Scheduled(cron="0 0 3 * * *")` 占位，生产由 XXL-Job 调度。
- 用户健康档案摘要（withProfile）未接入健康服务，Prompt 中仅预留位置。

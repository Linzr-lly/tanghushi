# 糖护士 AI 慢病智能问答服务（tanghushi-ai）

《表述文档》4.3「功能三：AI 慢病智能问答」的可运行实现。
Spring Boot 4.1.3 + Spring AI Alibaba 2.0.3.0（DashScope qwen-plus）+ Java 17。

## 核心链路

```
POST /api/v1/ai/qa/ask
  ↓ 会话定位（新建/校验归属）
  ↓ 高频问答缓存 qa:hot:{sha256(question)}
  ↓ 闸门 QaGuardService.decide
      ① 问句改写 QwenQueryRewriter      超时/异常/坏 JSON → 原问题直出
      ② 混合召回 KnowledgeRetriever     关键词覆盖率 + 字符 bigram 余弦 → RRF(k=60)
      ③ 置信度评估 ConfidenceEvaluator   词法50% + 语义25% + 均值25%，<0.45 兜底
  ↓ 回答生成 AnswerGenerator            qwen-plus（引用[n]）→ 失败/无引用降级抽取式
  ↓ 引用强校验 CitationChecker          只承认本次召回集合里的 chunkId
  ↓ 落库 tb_consult_message / tb_qa_hit + 上下文 + 高频缓存
```

## 目录结构

```
src/main/java/com/tangnurse/ai/qa
├── controller/QaController          # ask(含SSE) / history / feedback
├── service/QaService                # 主流程编排
├── service/QaGuardService           # 闸门：改写→召回→置信度→放行/兜底
├── rewrite/                         # QwenQueryRewriter（qwen-plus 改写+关键词）
├── confidence/                      # 置信度、高风险分级、兜底文案
├── retriever/                       # 接口 + 内存检索 + ES检索 + RRF
├── rerank/                          # 百炼 gte-rerank（失败降级原排序）
├── answer/                          # LLM生成 / 抽取式 / 路由 / 引用校验
├── cache/                           # 高频缓存 memory | redis
├── context/                         # 会话上下文 memory | redis
├── feedback/                        # 反馈事件 memory | rabbitmq
├── persistence/                     # tb_consult_session/message/qa_hit JDBC 仓储
├── job/MaintenanceJob               # qaKbRefreshJob（本地 @Scheduled 替代 XXL-Job）
└── config/                          # QaProperties / QaRuntimeProperties / 装配
src/main/resources
├── application.yml                  # 默认 memory + H2，零外部依赖启动
├── application-mysql.yml            # --spring.profiles.active=mysql
├── schema.sql / schema-mysql.sql    # 三张核心表（含 4.3.2 补丁字段）
├── data/knowledge_base.json         # 15 条慢病知识片段（本地检索数据源）
└── es/slow_disease_kb-mapping.json  # ES 索引 mapping（ik + dense_vector 1024）
```

## 快速开始

```bat
set JAVA_HOME=D:\Develop\JDK17
D:\Develop\apache-maven-3.9.16\bin\mvn -f D:\code_heima\Java_file\tanghushi\tanghushi-ai\pom.xml spring-boot:run
```

- 默认端口 **8081**，无 `DASHSCOPE_API_KEY` 时用 H2 + 内存检索 + 抽取式回答（启动时自动关闭 DashScope 模型装配）。
- 配置 `DASHSCOPE_API_KEY` 后自动启用 qwen-plus 改写与生成；`tangnurse.ai.qa.rerank.enabled=true` 启用 gte-rerank。

## 接口

统一请求头 `X-User-Id`（网关透传的用户健康档案 ID，缺失返回 400）。

### 1) 发起问答 `POST /api/v1/ai/qa/ask`

```bash
curl -s -X POST http://localhost:8081/api/v1/ai/qa/ask \
  -H "X-User-Id: 10001" -H "Content-Type: application/json" \
  -d '{"question":"早上血糖高能吃粥吗"}'
```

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

`answerMode`：`llm` 大模型生成 / `extractive` 抽取式降级 / `fallback` 证据不足兜底 / `cache` 高频缓存。
请求加 `"stream":true` 返回 SSE：多段 `{"type":"delta","text":"..."}`，最后一条 `{"type":"done","payload":{完整 AskResponse}}`。

### 2) 查询历史 `GET /api/v1/ai/qa/message/{sessionId}?page=1&size=20`

```bash
curl -s "http://localhost:8081/api/v1/ai/qa/message/<sessionId>?page=1&size=20" -H "X-User-Id: 10001"
```

### 3) 提交反馈 `POST /api/v1/ai/qa/feedback`

```bash
curl -s -X POST http://localhost:8081/api/v1/ai/qa/feedback \
  -H "X-User-Id: 10001" -H "Content-Type: application/json" \
  -d '{"messageId":<assistantMessageId>,"score":1,"comment":"有用"}'
```

`score`：1 点赞，-1 点踩，0 取消。只能对助手消息反馈；跨用户 403。

## 配置开关（application.yml）

| 配置 | 默认 | 可选项 |
|---|---|---|
| `tangnurse.ai.qa.retrieval.mode` | `memory` | `es` |
| `tangnurse.ai.qa.context.mode` | `memory` | `redis` |
| `tangnurse.ai.qa.cache.mode` | `memory` | `redis` |
| `tangnurse.ai.qa.feedback.mode` | `memory` | `rabbitmq` |
| `tangnurse.ai.qa.rerank.enabled` | `false` | `true`（需 DASHSCOPE_API_KEY） |
| `tangnurse.ai.qa.answer.mode` | `auto` | `llm` / `extractive` |

阈值均可热调：`confidence.threshold=0.45`、`lexical-weight=0.50`、`semantic-weight=0.25`、`mean-weight=0.25`、`rewrite.timeout-ms=2500`、`cache.freq-threshold=2`。

## 生产接入

- **MySQL**：执行 `schema-mysql.sql`，启动加 `--spring.profiles.active=mysql`（环境变量 `MYSQL_HOST/PORT/DB/USER/PASSWORD`）。
- **ES**：建索引 `PUT /slow_disease_kb`（mapping 见 `es/slow_disease_kb-mapping.json`），写入 `chunk_id/doc_id/chunk_no/title/content/chapter/content_type/emb`，置 `retrieval.mode=es`。
- **Redis**：`context.mode=redis`、`cache.mode=redis`（key：`qa:ctx:{sessionId}`、`qa:hot:{hash}`、`qa:hotfreq:{hash}`）。
- **RabbitMQ**：`feedback.mode=rabbitmq`，topic 交换机 `qa.exchange`，路由键 `qa.feedback.{userId}`。
- **qwen-plus / gte-rerank**：设置 `DASHSCOPE_API_KEY`。

## 测试

```bat
D:\Develop\apache-maven-3.9.16\bin\mvn -f ...\pom.xml test
```

59 个测试：改写降级/置信度权重与阈值/高风险模板/JSON 序列化与校验/RRF/检索/引用约束/编排（H2 + 内存实现）/SSE/上下文装配。

## 已知限制

- ES 检索当前实现关键词路（`match` title/content）；向量路需接入 embedding 客户端后与关键词路做 RRF，mapping 已预留 `emb`。
- 反馈的消费端（点踩率统计、高频未答问题清单）未实现，事件已发布到接口/内存或 RabbitMQ。
- `qaKbRefreshJob` 用 `@Scheduled(cron="0 0 3 * * *")` 占位，生产由 XXL-Job 调度。
- 用户健康档案摘要（withProfile）未接入健康服务，Prompt 中仅预留位置。

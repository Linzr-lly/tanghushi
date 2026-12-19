# 糖护士 AI 慢病智能问答服务（tanghushi-ai）

《表述文档》4.3「功能三：AI 慢病智能问答」的可运行实现，也是个人独立开发的全栈项目「糖护士」的后端组成部分（项目整体定位见 [仓库根 README](../README.md)）。
Spring Boot 4.1.3 + Spring AI Alibaba 2.0.3.0（DashScope qwen-plus）+ Java 17。
已补齐工程化基础：**JWT 认证、越权治理、dev/prod 配置分层、Flyway 版本化迁移、健康检查**；阶段 B 接入 **Elasticsearch 8 向量检索**（BM25 + dense_vector kNN + RRF）。

## 核心链路

```
POST /api/v1/ai/qa/ask   (Authorization: Bearer <JWT>)
  ↓ JwtAuthenticationFilter 校验签名与过期，写入 SecurityContext
  ↓ 会话定位（新建/校验归属，跨用户 403）
  ↓ 高频问答缓存 qa:hot:{sha256(question)}
  ↓ 闸门 QaGuardService.decide
      ① 问句改写 QwenQueryRewriter      超时/异常/坏 JSON → 原问题直出
      ② 混合召回 KnowledgeRetriever     memory 模式：覆盖率 + bigram 余弦；es 模式：BM25 + kNN → RRF(k=60)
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
├── embedding/                       # EmbeddingClient / 百炼 text-embedding-v4 / 离线哈希向量 / none
├── cache/  context/  feedback/  persistence/  job/  config/
│   └── config/EsIndexInitializer   # ES 模式启动自检：建索引 + 向量化 bulk 灌库
src/main/resources
├── application.yml                  # 公共配置 + profiles.active
├── application-dev.yml              # 默认：H2 内存库 + schema.sql，零外部依赖
├── application-prod.yml             # MySQL + Flyway，密钥走环境变量
├── application-test.yml             # CI 独立 H2 库
├── schema.sql                       # dev/test 建表
├── db/migration/V1__init.sql        # prod Flyway 迁移（MySQL）
├── data/knowledge_base.json         # 15 条慢病知识片段（ES 模式灌库数据源）
└── es/
    ├── slow_disease_kb-mapping-standard.json  # 默认 mapping（standard 分词，无需插件）
    └── slow_disease_kb-mapping.json          # IK 分词版（需安装 analysis-ik 插件）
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
| `POST /api/v1/auth/login` | dev 内置测试账号 `demo / demo1234`，返回 `{token,userId,username,expiresIn}` |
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

| 配置 / 环境变量 | 默认 | 可选项 |
|---|---|---|
| `tangnurse.ai.qa.retrieval.mode` / `QA_RETRIEVAL_MODE` | `memory` | `es` |
| `tangnurse.ai.qa.context.mode` | `memory` | `redis` |
| `tangnurse.ai.qa.cache.mode` | `memory` | `redis` |
| `tangnurse.ai.qa.feedback.mode` | `memory` | `rabbitmq` |
| `tangnurse.ai.qa.rerank.enabled` | `false` | `true`（需 DASHSCOPE_API_KEY） |
| `tangnurse.ai.qa.answer.mode` | `auto` | `llm` / `extractive` |
| `tangnurse.ai.qa.es.url` / `ES_URL` | `http://localhost:9200` | ES 8 地址 |
| `tangnurse.ai.qa.es.bootstrap` / `ES_BOOTSTRAP` | `true` | 关闭后由外部维护索引 |
| `tangnurse.ai.qa.es.embedding.mode` / `EMBEDDING_MODE` | `auto` | `dashscope` / `hash` / `none` |

## 阶段 B：Elasticsearch 向量检索

```
问句 → EmbeddingClient（text-embedding-v4，1024 维）→ query_vector
  ├─ 路 A  BM25：match title(boost 2) / content，_score 除以本次最高分归一化
  └─ 路 B  kNN：knn field=emb, k=20, num_candidates=100，_score 还原为 cosine
       → RrfFusion(k=60) 融合定序
       → semanticScore = 关键词分 × (1-vectorWeight) + 余弦 × vectorWeight
       → 低分过滤 floor = max(0.25, top × 0.55) → gte-rerank → 置信度闸门
```

索引 `slow_disease_kb` 的 `emb` 为 `dense_vector(dims=1024, similarity=cosine, hnsw)`；默认 mapping 用 `standard` 分词，开箱无需 IK 插件（IK 版见 `es/slow_disease_kb-mapping.json`，通过 `ES_MAPPING` 切换）。`EsIndexInitializer` 在启动时自检：索引不存在则按 mapping 创建，索引为空则把 15 条知识片段向量化后 `_bulk` 灌入并 `_refresh`。

```bat
docker compose up -d elasticsearch
set QA_RETRIEVAL_MODE=es
set ES_URL=http://localhost:9200
set DASHSCOPE_API_KEY=你的Key
java -jar target\tanghushi-ai-1.0.0.jar
```

启动日志出现 `知识检索使用 ES 混合模式` 与 `ES 索引 slow_disease_kb 灌库完成` 即接入成功。验证：

```bash
curl http://localhost:9200/slow_disease_kb/_count
curl -X POST http://localhost:9200/slow_disease_kb/_search -H "Content-Type: application/json" \
  -d '{"knn":{"field":"emb","query_vector":[...],"k":5,"num_candidates":50}}'
```

**降级策略**：ES 不可达或 `_search` 失败 → 召回为空 → 闸门兜底，登录/历史等不受影响；向量化或 kNN 失败 → 自动退回 BM25 关键词路；`bootstrap` 失败只告警不阻塞启动。未配置 Key 时 `EMBEDDING_MODE=auto` 降级为离线哈希向量（仅用于打通 kNN 链路、**非语义向量**），`EMBEDDING_MODE=none` 则只跑 BM25。**切换 embedding 实现后必须清空重建索引**，保证查询向量与索引向量同源。

### Linux 虚拟机实机验证（有 Docker）

> 📖 **需要照着一步步操作**：见 [docs/ES向量检索实机验证指南.md](../docs/ES向量检索实机验证指南.md)，含完整命令、每步预期输出、7 项检查含义与排错速查表；只想复制命令跑可用 [docs/ES验证_终端速跑命令.md](../docs/ES验证_终端速跑命令.md)。以下为速查摘要。

Windows 本机无 Docker 时，把 ES 放到 Linux VM，应用仍可跑在 Windows 主机上：

```bash
# VM 上
sudo sysctl -w vm.max_map_count=262144
docker run -d --name tanghushi-es -p 9200:9200 \
  -e discovery.type=single-node -e xpack.security.enabled=false \
  -e "ES_JAVA_OPTS=-Xms512m -Xmx512m" \
  docker.elastic.co/elasticsearch/elasticsearch:8.15.0
# 或把仓库拷到 VM 后执行：docker compose up -d elasticsearch
```

```bat
:: Windows 主机（VM 防火墙/安全组需放行 9200，ES_URL 用 VM 的 IP 而非 localhost）
set QA_RETRIEVAL_MODE=es
set ES_URL=http://<VM_IP>:9200
set DASHSCOPE_API_KEY=你的Key
java -jar target\tanghushi-ai-1.0.0.jar
```

启动日志出现 `知识检索使用 ES 混合模式` 与 `ES 索引 slow_disease_kb 灌库完成：15 条片段` 即灌库成功。把仓库 clone/拷到 VM 后跑一键校验脚本（依赖 curl + python3，不需要 jq）：

```bash
chmod +x tanghushi-ai/scripts/verify-es.sh
tanghushi-ai/scripts/verify-es.sh http://127.0.0.1:9200
# 6 项检查：集群健康 / dense_vector mapping / _count=15 / 文档 1024 维向量 / BM25 / kNN 自查询
APP_URL=http://<运行应用的主机>:8081 tanghushi-ai/scripts/verify-es.sh http://127.0.0.1:9200
# 追加第 7 项：登录 → 混合召回 → 引用校验 → 落库
REBUILD=1 tanghushi-ai/scripts/verify-es.sh http://127.0.0.1:9200
# 删除索引；换 embedding 模式后重启应用即可按新向量重灌
```

脚本取索引内文档自带的 `emb` 做 kNN 自查询，因此不调用 embedding API 也能验证向量索引是否可检索；自查询 `_score≈1.0`（ES cosine 的 `_score=(1+cos)/2`）。想验证真实语义泛化，配置 `DASHSCOPE_API_KEY` + `EMBEDDING_MODE=dashscope`、`REBUILD=1` 删索引重灌，再用与原文不同词面的问题（如「空腹血糖偏高，早餐喝白粥合适吗」）看能否召回相关片段。

常见坑：`vm.max_map_count` 未调导致 ES 起不来；ES 8 默认开 security（须 `xpack.security.enabled=false` 或配 `ES_USERNAME`/`ES_PASSWORD`）；跨机用了 `localhost`；索引已有数据时 `bootstrap` 会跳过灌库（须先 `REBUILD=1`）；哈希向量与百炼向量不同源，切换后必须重建索引。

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
- ES 向量检索见「阶段 B」；Redis / RabbitMQ 通过上表开关切换
- 健康检查：`GET /actuator/health`

## 测试

```bat
D:\Develop\apache-maven-3.9.16\bin\mvn -f ...\pom.xml test
```

79 个测试：阶段 A 66 个（改写降级/置信度/RRF/检索/引用约束/编排/SSE/鉴权）+ 阶段 B 13 个（哈希向量、ES 混合检索两路请求体与 RRF 融合、向量路/embedding 失败降级、低分过滤、建索引与 bulk 灌库、es 模式全链路集成）。ES 相关测试使用内置 HTTP 桩，无需真实 ES 即可运行。

## 已知限制

- 演示账号来自配置而非用户表，生产需替换为数据库用户体系与注册流程。
- ES 接入使用 JDK HttpClient 直连 REST，未引入 spring-data-elasticsearch；ES 8 的 IK 分词、索引别名/滚动重建、向量索引参数调优未做。本机无 Docker CLI，真实 ES 容器下的灌库与检索未做实机验证，已由 HTTP 桩完成全链路集成测试。
- 反馈的消费端（点踩率统计、高频未答问题清单）未实现。
- `qaKbRefreshJob` 用 `@Scheduled(cron="0 0 3 * * *")` 占位，生产由 XXL-Job 调度。
- 用户健康档案摘要（withProfile）未接入健康服务，Prompt 中仅预留位置。

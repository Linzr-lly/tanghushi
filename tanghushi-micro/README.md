# C-1 微服务拆分工程（路线 B）

原单体工程 `../tanghushi-ai/` **保持原样可运行**，本目录是按 [微服务改造可行性评估与拆分方案](../docs/微服务改造可行性评估与拆分方案.md) 的 C-1 阶段新建的聚合工程。

## 模块

| 模块 | 端口 | 职责 |
|---|---|---|
| `tanghushi-common` | — | 共享契约：`RetrieveRequest` / `RetrievedChunk` / `KnowledgeRetriever` / `RrfFusion` / DTO / 异常 / 配置属性 |
| `tanghushi-knowledge` | 8083 | ES 混合检索（BM25 + kNN + RRF）、embedding、索引灌库；唯一接口 `POST /internal/v1/retrieve` |
| `tanghushi-qa` | 8082 | 闸门编排、回答生成、SSE、会话/反馈；检索通过 `RemoteKnowledgeRetriever` 走 HTTP |

## 构建与测试

```bash
cd tanghushi-micro
mvn test                      # 85 个测试（knowledge 19 + qa 66）
mvn package -DskipTests
```

## 本地启动（无 ES，内存检索）

```bash
# 终端 1
QA_RETRIEVAL_MODE=memory SERVER_PORT=8083 java -jar tanghushi-knowledge/target/tanghushi-knowledge-1.0.0.jar
# 终端 2
KNOWLEDGE_MODE=remote KNOWLEDGE_URL=http://127.0.0.1:8083 SERVER_PORT=8082 java -jar tanghushi-qa/target/tanghushi-qa-1.0.0.jar
```

Windows CMD 用 `set VAR=value` 代替 `export VAR=value`。

## 验证

```bash
curl -s http://127.0.0.1:8083/actuator/health
curl -s http://127.0.0.1:8082/actuator/health
curl -s -X POST http://127.0.0.1:8083/internal/v1/retrieve -H 'Content-Type: application/json' \
  -d '{"originalQuestion":"早上血糖高能吃粥吗","rewrittenQuestion":"血糖 粥","keywords":["血糖","粥"],"topK":8}'
TOKEN=$(curl -s -X POST http://127.0.0.1:8082/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"demo","password":"demo1234"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")
curl -s -X POST http://127.0.0.1:8082/api/v1/ai/qa/ask -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"question":"早上血糖高能吃粥吗"}'
```

**降级验证**：停掉 knowledge-service 后再发同一个问题，qa 日志出现 `远程检索失败，降级为本地内存检索`，问答仍返回引用与 `answerMode=extractive`，不是 500。

## Docker Compose

```bash
mvn package -DskipTests
docker compose up -d
# knowledge: 8083，qa: 8082，ES: 9200
```

jar 通过卷挂载进容器，改代码后重新 `mvn package` 再 `docker compose restart` 即可。

## 与 C-4 的关系

C-1 只用 `RestClient` 直连（`KNOWLEDGE_URL`），**不引入 Nacos/Feign**。C-4 会把 `RemoteKnowledgeRetriever` 的实现换成 OpenFeign 客户端，服务端契约 `/internal/v1/retrieve` 与 DTO 不变，`QaGuardService` / `QaService` 无需改动。

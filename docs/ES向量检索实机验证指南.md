# ES 向量检索实机验证指南（Linux VM + Docker 一步步跑）

> 适用阶段：阶段 B「Elasticsearch 混合向量检索」接入后的**实机验证**。
> 目标：在 Windows 本机没有 Docker 的情况下，把 ES 8 跑在 Linux 虚拟机里，验证 **建索引 → 向量化灌库 → BM25 检索 → kNN 向量检索 → 应用侧混合召回全链路**。
> 配套脚本：`tanghushi-ai/scripts/verify-es.sh`（依赖 `curl` + `python3`，不需要 jq）。
> **只想复制命令跑**：见 [ES验证_终端速跑命令.md](ES验证_终端速跑命令.md)（纯命令版，按 VM / Windows 分区）。

---

## 第 0 步：先认清拓扑和要填的地址

```
┌── Linux 虚拟机（有 Docker）──────────┐        ┌── Windows 主机 ──────────────┐
│ Elasticsearch 8.15.0  :9200         │◄───────│ 应用 java -jar  :8081        │
│ 索引 slow_disease_kb（15 条 + emb）  │  ES_URL │ 启动时自动建索引/灌库         │
│ 执行 verify-es.sh 做校验              │───────►│ 被 APP_URL 调用做全链路校验   │
└─────────────────────────────────────┘  8081   └──────────────────────────────┘
```

先记下两个地址，后面所有命令里的占位符都替换成它们：

| 占位符 | 含义 | 怎么拿 |
|---|---|---|
| `<VM_IP>` | 虚拟机的 IP（从 Windows 能访问到的那个） | VM 上 `ip addr` / `hostname -I` |
| `<HOST_IP>` | Windows 主机的 IP（从 VM 能访问到的那个） | Windows 上 `ipconfig`，或 VM 上 `ip route` 看网关 |

**准备清单**（缺一项就先补齐再往下走）：

- VM：Docker 可用、能拉 `docker.elastic.co/elasticsearch/elasticsearch:8.15.0`、有 `curl` 和 `python3`
- Windows：JDK 17、`tanghushi-ai/target/tanghushi-ai-1.0.0.jar`（本地已构建；没有就 `mvn package -DskipTests`）
- 两端网络互通：VM 的 9200 能被 Windows 访问，Windows 的 8081 能被 VM 访问（第 5 步要用到）

> 主路径是「**ES 在 VM，应用留在 Windows**」，因为 jar 不在 git 仓库里，clone 到 VM 后还得 scp jar。
> 如果两端都放 VM，见文末「附录 B：应用也放 VM」。

---

## 第 1 步：VM 上启动 Elasticsearch

### 1.1 调内核参数（ES 容器起不来的头号原因）

```bash
sudo sysctl -w vm.max_map_count=262144
# 永久生效（重启 VM 后仍有效）
echo 'vm.max_map_count=262144' | sudo tee -a /etc/sysctl.conf
sysctl vm.max_map_count        # 应输出 262144
```

VM 内存建议 ≥ 2GB；ES 堆给 512m 即可。

### 1.2 两种起法，任选一种

**方式 A：直接 `docker run`（最省事）**

```bash
docker run -d --name tanghushi-es -p 9200:9200 \
  -e discovery.type=single-node \
  -e xpack.security.enabled=false \
  -e "ES_JAVA_OPTS=-Xms512m -Xmx512m" \
  -v tanghushi-es-data:/usr/share/elasticsearch/data \
  docker.elastic.co/elasticsearch/elasticsearch:8.15.0
```

容器已存在想重复执行时，用 `docker start tanghushi-es`（不要重复 `docker run`，会报名称冲突）。加了数据卷后，删容器不会丢索引数据。

**方式 B：用仓库的 compose（把仓库拷到 VM 或 `git clone` 后）**

```bash
cd tanghushi/tanghushi-ai
docker compose up -d elasticsearch
```

compose 里已配好单节点、关闭 security、512m 堆、数据卷 `es-data` 和 healthcheck。

### 1.3 验收

```bash
docker ps --filter name=tanghushi-es        # STATUS 应为 Up ... (healthy)
curl -s http://127.0.0.1:9200/_cluster/health
```

预期：返回 JSON 里 `"status":"yellow"`（或 green）、`"number_of_nodes":1`。
**单节点 `yellow` 是正常的**——副本分片无处可分配，不影响检索；脚本也不会因 yellow 判失败。

失败判据：容器反复重启 → 查 `docker logs tanghushi-es`，九成是 `vm.max_map_count` 或内存不足。

---

## 第 2 步：打通网络（从 Windows 探 VM 的 9200）

VM 上放行端口（按发行版二选一）：

```bash
sudo firewall-cmd --add-port=9200/tcp --permanent && sudo firewall-cmd --reload   # firewalld
sudo ufw allow 9200                                                              # ufw
```

如果用的是云服务器/虚拟机平台，还要在**安全组**放行 9200；桥接/NAT 网络下确认 Windows 能 ping 通 `<VM_IP>`。

在 **Windows**（Git Bash 或 CMD）验收：

```bash
curl -s http://<VM_IP>:9200/_cluster/health
```

能返回 JSON 才算通。**跨机不要写 `localhost`**——`localhost` 在 Windows 上指向 Windows 自己。

---

## 第 3 步：Windows 启动应用，触发自动建索引与灌库

应用启动时的 `EsIndexInitializer` 会自检：索引不存在则按 `es/slow_disease_kb-mapping-standard.json` 创建；索引为空则把 `data/knowledge_base.json` 的 **15 条**知识片段向量化后 `_bulk` 灌入并 `_refresh`。**不需要手工导数据**。

在 Windows CMD（jar 所在目录，或写绝对路径）：

```bat
set JAVA_HOME=D:\Develop\JDK17
set QA_RETRIEVAL_MODE=es
set ES_URL=http://<VM_IP>:9200
set DASHSCOPE_API_KEY=你的百炼Key
java -jar target\tanghushi-ai-1.0.0.jar
```

Git Bash 用户把 `set` 换成 `export`，路径用 `/d/...`。

**这一轮先不配 Key 也能跑通**：`EMBEDDING_MODE=auto` 时无 Key 会自动降级为本地 `HashingEmbeddingClient`（1024 维哈希向量，只用于打通 kNN 链路、**不是语义向量**）。想直接验证真实语义，就配 Key 并看第 6 步。

### 3.1 逐条核对启动日志（这是灌库成功的判据）

| 日志 | 含义 |
|---|---|
| `知识检索使用 ES 混合模式: http://<VM_IP>:9200/slow_disease_kb, BM25 + kNN(k=20) + RRF(k=60)` | 已切到 ES 模式 |
| `问句向量化使用百炼 text-embedding-v4（1024 维）` 或 `问句向量化使用本地哈希向量` | 当前 embedding 实现 |
| `ES 索引 slow_disease_kb 已创建（mapping=...）` | 建索引成功 |
| `ES 索引 slow_disease_kb 灌库完成：15 条片段（embedding=...）` | **灌库成功** |
| `ES 索引 slow_disease_kb 已有 15 条片段，跳过灌库` | 索引已有数据，正常跳过 |

出现 `ES 索引初始化失败，检索将自动降级` → 看异常信息，通常是 ES_URL 不通或 security 开着。
出现 `知识片段向量化失败，索引仅写入文本字段` → 灌了 15 条但**没有 emb**，第 4 步检查项 4/6 必挂，需按第 6 步重建。

### 3.2 手工确认灌库结果（可选）

Windows 或 VM 上执行：

```bash
curl -s http://<VM_IP>:9200/slow_disease_kb/_count          # {"count":15,...}
curl -s http://<VM_IP>:9200/slow_disease_kb/_mapping | python3 -c \
  "import sys,json;d=json.load(sys.stdin);print(d['slow_disease_kb']['mappings']['properties']['emb'])"
```

`emb` 应为 `dense_vector / dims=1024 / similarity=cosine / index=true / hnsw`。

---

## 第 4 步：VM 上跑一键校验脚本（6 项检查）

### 4.1 拿到脚本

```bash
git clone https://github.com/Linzr-lly/tanghushi.git
cd tanghushi
chmod +x tanghushi-ai/scripts/verify-es.sh
```

> 仓库里脚本是 LF 换行；若从 Windows 复制过去出现 `bad interpreter: ^M`，先 `sed -i 's/\r$//' tanghushi-ai/scripts/verify-es.sh`。

### 4.2 执行

```bash
tanghushi-ai/scripts/verify-es.sh http://127.0.0.1:9200
```

参数也可写成环境变量 `ES_URL=... ./verify-es.sh`；索引名不是默认 `slow_disease_kb` 时加 `ES_INDEX=xxx`。

### 4.3 预期输出与每项含义

```
==> 1. 集群连通性 http://127.0.0.1:9200
  PASS 集群状态 yellow / nodes=1
==> 2. 索引 slow_disease_kb 与 dense_vector mapping
  PASS emb: type=dense_vector dims=1024 similarity=cosine index=True
==> 3. 灌库条数（_count）
  PASS 已灌入 15 条知识片段
==> 4. 抽样文档与向量维度
  PASS 文档 1001001 的 emb 为 1024 维（content: ...）
==> 5. BM25 关键词检索（match content）
  PASS 命中 N 条，top1 chunk_id=1001001
==> 6. kNN 向量检索（用索引内自向量自查询）
  PASS 命中 5 条，top1 chunk_id=1001001，_score=1.0000（自查询应≈1.0，即 cos≈1.0）
==> 结果
全部检查通过：ES 灌库与 BM25 / kNN 检索均可用。
```

| 检查项 | 实际做了什么 | 通过标准 |
|---|---|---|
| 1 | `GET /_cluster/health` | 能连上，打印状态与节点数 |
| 2 | `GET /{index}/_mapping` | `emb` 为 dense_vector、dims=1024、cosine、index=true |
| 3 | `GET /{index}/_count` | ≥ 15 条 |
| 4 | `GET /{index}/_doc/1001001` | 文档存在且 `emb` 长度 1024 |
| 5 | `_search` + `match content:"早上血糖高能吃粥吗"` | 命中数 > 0 |
| 6 | `_search` + `knn(field=emb, query_vector=文档自带 emb, k=5)` | 命中数 > 0，top1 `_score≈1.0` |

**第 6 项的关键技巧**：用索引内文档自带的向量做「自查询」，因此**不调用任何 embedding API** 也能证明 HNSW 向量索引确实可检索。ES cosine 的 `_score=(1+cos)/2`，自己查自己 cos≈1，所以 `_score≈1.0`。命中条数由分词与 k 值决定，数值不必与示例完全一致；**只要不是 FAIL 即可**。

脚本退出码：全通过 0，有 FAIL 则 1（可直接接进 CI）。

---

## 第 5 步：追加应用侧全链路校验（第 7 项）

这一步验证的不是 ES 本身，而是**应用是否真的在用 ES 混合召回**：登录 → 闸门 → BM25+kNN+RRF → 引用强校验 → 落库。

从 VM 执行，所以 `APP_URL` 要填 **Windows 主机的 IP**，并先放行 Windows 防火墙的 8081：

```bash
APP_URL=http://<HOST_IP>:8081 tanghushi-ai/scripts/verify-es.sh http://127.0.0.1:9200
```

前 6 项照常跑完，末尾追加：

```
==> 7. 应用侧混合检索全链路 http://<HOST_IP>:8081
ANSWER_MODE=extractive CITES=3 CONFIDENCE=0.95
TOP_CITE docId=1001 chunkId=1001001 score=0.9
  PASS 登录→混合召回→引用校验→落库 全链路放行
```

判定逻辑（`verify-es.sh` 第 121–143 行）：用 `demo / demo1234` 登录换 JWT → 问「早上血糖高能吃粥吗」→ 要求 `citeList` 非空、`answerMode != fallback`、`confidenceScore >= 0.45`。任一不满足即 FAIL。

> 演示账号是 **dev profile** 内置的；若应用以 `prod` 启动，密码取自 `DEMO_PASSWORD`，需给脚本换账号或改成 dev。
> FAIL 时先看应用日志有没有 `ES 向量路检索失败，本次仅关键词路`——有则说明 kNN 路挂了但被降级掩盖了。

---

## 第 6 步（可选但推荐）：验证真实语义泛化

前面用哈希/自查询只证明「链路通」，不证明「语义向量有用」。要验证真实语义：

1. VM 上删索引（脚本只负责删，重灌由应用重启触发）：
   ```bash
   REBUILD=1 tanghushi-ai/scripts/verify-es.sh http://127.0.0.1:9200
   ```
2. Windows 上**停掉应用**，带上 Key 重启（显式指定 embedding 模式更直观）：
   ```bat
   set QA_RETRIEVAL_MODE=es
   set ES_URL=http://<VM_IP>:9200
   set DASHSCOPE_API_KEY=你的百炼Key
   set EMBEDDING_MODE=dashscope
   java -jar target\tanghushi-ai-1.0.0.jar
   ```
3. 确认日志出现 `问句向量化使用百炼 text-embedding-v4（1024 维）` 和 `灌库完成：15 条片段`，再跑一遍第 4、5 步。
4. 用**与知识库原文不同词面**的问题问应用，看能否召回相关片段：
   ```bash
   TOKEN=$(curl -s -X POST http://localhost:8081/api/v1/auth/login \
     -H 'Content-Type: application/json' -d '{"username":"demo","password":"demo1234"}' \
     | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")
   curl -s -X POST http://localhost:8081/api/v1/ai/qa/ask \
     -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
     -d '{"question":"空腹血糖偏高，早餐喝白粥合适吗"}'
   ```
   看 `citeList` 是否仍命中饮食/粥相关片段、`confidenceScore` 是否 ≥ 0.45、`answerMode` 是否不是 `fallback`。

> ⚠️ **切换 embedding 实现必须清空重建索引**。哈希向量和百炼向量不同源，混用会出现「查得到但相似度异常」。
> 另外 `bootstrap` 只在**索引不存在或为空**时灌库，索引已有 15 条会打印 `跳过灌库`——所以只改环境变量不删索引，向量不会更新。

---

## 第 7 步：收尾与复用

```bash
docker stop tanghushi-es          # 停容器，数据卷 es-data 保留
docker start tanghushi-es         # 再起，索引还在
```

再起应用时会打印 `已有 15 条片段，跳过灌库`，不用重灌。想彻底重来：

```bash
docker volume ls                       # 方式 A 是 tanghushi-es-data；compose 是 tanghushi-ai_es-data
docker rm -f tanghushi-es
docker volume rm tanghushi-es-data
```

---

## 排错速查表

| 现象 | 原因 | 动作 |
|---|---|---|
| ES 容器反复重启 | `vm.max_map_count` 未调 / 内存不足 | 回到第 1.1 步；`docker logs tanghushi-es` |
| 检查项 1 FAIL「连不上 ES」 | 端口、防火墙/安全组、容器状态 | `curl` 从 VM 本机 → 再从 Windows 逐层定位 |
| 检查项 2 FAIL「索引不存在或 mapping 不符」 | 应用没以 es 模式启动，或用了 IK 版 mapping | 核对 `QA_RETRIEVAL_MODE=es`、启动日志；`ES_MAPPING` 默认是 standard 版 |
| 检查项 3 FAIL「仅 N 条」 | 灌库没跑完 / bootstrap 被关 / 索引建到别的名字 | 看日志 `灌库完成`，确认 `ES_BOOTSTRAP=true`、`ES_INDEX` 与脚本一致 |
| 检查项 4/6 FAIL「向量维度异常 / kNN 无命中」 | 灌库时向量化失败，只写了文本字段 | 看日志 `知识片段向量化失败`；配 Key 或显式 `EMBEDDING_MODE=hash`，再 `REBUILD=1` 重启应用 |
| 检查项 5 FAIL「BM25 无命中」 | 索引为空 / 分词器不符 | 先过检查项 3；中文 `standard` 按单字切分也能命中，别误装 IK |
| 检查项 6 `_score` 远小于 1.0 | 自查询却没排到自己 | 向量维度或 `emb` 字段异常，按检查项 4 处理 |
| 检查项 7 FAIL「登录失败」 | 应用没起 / 8081 没放行 / 用了 prod 密码 | Windows 防火墙放行 8081；`APP_URL` 用 `<HOST_IP>` 而非 `localhost` |
| 检查项 7 FAIL「走了兜底或引用为空」 | ES 不可达、置信度 < 0.45 | 看应用日志是否有 `ES 向量路检索失败`；先保证检查项 1–6 全绿 |
| 脚本 `bad interpreter: ^M` | 从 Windows 拷贝带了 CRLF | `sed -i 's/\r$//' verify-es.sh` |
| 首页/历史正常但问答总是兜底 | ES 挂了被降级策略掩盖 | `curl <ES_URL>/_cluster/health`，重启 ES 后重跑脚本 |

---

## 附录 A：环境变量速查

| 变量 | 默认 | 用在哪 |
|---|---|---|
| `QA_RETRIEVAL_MODE` | `memory` | 应用；设 `es` 才启用 ES 检索与启动自检 |
| `ES_URL` | `http://localhost:9200` | 应用；跨机必须写 `<VM_IP>` |
| `ES_INDEX` | `slow_disease_kb` | 应用与脚本共用；两边要一致 |
| `ES_BOOTSTRAP` | `true` | 应用；关掉则假定索引由外部维护 |
| `ES_MAPPING` | `es/slow_disease_kb-mapping-standard.json` | 应用；IK 版另需装插件 |
| `EMBEDDING_MODE` | `auto` | 应用；`auto` = 有 Key 走 dashscope，无 Key 走 hash；另可 `none`（只跑 BM25） |
| `DASHSCOPE_API_KEY` | 空 | 应用；真实语义向量与 LLM 改写/生成 |
| `ES_KNN_K` / `ES_NUM_CANDIDATES` | 20 / 100 | 应用；kNN 召回参数 |
| `ES_USERNAME` / `ES_PASSWORD` | 空 | 应用；ES 开了 security 时填 |
| `ES_URL`（脚本位置参数） | `http://127.0.0.1:9200` | 脚本；`./verify-es.sh <url>` 或 `ES_URL=...` |
| `ES_INDEX`（脚本） | `slow_disease_kb` | 脚本 |
| `APP_URL` | 空 | 脚本；填了才跑第 7 项 |
| `REBUILD` | `0` | 脚本；`=1` 只删索引并退出，需重启应用重灌 |

## 附录 B：应用也放到 VM 上

```bash
# Windows 上把 jar 传过去
scp tanghushi-ai/target/tanghushi-ai-1.0.0.jar user@<VM_IP>:/opt/tanghushi/

# VM 上
cd /opt/tanghushi
export QA_RETRIEVAL_MODE=es ES_URL=http://127.0.0.1:9200 DASHSCOPE_API_KEY=你的Key
java -jar tanghushi-ai-1.0.0.jar
```

此时 ES 与应用同机，`ES_URL` 用 `127.0.0.1:9200`，`APP_URL=http://127.0.0.1:8081`，其余步骤与验证命令不变。

## 附录 C：脚本没有覆盖、但可以手工确认的点

- 应用日志是否**没有** `ES 向量路检索失败，本次仅关键词路`（降级被掩盖的情况）
- `GET <ES_URL>/{index}/_search` 带 `knn` + `query.match` 双路时 RRF 融合后的排序（应用日志/单测已覆盖）
- ES 数据量增长后的 `hnsw` 参数调优、IK 分词、索引别名滚动重建 —— 属于已知限制，未在本指南范围

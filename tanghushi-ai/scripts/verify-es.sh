#!/usr/bin/env bash
# 阶段 B 实机验证：ES 索引 / 灌库结果 / BM25 检索 / kNN 向量检索 / 应用侧混合检索
#
# 前置：Linux 虚拟机上已用 Docker 启动 Elasticsearch 8（单节点、关闭 xpack security）
#   sudo sysctl -w vm.max_map_count=262144
#   docker run -d --name tanghushi-es -p 9200:9200 \
#     -e discovery.type=single-node -e xpack.security.enabled=false \
#     -e ES_JAVA_OPTS="-Xms512m -Xmx512m" \
#     docker.elastic.co/elasticsearch/elasticsearch:8.15.0
#   # 或者把本仓库拷到 VM 后：docker compose up -d elasticsearch
#
# 然后启动应用触发灌库（Windows 主机或 VM 均可，ES_URL 指向 VM 的 IP）：
#   QA_RETRIEVAL_MODE=es ES_URL=http://<VM_IP>:9200 java -jar tanghushi-ai-1.0.0.jar
# 日志出现 "ES 索引 slow_disease_kb 灌库完成：15 条片段" 即灌库成功。
#
# 用法：
#   ./verify-es.sh                                   # ES 在本机 9200
#   ./verify-es.sh http://192.168.1.20:9200         # 指定 ES 地址
#   APP_URL=http://<host>:8081 ./verify-es.sh       # 额外验证应用侧全链路
#   REBUILD=1 ./verify-es.sh                        # 删除索引，之后重启应用重灌
#
# 依赖：curl、python3（Linux 发行版一般自带），不需要 jq。

set -euo pipefail

ES_URL="${1:-${ES_URL:-http://127.0.0.1:9200}}"
ES_URL="${ES_URL%/}"
INDEX="${ES_INDEX:-slow_disease_kb}"
APP_URL="${APP_URL:-}"
FAILED=0

pass() { printf '  \033[32mPASS\033[0m %s\n' "$*"; }
fail() { printf '  \033[31mFAIL\033[0m %s\n' "$*"; FAILED=$((FAILED + 1)); }
step() { printf '\n\033[1m==> %s\033[0m\n' "$*"; }

command -v curl >/dev/null || { echo "缺少 curl"; exit 1; }
command -v python3 >/dev/null || { echo "缺少 python3"; exit 1; }

if [ "${REBUILD:-0}" = "1" ]; then
  step "删除索引 $INDEX（随后重启应用触发重新灌库）"
  curl -fsS -X DELETE "$ES_URL/$INDEX" || true
  echo
  exit 0
fi

step "1. 集群连通性 $ES_URL"
STATUS=$(curl -fsS --max-time 5 "$ES_URL/_cluster/health" \
  | python3 -c 'import sys,json; d=json.load(sys.stdin); print(d["status"]+" / nodes="+str(d["number_of_nodes"]))') \
  || { fail "连不上 ES，检查 9200 端口、VM 防火墙/安全组、容器状态"; exit 1; }
pass "集群状态 $STATUS"

step "2. 索引 $INDEX 与 dense_vector mapping"
MAPPING=$(curl -fsS --max-time 5 "$ES_URL/$INDEX/_mapping" | INDEX="$INDEX" python3 -c '
import sys,json,os
d=json.load(sys.stdin)
if os.environ["INDEX"] not in d:
    print("INDEX_MISSING"); raise SystemExit
p=d[os.environ["INDEX"]]["mappings"]["properties"]
e=p.get("emb",{})
print("type=%s dims=%s similarity=%s index=%s" % (e.get("type"),e.get("dims"),e.get("similarity"),e.get("index")))
if not (e.get("type")=="dense_vector" and e.get("dims")==1024 and e.get("similarity")=="cosine" and e.get("index") is True):
    raise SystemExit(2)
') || { fail "索引不存在或 emb 字段 mapping 不符（dim=1024/cosine/index=true）"; MAPPING="INVALID"; }
[ "$MAPPING" != "INVALID" ] && [ -n "$MAPPING" ] && pass "emb: $MAPPING"

step "3. 灌库条数（_count）"
COUNT=$(curl -fsS --max-time 5 "$ES_URL/$INDEX/_count" \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["count"])') || COUNT=0
if [ "$COUNT" -ge 15 ]; then
  pass "已灌入 $COUNT 条知识片段"
else
  fail "索引内仅 $COUNT 条（预期 15）。先启动应用并确认日志出现 '灌库完成'，或 ES_BOOTSTRAP=true"
fi

step "4. 抽样文档与向量维度"
DOC=$(curl -fsS --max-time 5 "$ES_URL/$INDEX/_doc/1001001") || DOC="{}"
VEC=$(printf '%s' "$DOC" | python3 -c '
import sys,json
d=json.load(sys.stdin)
if not d.get("found"): print("[]"); raise SystemExit
e=d["_source"].get("emb",[])
print(json.dumps(e))
')
DIM=$(printf '%s' "$VEC" | python3 -c 'import sys,json; print(len(json.load(sys.stdin)))')
if [ "$DIM" = "1024" ]; then
  pass "文档 1001001 的 emb 为 1024 维（content: $(printf '%s' "$DOC" | python3 -c 'import sys,json; print(json.load(sys.stdin)["_source"]["content"][:40])')...）"
else
  fail "文档缺失或向量维度异常（dim=$DIM）；哈希/百炼切换后必须清空重建索引"
  VEC="[]"
fi

step "5. BM25 关键词检索（match content）"
BM25=$(curl -fsS --max-time 10 -X POST "$ES_URL/$INDEX/_search" \
  -H 'Content-Type: application/json' \
  -d '{"size":5,"query":{"match":{"content":"早上血糖高能吃粥吗"}},"_source":["chunk_id","doc_id"]}') \
  || BM25='{"hits":{"total":{"value":0},"hits":[]}}'
BM25_TOTAL=$(printf '%s' "$BM25" | python3 -c 'import sys,json; print(json.load(sys.stdin)["hits"]["total"]["value"])')
BM25_TOP=$(printf '%s' "$BM25" | python3 -c 'import sys,json; h=json.load(sys.stdin)["hits"]["hits"]; print(h[0]["_source"]["chunk_id"] if h else "-")')
[ "$BM25_TOTAL" -gt 0 ] && pass "命中 $BM25_TOTAL 条，top1 chunk_id=$BM25_TOP" || fail "BM25 无命中，检查 standard 分词与灌库内容"

step "6. kNN 向量检索（用索引内自向量自查询）"
KNN=$(curl -fsS --max-time 10 -X POST "$ES_URL/$INDEX/_search" \
  -H 'Content-Type: application/json' \
  -d "{\"size\":5,\"knn\":{\"field\":\"emb\",\"query_vector\":$VEC,\"k\":5,\"num_candidates\":50},\"_source\":[\"chunk_id\",\"doc_id\"]}") \
  || KNN='{"hits":{"total":{"value":0},"hits":[]}}'
KNN_INFO=$(printf '%s' "$KNN" | python3 -c '
import sys,json
d=json.load(sys.stdin)
h=d["hits"]["hits"]
if not h: print("0 - 0.0"); raise SystemExit
print("%d %s %.4f" % (d["hits"]["total"]["value"], h[0]["_source"]["chunk_id"], h[0]["_score"]))
')
set -- $KNN_INFO
KNN_TOTAL=$1; KNN_TOP=$2; KNN_SCORE=$3
if [ "$KNN_TOTAL" -gt 0 ]; then
  pass "命中 $KNN_TOTAL 条，top1 chunk_id=$KNN_TOP，_score=$KNN_SCORE（自查询应≈1.0，即 cos≈1.0）"
else
  fail "kNN 无命中，检查 emb 是否写入、dims 是否与 mapping 一致"
fi

if [ -n "$APP_URL" ]; then
  step "7. 应用侧混合检索全链路 $APP_URL"
  TOKEN=$(curl -fsS --max-time 10 -X POST "$APP_URL/api/v1/auth/login" \
    -H 'Content-Type: application/json' -d '{"username":"demo","password":"demo1234"}' \
    | python3 -c 'import sys,json; print(json.load(sys.stdin)["token"])') || TOKEN=""
  if [ -z "$TOKEN" ]; then
    fail "登录失败，检查应用是否启动、dev profile 演示账号"
  else
    ASK=$(curl -fsS --max-time 20 -X POST "$APP_URL/api/v1/ai/qa/ask" \
      -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
      -d '{"question":"早上血糖高能吃粥吗"}')
    printf '%s' "$ASK" | python3 -c '
import sys,json
d=json.load(sys.stdin)
cites=d.get("citeList",[])
mode=d.get("answerMode")
score=d.get("confidenceScore",0)
print("ANSWER_MODE=%s CITES=%d CONFIDENCE=%s" % (mode,len(cites),score))
if not cites or mode=="fallback" or score<0.45: raise SystemExit(2)
if cites: print("TOP_CITE docId=%s chunkId=%s score=%s" % (cites[0]["docId"],cites[0]["chunkId"],cites[0]["score"]))
' && pass "登录→混合召回→引用校验→落库 全链路放行" || fail "应用侧走了兜底或引用为空；查看应用日志是否有 'ES 向量路检索失败'"
  fi
fi

step "结果"
if [ "$FAILED" -eq 0 ]; then
  printf '\033[32m全部检查通过\033[0m：ES 灌库与 BM25 / kNN 检索均可用。\n'
  echo "补充检查：启动应用时日志应出现 '知识检索使用 ES 混合模式'，且不应出现 'ES 向量路检索失败'。"
else
  printf '\033[31m%d 项检查未通过\033[0m\n' "$FAILED"
  exit 1
fi

# ES 验证 · 终端速跑命令（整段复制即可跑）

> 只含命令，原理、预期输出与排错见 [ES向量检索实机验证指南.md](ES向量检索实机验证指南.md)。
> 标注 **VM** 的块粘到 Linux 虚拟机终端，**Windows** 的块粘到 Windows CMD。
> **第 0 步只需改一次 IP**，之后各块可整段复制；命令可重复执行。

---

## 0. 填地址（两端各跑一次，把示例 IP 换成真实值）

**VM**（bash）
```bash
export VM_IP=192.168.1.20
export HOST_IP=192.168.1.10
```

**Windows**（CMD）
```bat
set VM_IP=192.168.1.20
set HOST_IP=192.168.1.10
```

`VM_IP` = 虚拟机 IP（VM 上 `hostname -I`），`HOST_IP` = Windows 主机 IP（Windows 上 `ipconfig`）。

---

## 1. 起 Elasticsearch — **VM**

```bash
sudo sysctl -w vm.max_map_count=262144
echo 'vm.max_map_count=262144' | sudo tee -a /etc/sysctl.conf
docker start tanghushi-es 2>/dev/null || docker run -d --name tanghushi-es -p 9200:9200 -e discovery.type=single-node -e xpack.security.enabled=false -e "ES_JAVA_OPTS=-Xms512m -Xmx512m" -v tanghushi-es-data:/usr/share/elasticsearch/data docker.elastic.co/elasticsearch/elasticsearch:8.15.0
sudo firewall-cmd --add-port=9200/tcp --permanent 2>/dev/null && sudo firewall-cmd --reload 2>/dev/null || true
sudo ufw allow 9200 2>/dev/null || true
docker ps --filter name=tanghushi-es
curl -s http://127.0.0.1:9200/_cluster/health; echo
```

看到 `yellow`（或 `green`）、`number_of_nodes:1` 即成功。

---

## 2. 从 Windows 探一下 ES — **Windows**（CMD）

```bat
curl -s http://%VM_IP%:9200/_cluster/health
```

能返回 JSON 再往下走。

---

## 3. 启动应用触发灌库 — **Windows**（新开一个 CMD，会前台运行，别关）

有百炼 Key 就把 `DASHSCOPE_API_KEY` 后面填上；没有就留空，会自动用离线哈希向量。

```bat
set JAVA_HOME=D:\Develop\JDK17
set QA_RETRIEVAL_MODE=es
set ES_URL=http://%VM_IP%:9200
set EMBEDDING_MODE=auto
set DASHSCOPE_API_KEY=
java -jar target\tanghushi-ai-1.0.0.jar
```

> 用 Git Bash 的话改成 `export QA_RETRIEVAL_MODE=es`、`export ES_URL=http://$VM_IP:9200`，jar 路径写 `/d/...`。
> 日志出现 `知识检索使用 ES 混合模式` 和 `ES 索引 slow_disease_kb 灌库完成：15 条片段` 后，回到 VM 继续第 4 步。

---

## 4. 一键校验 6 项 — **VM**

```bash
cd ~
test -d tanghushi || git clone https://github.com/Linzr-lly/tanghushi.git
cd tanghushi && git pull --ff-only
chmod +x tanghushi-ai/scripts/verify-es.sh
sed -i 's/\r$//' tanghushi-ai/scripts/verify-es.sh
tanghushi-ai/scripts/verify-es.sh http://127.0.0.1:9200
```

结尾出现绿色 `全部检查通过` 即通过。

---

## 5. 追加应用侧全链路（第 7 项）— **VM**

先放行 Windows 防火墙的 8081，然后：

```bash
APP_URL=http://$HOST_IP:8081 tanghushi-ai/scripts/verify-es.sh http://127.0.0.1:9200
```

---

## 6. 可选：换成真实语义向量再验一遍

**6a. VM 删索引**
```bash
REBUILD=1 tanghushi-ai/scripts/verify-es.sh http://127.0.0.1:9200
```

**6b. Windows 停掉第 3 步的应用（Ctrl+C），带 Key 重启**
```bat
set JAVA_HOME=D:\Develop\JDK17
set QA_RETRIEVAL_MODE=es
set ES_URL=http://%VM_IP%:9200
set EMBEDDING_MODE=dashscope
set DASHSCOPE_API_KEY=你的百炼Key
java -jar target\tanghushi-ai-1.0.0.jar
```

日志出现 `问句向量化使用百炼 text-embedding-v4（1024 维）` 和 `灌库完成：15 条片段` 后继续。

**6c. VM 复验并换词面提问**
```bash
tanghushi-ai/scripts/verify-es.sh http://127.0.0.1:9200
TOKEN=$(curl -s -X POST http://$HOST_IP:8081/api/v1/auth/login -H 'Content-Type: application/json' -d '{"username":"demo","password":"demo1234"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")
curl -s -X POST http://$HOST_IP:8081/api/v1/ai/qa/ask -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"question":"空腹血糖偏高，早餐喝白粥合适吗"}'; echo
```

---

## 7. 收尾 — **VM**

```bash
docker stop tanghushi-es
docker start tanghushi-es
```

数据卷 `tanghushi-es-data` 保留，再起应用会打印 `已有 15 条片段，跳过灌库`。

彻底重来：
```bash
docker rm -f tanghushi-es
docker volume rm tanghushi-es-data
```

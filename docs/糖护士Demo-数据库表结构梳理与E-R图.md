# 糖护士 Demo · 数据库表结构梳理与 E-R 图

> **梳理对象**：《表述文档（按审核标准修订版）》五个功能涉及的全部业务表 + demo 落地所需补齐表。
> **表名前缀**：`tb_`（与表述文档完全一致，demo 不改名）。
> **梳理基准**：以文档里已定稿的字段设计为准，不重新发明表结构。

---

## 一、梳理结论（先说三个判断）

**1. 文档已设计 17 张业务表，覆盖五个功能，结构是完整的。**

| 功能域 | 表 | 数量 |
|---|---|---|
| 基础 | tb_health_user | 1 |
| 功能一 控糖方案 | tb_sugar_plan、tb_sugar_plan_day、tb_sugar_plan_food_rel | 3 |
| 功能二 饮食推荐 | tb_food、tb_food_recommend、tb_food_recommend_item、tb_food_conflict | 4 |
| 功能三 AI 问答 | tb_consult_session、tb_consult_message、tb_qa_hit | 3 |
| 功能四 运动方案 | tb_sport_plan、tb_sport_day、tb_sport_item | 3 |
| 功能五 健康报告 | tb_health_report、tb_report_metric、tb_report_share | 3 |

**2. 存在一个范围缺口：报告生成链路缺 3 张原始记录表。**

`tb_report_metric` 存的是**统计结果**（达标率、趋势、异常次数），但 17 张表里没有任何表存**原始测量数据**。也就是说：报告能存"本周达标率 72%"，但查不到"这 72% 是哪些血糖值算出来的"。

- 对表述文档而言，这**不算设计错误**——原始记录表属于糖护士 APP 既有基础表，不在"新增 AI 功能"的设计范围内。
- 但对**从零搭的 demo**，缺了它主链路直接跑不通：报告生成必须先从血糖/饮食/运动的原始记录聚合。

**结论：demo 必须补齐 3 张表**，建议命名沿用文档风格：

| 表名 | 作用 | 归属 |
|---|---|---|
| `tb_glucose_record` | 血糖测量原始记录 | 既有基础表（demo 补齐） |
| `tb_diet_record` | 饮食摄入原始记录 | 既有基础表（demo 补齐） |
| `tb_exercise_record` | 运动执行原始记录 | 既有基础表（demo 补齐） |

**3. 合计 20 张表；demo 落地只需要 9 张，其余 11 张用固定数据或延后。**

---

## 二、E-R 图

```mermaid
erDiagram
    tb_health_user ||--o{ tb_glucose_record : "1:N 血糖记录"
    tb_health_user ||--o{ tb_diet_record : "1:N 饮食记录"
    tb_health_user ||--o{ tb_exercise_record : "1:N 运动记录"
    tb_health_user ||--o{ tb_sugar_plan : "1:N 控糖方案"
    tb_health_user ||--o{ tb_food_recommend : "1:N 饮食推荐"
    tb_health_user ||--o{ tb_consult_session : "1:N 咨询会话"
    tb_health_user ||--o{ tb_sport_plan : "1:N 运动方案"
    tb_health_user ||--o{ tb_health_report : "1:N 健康报告"

    tb_sugar_plan ||--o{ tb_sugar_plan_day : "1:N 每日安排"
    tb_sugar_plan_day ||--o{ tb_sugar_plan_food_rel : "1:N 食物明细"
    tb_food ||--o{ tb_sugar_plan_food_rel : "1:N 被引用"

    tb_food_recommend ||--o{ tb_food_recommend_item : "1:N 推荐明细"
    tb_food ||--o{ tb_food_recommend_item : "1:N 被引用"
    tb_food ||--o{ tb_food_conflict : "1:N 冲突关系"

    tb_consult_session ||--o{ tb_consult_message : "1:N 问答消息"
    tb_consult_message ||--o{ tb_qa_hit : "1:N 知识命中"

    tb_sport_plan ||--o{ tb_sport_day : "1:N 每日安排"
    tb_sport_item ||--o{ tb_sport_day : "1:N 被引用"

    tb_health_report ||--o{ tb_report_metric : "1:N 指标项"
    tb_health_report ||--o{ tb_report_share : "1:N 分享链接"
    tb_glucose_record }o--o{ tb_health_report : "聚合统计"
    tb_diet_record }o--o{ tb_health_report : "聚合统计"
    tb_exercise_record }o--o{ tb_health_report : "聚合统计"

    tb_health_user {
        bigint id PK
        bigint user_id "关联 sys_user"
        decimal height
        decimal weight
        tinyint diabetes_type
        varchar complication
        int target_calorie
        tinyint status
    }
    tb_glucose_record {
        bigint id PK
        bigint user_id FK
        decimal glucose_value
        datetime measure_time
        varchar period
    }
    tb_diet_record {
        bigint id PK
        bigint user_id FK
        varchar food_name
        decimal carb_gram
        int calorie
        datetime record_time
    }
    tb_exercise_record {
        bigint id PK
        bigint user_id FK
        varchar sport_type
        int duration
        datetime record_time
    }
    tb_sugar_plan {
        bigint id PK
        bigint user_id FK
        varchar plan_title
        int cycle_day
        tinyint plan_status
        tinyint source_type
    }
    tb_sugar_plan_day {
        bigint id PK
        bigint plan_id FK
        int day_no
        varchar breakfast
        varchar lunch
        varchar dinner
    }
    tb_food {
        bigint id PK
        varchar food_name
        decimal gi_value
        int calorie
        decimal carb_gram
    }
    tb_sugar_plan_food_rel {
        bigint id PK
        bigint day_id FK
        bigint food_id FK
        tinyint meal_type
        varchar portion
    }
    tb_food_recommend {
        bigint id PK
        bigint user_id FK
        date rec_date
        tinyint meal_type
        int total_calorie
    }
    tb_food_recommend_item {
        bigint id PK
        bigint rec_id FK
        bigint food_id FK
        varchar portion
        int calorie
    }
    tb_food_conflict {
        bigint id PK
        bigint food_a_id FK
        bigint food_b_id FK
        tinyint conflict_level
    }
    tb_consult_session {
        bigint id PK
        bigint user_id FK
        varchar session_title
        tinyint status
    }
    tb_consult_message {
        bigint id PK
        bigint session_id FK
        tinyint role
        text content
        varchar cite_docs
    }
    tb_qa_hit {
        bigint id PK
        bigint message_id FK
        bigint doc_id
        decimal hit_score
    }
    tb_sport_plan {
        bigint id PK
        bigint user_id FK
        varchar plan_title
        int cycle_day
        tinyint plan_status
    }
    tb_sport_day {
        bigint id PK
        bigint plan_id FK
        int day_no
        varchar sport_type
        int duration
    }
    tb_sport_item {
        bigint id PK
        varchar item_name
        varchar level
        decimal calorie_rate
        varchar taboo_tag
    }
    tb_health_report {
        bigint id PK
        bigint user_id FK
        tinyint period_type
        varchar period_label
        tinyint report_status
    }
    tb_report_metric {
        bigint id PK
        bigint report_id FK
        varchar metric_type
        decimal value
        varchar trend
        int abnormal_count
    }
    tb_report_share {
        bigint id PK
        bigint report_id FK
        varchar share_url
        datetime expire_time
    }
```

---

## 三、逐表字段

> 统一约定：`id` 为主键（bigint，雪花 ID）；除 `tb_food_conflict`、`tb_sport_item`、`tb_qa_hit` 外均保留 `create_time`、`update_time`；以 `is_deleted` 做逻辑删除。

### 基础域

**tb_health_user · 健康用户档案**

| 字段 | 类型 | 空 | 说明 |
|---|---|---|---|
| id | bigint | 否 | 主键 |
| user_id | bigint | 否 | 关联 RuoYi `sys_user.user_id`，1:1 |
| height | decimal(5,1) | 是 | 身高 cm |
| weight | decimal(5,1) | 是 | 体重 kg |
| diabetes_type | tinyint | 否 | 1 型 / 2 型 / 妊娠 |
| complication | varchar(255) | 是 | 并发症标签，逗号分隔 |
| allergy | varchar(255) | 是 | 忌口标签 |
| target_calorie | int | 是 | 每日目标热量 |
| status | tinyint | 否 | 1 正常，2 停用 |

**tb_glucose_record · 血糖记录**（demo 补齐）

| 字段 | 类型 | 空 | 说明 |
|---|---|---|---|
| id | bigint | 否 | 主键 |
| user_id | bigint | 否 | 健康用户 ID |
| glucose_value | decimal(4,1) | 否 | 血糖值 mmol/L |
| measure_time | datetime | 否 | 测量时间 |
| period | varchar(16) | 是 | 空腹 / 餐后2h / 睡前 |
| measure_type | tinyint | 是 | 1 指尖血，2 动态监测 |

**tb_diet_record · 饮食记录**（demo 补齐）

| 字段 | 类型 | 空 | 说明 |
|---|---|---|---|
| id | bigint | 否 | 主键 |
| user_id | bigint | 否 | 健康用户 ID |
| food_name | varchar(64) | 否 | 食物名称 |
| carb_gram | decimal(5,1) | 是 | 碳水克数 |
| calorie | int | 是 | 热量 kcal |
| meal_type | tinyint | 是 | 1 早 2 午 3 晚 4 加餐 |
| record_time | datetime | 否 | 记录时间 |

**tb_exercise_record · 运动记录**（demo 补齐）

| 字段 | 类型 | 空 | 说明 |
|---|---|---|---|
| id | bigint | 否 | 主键 |
| user_id | bigint | 否 | 健康用户 ID |
| sport_type | varchar(64) | 否 | 运动类型 |
| duration | int | 否 | 时长（分钟） |
| calorie_burn | decimal(6,1) | 是 | 消耗热量 |
| record_time | datetime | 否 | 记录时间 |

### 功能一 控糖方案

**tb_sugar_plan**：id / user_id / plan_title varchar(100) / cycle_day int / plan_status tinyint / source_type tinyint（1 人工 2 AI 生成）/ model_name varchar(64) / prompt_version varchar(32)

**tb_sugar_plan_day**：id / plan_id / day_no int / breakfast varchar(255) / lunch varchar(255) / dinner varchar(255) / sport_suggest varchar(255) / monitor_plan varchar(128) / tip varchar(255)

**tb_sugar_plan_food_rel**：id / day_id / food_id / meal_type tinyint / portion varchar(32)

### 功能二 饮食推荐

**tb_food**：id / food_name varchar(64) / gi_value decimal(4,1) / calorie int / carb_gram decimal(5,1) / tag varchar(64) / status tinyint

**tb_food_recommend**：id / user_id / rec_date date / meal_type tinyint / total_calorie int / total_carb decimal(5,1) / rec_explain varchar(512) / rec_status tinyint

**tb_food_recommend_item**：id / rec_id / food_id / food_name varchar(64) / portion varchar(32) / calorie int / carb_gram decimal(5,1) / replace_food_ids varchar(128)

**tb_food_conflict**：id / food_a_id / food_b_id / conflict_level tinyint / remark varchar(255) / status tinyint

### 功能三 AI 问答

**tb_consult_session**：id / user_id / session_title varchar(128) / last_question varchar(512) / status tinyint（1 进行中 2 已结束）/ is_deleted

**tb_consult_message**：id / session_id / role tinyint（1 用户 2 助手）/ content text / cite_docs varchar(512，逗号分隔资料 ID) / is_deleted

**tb_qa_hit**：id / message_id / doc_id bigint / hit_score decimal(5,4) / is_deleted

### 功能四 运动方案

**tb_sport_plan**：id / user_id / plan_title varchar(128) / cycle_day int / plan_status tinyint（1 生效 2 已结束）/ is_deleted

**tb_sport_day**：id / plan_id / day_no int / sport_type varchar(64) / intensity varchar(32) / duration int / risk_tip varchar(512)

**tb_sport_item**：id / item_name varchar(128) / level varchar(32) / calorie_rate decimal(6,2) / taboo_tag varchar(255) / status tinyint / is_deleted

### 功能五 健康报告

**tb_health_report**：id / user_id / period_type tinyint（1 周报 2 月报）/ period_label varchar(32，如 2026W48) / summary text / report_status tinyint（1 生成中 2 已完成）/ is_deleted

**tb_report_metric**：id / report_id / metric_type varchar(32，如 blood_glucose) / value decimal(10,2) / trend varchar(16，up/down/flat) / abnormal_count int

**tb_report_share**：id / report_id / share_url varchar(512) / expire_time datetime

---

## 四、关系清单

| 主表 | 从表 | 基数 | 关联字段 | 关系类型 |
|---|---|---|---|---|
| sys_user | tb_health_user | 1:1 | sys_user.user_id = tb_health_user.user_id | 强关联 |
| tb_health_user | tb_glucose_record | 1:N | user_id | 强关联 |
| tb_health_user | tb_diet_record | 1:N | user_id | 强关联 |
| tb_health_user | tb_exercise_record | 1:N | user_id | 强关联 |
| tb_health_user | tb_sugar_plan | 1:N | user_id | 强关联 |
| tb_health_user | tb_food_recommend | 1:N | user_id | 强关联 |
| tb_health_user | tb_consult_session | 1:N | user_id | 强关联 |
| tb_health_user | tb_sport_plan | 1:N | user_id | 强关联 |
| tb_health_user | tb_health_report | 1:N | user_id | 强关联 |
| tb_sugar_plan | tb_sugar_plan_day | 1:N | plan_id | 强关联 |
| tb_sugar_plan_day | tb_sugar_plan_food_rel | 1:N | day_id | 强关联 |
| tb_food | tb_sugar_plan_food_rel | 1:N | food_id | 强关联 |
| tb_food_recommend | tb_food_recommend_item | 1:N | rec_id | 强关联 |
| tb_food | tb_food_recommend_item | 1:N | food_id | 强关联 |
| tb_consult_session | tb_consult_message | 1:N | session_id | 强关联 |
| tb_consult_message | tb_qa_hit | 1:N | message_id | 强关联 |
| tb_sport_plan | tb_sport_day | 1:N | plan_id | 强关联 |
| tb_sport_item | tb_sport_day | 1:N | item_id（逻辑引用） | 逻辑关联 |
| tb_health_report | tb_report_metric | 1:N | report_id | 强关联 |
| tb_health_report | tb_report_share | 1:N | report_id | 强关联 |
| 三张记录表 | tb_health_report | N:N | 按 user_id + 时间区间聚合 | **逻辑聚合，不建外键** |

**关键设计取舍**：报告与原始记录之间**不建外键**，因为一份报告聚合的是一段时间区间内的多条记录，且记录可被补充或修正。报告用 `tb_report_metric` 固化统计结果，保证历史报告不随原始数据变化而失真——这是报表类系统的标准做法，面试可以讲。

---

## 五、索引建议

| 表 | 索引 | 理由 |
|---|---|---|
| tb_glucose_record | idx_user_time (user_id, measure_time) | 报告按区间聚合，最高频 |
| tb_diet_record | idx_user_time | 同上 |
| tb_exercise_record | idx_user_time | 同上 |
| tb_health_report | uk_user_period (user_id, period_label) | 同周期不重复生成 |
| tb_health_report | idx_status (report_status) | 查生成中的报告 |
| tb_consult_message | idx_session (session_id, create_time) | 会话历史按时间分页 |
| tb_sport_day | idx_plan (plan_id, day_no) | 查某天安排 |
| tb_sugar_plan_day | idx_plan (plan_id, day_no) | 同上 |
| tb_food | idx_name (food_name) | 食物检索 |

---

## 六、demo 落地范围（按天启用）

| 天 | 建表 |
|---|---|
| **D1** | tb_health_user、tb_glucose_record、tb_diet_record、tb_exercise_record、tb_health_report、tb_report_metric（6 张，主链路必需） |
| **D2** | tb_sugar_plan、tb_food_recommend、tb_consult_session、tb_consult_message、tb_sport_plan（5 张，支撑列表接口） |
| **不建** | tb_sugar_plan_day、tb_sugar_plan_food_rel、tb_food、tb_food_recommend_item、tb_food_conflict、tb_qa_hit、tb_sport_day、tb_sport_item、tb_report_share（9 张，演示用固定数据或列表页不展开） |

**合计建 11 张**，覆盖五功能列表 + 报告主链路；其余 9 张在文档里讲设计，demo 不落地。面试说法："设计 20 张表，demo 落地 11 张核心表。"

---

## 七、D1 建表 SQL（可直接执行）

```sql
CREATE DATABASE IF NOT EXISTS tangnurse_demo DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_general_ci;
USE tangnurse_demo;

-- 1. 健康用户档案
CREATE TABLE tb_health_user (
  id BIGINT NOT NULL COMMENT '主键，雪花ID',
  user_id BIGINT NOT NULL COMMENT '关联 sys_user.user_id',
  height DECIMAL(5,1) DEFAULT NULL COMMENT '身高cm',
  weight DECIMAL(5,1) DEFAULT NULL COMMENT '体重kg',
  diabetes_type TINYINT NOT NULL DEFAULT 2 COMMENT '1型/2型/妊娠',
  complication VARCHAR(255) DEFAULT NULL COMMENT '并发症标签',
  allergy VARCHAR(255) DEFAULT NULL COMMENT '忌口标签',
  target_calorie INT DEFAULT NULL COMMENT '每日目标热量',
  status TINYINT NOT NULL DEFAULT 1 COMMENT '1正常 2停用',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='健康用户档案';

-- 2. 血糖记录
CREATE TABLE tb_glucose_record (
  id BIGINT NOT NULL COMMENT '主键',
  user_id BIGINT NOT NULL COMMENT '健康用户ID',
  glucose_value DECIMAL(4,1) NOT NULL COMMENT '血糖值mmol/L',
  measure_time DATETIME NOT NULL COMMENT '测量时间',
  period VARCHAR(16) DEFAULT NULL COMMENT '空腹/餐后2h/睡前',
  measure_type TINYINT DEFAULT 1 COMMENT '1指尖血 2动态',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_user_time (user_id, measure_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='血糖记录';

-- 3. 饮食记录
CREATE TABLE tb_diet_record (
  id BIGINT NOT NULL COMMENT '主键',
  user_id BIGINT NOT NULL COMMENT '健康用户ID',
  food_name VARCHAR(64) NOT NULL COMMENT '食物名称',
  carb_gram DECIMAL(5,1) DEFAULT NULL COMMENT '碳水克数',
  calorie INT DEFAULT NULL COMMENT '热量kcal',
  meal_type TINYINT DEFAULT NULL COMMENT '1早2午3晚4加餐',
  record_time DATETIME NOT NULL COMMENT '记录时间',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_user_time (user_id, record_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='饮食记录';

-- 4. 运动记录
CREATE TABLE tb_exercise_record (
  id BIGINT NOT NULL COMMENT '主键',
  user_id BIGINT NOT NULL COMMENT '健康用户ID',
  sport_type VARCHAR(64) NOT NULL COMMENT '运动类型',
  duration INT NOT NULL COMMENT '时长分钟',
  calorie_burn DECIMAL(6,1) DEFAULT NULL COMMENT '消耗热量',
  record_time DATETIME NOT NULL COMMENT '记录时间',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_user_time (user_id, record_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='运动记录';

-- 5. 健康报告
CREATE TABLE tb_health_report (
  id BIGINT NOT NULL COMMENT '主键，雪花ID',
  user_id BIGINT NOT NULL COMMENT '健康用户ID',
  period_type TINYINT NOT NULL DEFAULT 1 COMMENT '1周报 2月报',
  period_label VARCHAR(32) NOT NULL COMMENT '周期标识，如2026W48',
  summary TEXT COMMENT '报告解读文字',
  report_status TINYINT NOT NULL DEFAULT 1 COMMENT '1生成中 2已完成',
  is_deleted TINYINT NOT NULL DEFAULT 0,
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_period (user_id, period_label),
  KEY idx_status (report_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='健康报告';

-- 6. 报告指标项
CREATE TABLE tb_report_metric (
  id BIGINT NOT NULL COMMENT '主键',
  report_id BIGINT NOT NULL COMMENT '所属报告ID',
  metric_type VARCHAR(32) NOT NULL COMMENT '指标类型，如blood_glucose',
  value DECIMAL(10,2) DEFAULT NULL COMMENT '统计值',
  trend VARCHAR(16) DEFAULT NULL COMMENT 'up/down/flat',
  abnormal_count INT DEFAULT NULL COMMENT '异常次数',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_report (report_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='报告指标项';
```

---

## 八、演示数据（D1 一并灌入）

```sql
INSERT INTO tb_health_user (id, user_id, height, weight, diabetes_type, complication, allergy, target_calorie, status)
VALUES (1, 1, 172.0, 68.5, 2, '', '海鲜', 1800, 1);

INSERT INTO tb_glucose_record (id, user_id, glucose_value, measure_time, period, measure_type) VALUES
(1001, 1, 6.2, '2026-11-24 07:10:00', '空腹', 1),
(1002, 1, 9.8, '2026-11-24 20:30:00', '餐后2h', 1),
(1003, 1, 5.8, '2026-11-25 07:05:00', '空腹', 1),
(1004, 1, 8.4, '2026-11-25 20:40:00', '餐后2h', 1),
(1005, 1, 6.0, '2026-11-26 07:00:00', '空腹', 1),
(1006, 1, 11.2, '2026-11-26 21:00:00', '餐后2h', 1),
(1007, 1, 5.6, '2026-11-27 06:55:00', '空腹', 1),
(1008, 1, 7.9, '2026-11-27 20:20:00', '餐后2h', 1);

INSERT INTO tb_diet_record (id, user_id, food_name, carb_gram, calorie, meal_type, record_time) VALUES
(2001, 1, '杂粮粥', 42.0, 210, 1, '2026-11-25 07:30:00'),
(2002, 1, '清蒸鲈鱼配西兰花', 18.5, 320, 2, '2026-11-25 12:10:00'),
(2003, 1, '荞麦面', 55.0, 380, 3, '2026-11-25 18:30:00');

INSERT INTO tb_exercise_record (id, user_id, sport_type, duration, calorie_burn, record_time) VALUES
(3001, 1, '快走', 40, 180.0, '2026-11-25 19:20:00'),
(3002, 1, '八段锦', 20, 70.0, '2026-11-26 07:40:00'),
(3003, 1, '快走', 35, 160.0, '2026-11-27 19:00:00');
```

---

## 九、这份梳理能带来的面试话术

1. **"为什么报告和原始记录不建外键？"** → 报告是对区间数据的快照，`tb_report_metric` 固化统计值保证历史不失真；建外键会让原始数据修正后历史报告被动变化。
2. **"健康用户和登录用户为什么分两张表？"** → 账号体系（sys_user）和健康档案（tb_health_user）变更频率、权限边界不同，1:1 拆开便于独立演进。
3. **"20 张表怎么保证不冗余？"** → 按功能域聚类，每个域内部主表-明细表两级，公共字典（tb_food、tb_sport_item）单独抽取复用。

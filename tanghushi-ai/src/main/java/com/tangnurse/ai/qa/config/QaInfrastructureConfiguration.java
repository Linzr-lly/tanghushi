package com.tangnurse.ai.qa.config;

import com.tangnurse.ai.qa.answer.AnswerGenerator;
import com.tangnurse.ai.qa.answer.ExtractiveAnswerGenerator;
import com.tangnurse.ai.qa.answer.LlmAnswerGenerator;
import com.tangnurse.ai.qa.answer.RoutingAnswerGenerator;
import com.tangnurse.ai.qa.cache.HotAnswerCache;
import com.tangnurse.ai.qa.cache.InMemoryHotAnswerCache;
import com.tangnurse.ai.qa.cache.RedisHotAnswerCache;
import com.tangnurse.ai.qa.context.InMemorySessionContextStore;
import com.tangnurse.ai.qa.context.RedisSessionContextStore;
import com.tangnurse.ai.qa.context.SessionContextStore;
import com.tangnurse.ai.qa.embedding.DashScopeEmbeddingClient;
import com.tangnurse.ai.qa.embedding.EmbeddingClient;
import com.tangnurse.ai.qa.embedding.HashingEmbeddingClient;
import com.tangnurse.ai.qa.embedding.NoneEmbeddingClient;
import com.tangnurse.ai.qa.feedback.FeedbackPublisher;
import com.tangnurse.ai.qa.feedback.InMemoryFeedbackPublisher;
import com.tangnurse.ai.qa.feedback.RabbitFeedbackPublisher;
import com.tangnurse.ai.qa.llm.LlmClient;
import com.tangnurse.ai.qa.rerank.DashScopeRerankClient;
import com.tangnurse.ai.qa.rerank.NoopRerankClient;
import com.tangnurse.ai.qa.rerank.RerankClient;
import com.tangnurse.ai.qa.retriever.EsKnowledgeRetriever;
import com.tangnurse.ai.qa.retriever.EsRestClient;
import com.tangnurse.ai.qa.retriever.InMemoryKnowledgeRetriever;
import com.tangnurse.ai.qa.retriever.KnowledgeRetriever;
import com.tangnurse.ai.qa.util.SnowflakeIdGenerator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.InputStream;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

/**
 * 各能力的实现切换：
 * retrieval.mode = memory | es
 * context.mode   = memory | redis
 * cache.mode     = memory | redis
 * feedback.mode  = memory | rabbitmq
 * 默认全部 memory，零外部依赖启动；切换后走生产实现。
 */
@Configuration
@EnableScheduling
public class QaInfrastructureConfiguration {

    private static final Logger log = LoggerFactory.getLogger(QaInfrastructureConfiguration.class);

    @Bean
    public SnowflakeIdGenerator snowflakeIdGenerator() {
        return new SnowflakeIdGenerator(1L);
    }

    // ---------------- rerank ----------------

    @Bean
    public RerankClient rerankClient(QaRuntimeProperties runtime,
                                     @Value("${spring.ai.dashscope.api-key:}") String apiKey) {
        QaRuntimeProperties.Rerank cfg = runtime.getRerank();
        if (cfg.isEnabled() && apiKey != null && !apiKey.isBlank()) {
            log.info("精排已启用: model={}, topN={}", cfg.getModel(), cfg.getTopN());
            return new DashScopeRerankClient(apiKey, cfg.getModel(), cfg.getTimeoutMs());
        }
        return new NoopRerankClient();
    }

    // ---------------- retriever ----------------

    @Bean
    @ConditionalOnProperty(name = "tangnurse.ai.qa.retrieval.mode", havingValue = "memory", matchIfMissing = true)
    public KnowledgeRetriever memoryKnowledgeRetriever(QaRuntimeProperties runtime, RerankClient rerankClient) {
        List<InMemoryKnowledgeRetriever.KnowledgeChunk> chunks = loadKnowledgeChunks();
        log.info("知识检索使用内存演示模式，加载知识片段 {} 条", chunks.size());
        return new InMemoryKnowledgeRetriever(chunks, rerankClient,
                runtime.getRetrieval().getTopK(), runtime.getRetrieval().getRrfK());
    }

    @Bean
    @ConditionalOnProperty(name = "tangnurse.ai.qa.retrieval.mode", havingValue = "es")
    public EsRestClient esRestClient(QaRuntimeProperties runtime) {
        QaRuntimeProperties.Es cfg = runtime.getEs();
        return new EsRestClient(cfg.getUrl(), cfg.getIndex(), cfg.getUsername(), cfg.getPassword(),
                cfg.getTimeoutMs());
    }

    /**
     * auto：有 DASHSCOPE_API_KEY 走百炼 text-embedding-v4；无 Key 走本地哈希向量（仅打通 kNN 链路）。
     * 切换 embedding 实现后必须清空重建 ES 索引，避免查询/索引向量不同源。
     */
    @Bean
    @ConditionalOnProperty(name = "tangnurse.ai.qa.retrieval.mode", havingValue = "es")
    public EmbeddingClient embeddingClient(QaRuntimeProperties runtime,
                                           @Value("${spring.ai.dashscope.api-key:}") String apiKey) {
        QaRuntimeProperties.Es.Embedding cfg = runtime.getEs().getEmbedding();
        boolean hasKey = apiKey != null && !apiKey.isBlank();
        String mode = "auto".equalsIgnoreCase(cfg.getMode())
                ? (hasKey ? "dashscope" : "hash")
                : cfg.getMode().toLowerCase();
        if ("none".equals(mode)) {
            log.info("ES 向量路已关闭，仅 BM25 关键词检索");
            return new NoneEmbeddingClient();
        }
        if ("dashscope".equals(mode)) {
            if (!hasKey) {
                log.warn("embedding.mode=dashscope 但未配置 DASHSCOPE_API_KEY，降级为本地哈希向量");
            } else {
                log.info("问句向量化使用百炼 {}（{} 维）", cfg.getModel(), cfg.getDimension());
                return new DashScopeEmbeddingClient(apiKey, cfg.getModel(), cfg.getDimension(), cfg.getTimeoutMs());
            }
        }
        log.warn("问句向量化使用本地哈希向量（离线自测用，非语义向量）；生产请配置 DASHSCOPE_API_KEY");
        return new HashingEmbeddingClient(cfg.getDimension());
    }

    @Bean
    @ConditionalOnProperty(name = "tangnurse.ai.qa.retrieval.mode", havingValue = "es")
    public KnowledgeRetriever esKnowledgeRetriever(QaRuntimeProperties runtime, EsRestClient es,
                                                   EmbeddingClient embeddingClient, RerankClient rerankClient) {
        QaRuntimeProperties.Es cfg = runtime.getEs();
        QaRuntimeProperties.Retrieval retrieval = runtime.getRetrieval();
        log.info("知识检索使用 ES 混合模式: {}/{}, BM25 + kNN(k={}) + RRF(k={})",
                cfg.getUrl(), cfg.getIndex(), cfg.getKnnK(), retrieval.getRrfK());
        return new EsKnowledgeRetriever(es, embeddingClient, rerankClient,
                retrieval.getTopK(), retrieval.getRrfK(), cfg.getKnnK(), cfg.getNumCandidates(),
                cfg.getCandidateMultiplier(), cfg.getVectorWeight(), cfg.getMinScore(), cfg.getScoreFloorRatio());
    }

    // ---------------- context ----------------

    @Bean
    @ConditionalOnProperty(name = "tangnurse.ai.qa.context.mode", havingValue = "memory", matchIfMissing = true)
    public SessionContextStore memorySessionContextStore(QaRuntimeProperties runtime) {
        return new InMemorySessionContextStore(Duration.ofMinutes(runtime.getContext().getTtlMinutes()));
    }

    @Bean
    @ConditionalOnProperty(name = "tangnurse.ai.qa.context.mode", havingValue = "redis")
    public SessionContextStore redisSessionContextStore(StringRedisTemplate redis, QaRuntimeProperties runtime) {
        return new RedisSessionContextStore(redis, Duration.ofMinutes(runtime.getContext().getTtlMinutes()));
    }

    // ---------------- cache ----------------

    @Bean
    @ConditionalOnProperty(name = "tangnurse.ai.qa.cache.mode", havingValue = "memory", matchIfMissing = true)
    public HotAnswerCache memoryHotAnswerCache(QaRuntimeProperties runtime) {
        return new InMemoryHotAnswerCache(runtime.getCache().getFreqThreshold(),
                Duration.ofMinutes(runtime.getCache().getTtlMinutes()));
    }

    @Bean
    @ConditionalOnProperty(name = "tangnurse.ai.qa.cache.mode", havingValue = "redis")
    public HotAnswerCache redisHotAnswerCache(StringRedisTemplate redis, QaRuntimeProperties runtime) {
        return new RedisHotAnswerCache(redis, runtime.getCache().getFreqThreshold(),
                Duration.ofMinutes(runtime.getCache().getTtlMinutes()));
    }

    // ---------------- feedback ----------------

    @Bean
    @ConditionalOnProperty(name = "tangnurse.ai.qa.feedback.mode", havingValue = "memory", matchIfMissing = true)
    public FeedbackPublisher inMemoryFeedbackPublisher() {
        return new InMemoryFeedbackPublisher();
    }

    @Bean
    @ConditionalOnProperty(name = "tangnurse.ai.qa.feedback.mode", havingValue = "rabbitmq")
    public FeedbackPublisher rabbitFeedbackPublisher(RabbitTemplate rabbitTemplate, QaRuntimeProperties runtime) {
        return new RabbitFeedbackPublisher(rabbitTemplate,
                runtime.getRabbit().getExchange(), runtime.getRabbit().getRoutingKeyPrefix());
    }

    // ---------------- answer ----------------

    @Bean
    public ExtractiveAnswerGenerator extractiveAnswerGenerator() {
        return new ExtractiveAnswerGenerator();
    }

    @Bean
    public AnswerGenerator answerGenerator(ExtractiveAnswerGenerator extractive,
                                           LlmClient llmClient,
                                           QaRuntimeProperties runtime,
                                           @Value("${spring.ai.dashscope.api-key:}") String apiKey) {
        AnswerGenerator llm = (apiKey != null && !apiKey.isBlank()) ? new LlmAnswerGenerator(llmClient) : null;
        if (llm == null) {
            log.info("未配置 DASHSCOPE_API_KEY，回答生成走抽取式降级");
        }
        return new RoutingAnswerGenerator(runtime.getAnswer().getMode(), llm, extractive);
    }

    private List<InMemoryKnowledgeRetriever.KnowledgeChunk> loadKnowledgeChunks() {
        ObjectMapper mapper = new ObjectMapper();
        try (InputStream in = new ClassPathResource("data/knowledge_base.json").getInputStream()) {
            JsonNode root = mapper.readTree(in);
            List<InMemoryKnowledgeRetriever.KnowledgeChunk> chunks = new ArrayList<>();
            for (JsonNode node : root) {
                chunks.add(new InMemoryKnowledgeRetriever.KnowledgeChunk(
                        node.path("docId").asLong(),
                        node.path("chunkNo").asInt(),
                        node.path("title").asText(""),
                        node.path("chapter").asText(""),
                        node.path("contentType").asInt(),
                        node.path("content").asText("")));
            }
            return chunks;
        } catch (Exception e) {
            throw new IllegalStateException("加载 data/knowledge_base.json 失败", e);
        }
    }
}

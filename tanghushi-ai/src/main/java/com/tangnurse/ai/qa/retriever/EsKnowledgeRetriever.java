package com.tangnurse.ai.qa.retriever;

import com.tangnurse.ai.qa.model.RetrievedChunk;
import com.tangnurse.ai.qa.rerank.RerankClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Elasticsearch 慢病知识库检索（索引 slow_disease_kb）：
 * 标题与正文 ik 分词 match 召回，得分归一化后作为 semanticScore。
 * 向量路（knn + text-embedding-v4 的 1024 维 query_vector）在补齐 embedding 客户端后与关键词路做 RRF 融合；
 * 当前实现关键词路，editable 位置见 buildQuery。
 */
public class EsKnowledgeRetriever implements KnowledgeRetriever {

    private static final Logger log = LoggerFactory.getLogger(EsKnowledgeRetriever.class);

    private final String esUrl;
    private final String index;
    private final RerankClient rerankClient;
    private final int topK;
    private final int rrfK;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final ObjectMapper mapper = new ObjectMapper();

    public EsKnowledgeRetriever(String esUrl, String index, RerankClient rerankClient, int topK, int rrfK) {
        this.esUrl = esUrl;
        this.index = index;
        this.rerankClient = rerankClient;
        this.topK = Math.max(1, topK);
        this.rrfK = Math.max(1, rrfK);
    }

    @Override
    public List<RetrievedChunk> retrieve(String original, String rewritten, List<String> keywords) {
        String query = (rewritten == null || rewritten.isBlank()) ? original : rewritten;
        if (query == null || query.isBlank()) {
            return List.of();
        }
        try {
            Map<String, Object> body = buildQuery(query);
            HttpRequest request = HttpRequest.newBuilder(URI.create(trimTrailingSlash(esUrl) + "/" + index + "/_search"))
                    .timeout(Duration.ofMillis(3000))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                    .build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                log.warn("ES 检索返回 {}，本次无召回", response.statusCode());
                return List.of();
            }
            JsonNode hits = mapper.readTree(response.body()).path("hits").path("hits");
            if (!hits.isArray() || hits.isEmpty()) {
                return List.of();
            }
            double maxScore = 0.0;
            for (JsonNode hit : hits) {
                maxScore = Math.max(maxScore, hit.path("_score").asDouble(0.0));
            }
            if (maxScore <= 0.0) {
                maxScore = 1.0;
            }
            List<RetrievedChunk> chunks = new ArrayList<>();
            for (JsonNode hit : hits) {
                JsonNode source = hit.path("_source");
                long chunkId = source.path("chunk_id").asLong(parseLongLoose(hit.path("_id").asText(""), 0L));
                long docId = source.path("doc_id").asLong(0L);
                Integer chunkNo = source.path("chunk_no").isNumber() ? source.path("chunk_no").asInt() : null;
                String chapter = source.path("chapter").isString() ? source.path("chapter").asText() : null;
                Integer contentType = source.path("content_type").isNumber() ? source.path("content_type").asInt() : null;
                String content = source.path("content").asText("");
                double normalized = hit.path("_score").asDouble(0.0) / maxScore;
                chunks.add(new RetrievedChunk(chunkId, docId, chunkNo, chapter, contentType, content,
                        round(Math.min(1.0, normalized)), null));
                if (chunks.size() >= topK) {
                    break;
                }
            }
            if (rerankClient != null && !chunks.isEmpty()) {
                return rerankClient.rerank(query, chunks, topK);
            }
            return chunks;
        } catch (Exception e) {
            log.warn("ES 检索失败，本次无召回: {}", e.toString());
            return List.of();
        }
    }

    private Map<String, Object> buildQuery(String query) {
        Map<String, Object> titleMatch = Map.of("match", Map.of("title", Map.of("query", query, "boost", 2.0)));
        Map<String, Object> contentMatch = Map.of("match", Map.of("content", Map.of("query", query)));
        Map<String, Object> bool = Map.of(
                "should", List.of(titleMatch, contentMatch),
                "minimum_should_match", 1);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("size", topK * 3);
        body.put("query", Map.of("bool", bool));
        return body;
    }

    private static String trimTrailingSlash(String url) {
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    private static long parseLongLoose(String text, long defaultValue) {
        try {
            return Long.parseLong(text);
        } catch (Exception e) {
            return defaultValue;
        }
    }

    private static double round(double value) {
        return Math.round(value * 10000.0) / 10000.0;
    }
}

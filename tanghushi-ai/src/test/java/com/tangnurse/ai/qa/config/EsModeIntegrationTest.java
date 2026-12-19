package com.tangnurse.ai.qa.config;

import com.tangnurse.ai.qa.cache.HotAnswerCache;
import com.tangnurse.ai.qa.retriever.MockEsServer;
import com.tangnurse.ai.qa.security.JwtService;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** retrieval.mode=es 全链路：启动自检灌库 → 登录 → 混合召回 → 引用校验 → 落库 */
@SpringBootTest(properties = {
        "spring.ai.dashscope.api-key=test-key",
        "tangnurse.ai.qa.retrieval.mode=es",
        "tangnurse.ai.qa.es.embedding.mode=hash",
        "tangnurse.ai.qa.es.bootstrap=true",
        "tangnurse.ai.qa.rewrite.enabled=false",
        "tangnurse.ai.qa.answer.mode=extractive"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EsModeIntegrationTest {

    private static final String CONTENT = "早上血糖高能吃粥吗？建议选择低 GI 主食，控制白粥摄入量并监测餐后血糖。";
    private static final String HIT = "{\"_id\":\"1001001\",\"_score\":4.0,\"_source\":{"
            + "\"chunk_id\":1001001,\"doc_id\":1001,\"chunk_no\":1,"
            + "\"chapter\":\"第二章 饮食治疗\",\"content_type\":3,\"content\":\"" + CONTENT + "\"}}";
    private static final String KNN_HIT = "{\"_id\":\"1001001\",\"_score\":0.90,\"_source\":{"
            + "\"chunk_id\":1001001,\"doc_id\":1001,\"chunk_no\":1,"
            + "\"chapter\":\"第二章 饮食治疗\",\"content_type\":3,\"content\":\"" + CONTENT + "\"}}";

    private static MockEsServer server;

    @DynamicPropertySource
    static void esProperties(DynamicPropertyRegistry registry) {
        server = new MockEsServer();
        server.setSearchResponder(body -> body.contains("\"knn\"")
                ? "{\"hits\":{\"hits\":[" + KNN_HIT + "]}}"
                : "{\"hits\":{\"hits\":[" + HIT + "]}}");
        registry.add("tangnurse.ai.qa.es.url", () -> server.url());
    }

    @AfterAll
    static void stopServer() {
        if (server != null) {
            server.close();
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private HotAnswerCache hotAnswerCache;

    @BeforeEach
    void resetCache() {
        hotAnswerCache.clear();
    }

    @Test
    void esModeAnswersThroughHybridRetrieval() throws Exception {
        String token = jwtService.issue(5001L, "demo");
        mockMvc.perform(post("/api/v1/ai/qa/ask")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"早上血糖高能吃粥吗\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.citeList[0].docId").value(1001))
                .andExpect(jsonPath("$.citeList[0].chunkId").value(1001001))
                .andExpect(jsonPath("$.answerMode").value("extractive"));

        assertTrue(server.requests().stream().anyMatch(r -> r.path().equals("/_bulk")
                && r.body().contains("\"emb\"")));
        assertTrue(server.requests().stream().anyMatch(r -> r.path().endsWith("/_search")
                && r.body().contains("\"knn\"") && r.body().contains("query_vector")));
        assertTrue(server.requests().stream().anyMatch(r -> r.path().endsWith("/_search")
                && r.body().contains("\"match\"")));
    }
}

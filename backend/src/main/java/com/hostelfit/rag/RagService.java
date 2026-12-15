package com.hostelfit.rag;

import com.hostelfit.ai.OpenAiClientService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class RagService {

    public record RetrievedChunk(
            UUID id,
            String title,
            String category,
            String sourceLabel,
            String content,
            double similarity
    ) {}

    private final OpenAiClientService openAiClient;
    private final JdbcTemplate jdbcTemplate;

    public RagService(OpenAiClientService openAiClient, JdbcTemplate jdbcTemplate) {
        this.openAiClient = openAiClient;
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Optional semantic retrieval via PostgreSQL pgvector.
     * Returns empty list if OpenAI embeddings or pgvector RPC are unavailable,
     * or if no chunks meet the similarity threshold (never forces irrelevant docs).
     */
    public List<RetrievedChunk> retrieveRelevant(String query, double threshold, int limit) {
        if (query == null || query.isBlank()) {
            return List.of();
        }
        Optional<List<Double>> embeddingOpt = openAiClient.createEmbedding(query);
        if (embeddingOpt.isEmpty()) {
            return List.of();
        }

        String vectorLiteral = toVectorLiteral(embeddingOpt.get());
        try {
            return jdbcTemplate.query(
                    "select id, title, category, source_label, content, similarity " +
                    "from public.match_knowledge_chunks(?::vector, ?, ?)",
                    (rs, rowNum) -> new RetrievedChunk(
                            UUID.fromString(rs.getString("id")),
                            rs.getString("title"),
                            rs.getString("category"),
                            rs.getString("source_label"),
                            rs.getString("content"),
                            rs.getDouble("similarity")
                    ),
                    vectorLiteral,
                    threshold,
                    limit
            );
        } catch (Exception ex) {
            return List.of();
        }
    }

    /**
     * Splits a document into overlapping chunks, embeds each chunk, and stores in pgvector.
     */
    public int ingestDocument(String title, String category, String sourceLabel, String fullText) {
        if (fullText == null || fullText.isBlank()) return 0;
        UUID docId = UUID.randomUUID();
        jdbcTemplate.update(
                "insert into public.knowledge_documents (id, title, category, source_label) values (?, ?, ?, ?)",
                docId, title, category, sourceLabel
        );

        List<String> chunks = splitIntoChunks(fullText, 600, 80);
        int inserted = 0;
        for (int i = 0; i < chunks.size(); i++) {
            String chunk = chunks.get(i);
            Optional<List<Double>> emb = openAiClient.createEmbedding(chunk);
            if (emb.isPresent()) {
                jdbcTemplate.update(
                        "insert into public.knowledge_chunks (id, document_id, chunk_index, content, embedding, token_count) " +
                        "values (?, ?, ?, ?, ?::vector, ?)",
                        UUID.randomUUID(), docId, i, chunk, toVectorLiteral(emb.get()), chunk.length() / 4
                );
                inserted++;
            }
        }
        return inserted;
    }

    public List<String> splitIntoChunks(String text, int chunkSize, int overlap) {
        List<String> result = new ArrayList<>();
        String normalized = text.trim().replaceAll("\\s+", " ");
        int start = 0;
        while (start < normalized.length()) {
            int end = Math.min(normalized.length(), start + chunkSize);
            result.add(normalized.substring(start, end));
            if (end == normalized.length()) break;
            start = Math.max(0, end - overlap);
        }
        return result;
    }

    private String toVectorLiteral(List<Double> values) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < values.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(values.get(i));
        }
        sb.append(']');
        return sb.toString();
    }
}

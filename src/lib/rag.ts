import { getGeminiClient, withTimeout } from "@/lib/gemini";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { normalizeMediationText } from "@/lib/textClean";

export const EMBEDDING_MODEL = "gemini-embedding-001";
export const EMBEDDING_DIMS = 768;
export const RAG_EMBED_TIMEOUT_MS = 950;
export const RAG_RPC_TIMEOUT_MS = 650;
const RAG_QUERY_CACHE_TTL_MS = 60_000;
const MAX_RAG_QUERY_CACHE_ENTRIES = 128;

export interface RetrievedRagChunk {
  id: string;
  origin: "knowledge" | "learning" | string;
  stage: number;
  category: string;
  title: string;
  content: string;
  similarity: number;
}

const MAX_EMBED_CACHE_ENTRIES = 256;
const embedCache = new Map<string, number[]>();
const ragQueryCache = new Map<
  string,
  { expiresAt: number; chunks: RetrievedRagChunk[] }
>();

function getCachedRagQuery(key: string): RetrievedRagChunk[] | undefined {
  const entry = ragQueryCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    ragQueryCache.delete(key);
    return undefined;
  }
  ragQueryCache.delete(key);
  ragQueryCache.set(key, entry);
  return entry.chunks;
}

function setCachedRagQuery(key: string, chunks: RetrievedRagChunk[]): void {
  if (ragQueryCache.size >= MAX_RAG_QUERY_CACHE_ENTRIES) {
    const oldestKey = ragQueryCache.keys().next().value;
    if (oldestKey !== undefined) {
      ragQueryCache.delete(oldestKey);
    }
  }
  ragQueryCache.set(key, {
    expiresAt: Date.now() + RAG_QUERY_CACHE_TTL_MS,
    chunks,
  });
}

function getCachedEmbedding(key: string): number[] | undefined {
  const existing = embedCache.get(key);
  if (!existing) return undefined;
  embedCache.delete(key);
  embedCache.set(key, existing);
  return existing;
}

function setCachedEmbedding(key: string, values: number[]): void {
  if (embedCache.size >= MAX_EMBED_CACHE_ENTRIES) {
    const oldestKey = embedCache.keys().next().value;
    if (oldestKey !== undefined) {
      embedCache.delete(oldestKey);
    }
  }
  embedCache.set(key, values);
}

export function toPgVector(values: number[]): string {
  return "[" + values.map((v) => Number(v.toFixed(6))).join(",") + "]";
}

export async function embedText(
  rawText: string,
  options?: {
    taskType?: "RETRIEVAL_QUERY" | "RETRIEVAL_DOCUMENT";
    title?: string;
    timeoutMs?: number;
  }
): Promise<number[] | null> {
  const cleanText = normalizeMediationText(rawText).slice(0, 4000);
  if (!cleanText) return null;

  const taskType = options?.taskType ?? "RETRIEVAL_QUERY";
  const cacheKey = `${taskType}:${options?.title ?? ""}:${cleanText}`;
  const cached = getCachedEmbedding(cacheKey);
  if (cached) return cached;

  const timeoutMs = options?.timeoutMs ?? RAG_EMBED_TIMEOUT_MS;

  try {
    const ai = getGeminiClient();
    const response = await withTimeout(
      ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: cleanText,
        config: {
          taskType,
          title: taskType === "RETRIEVAL_DOCUMENT" ? options?.title : undefined,
          outputDimensionality: EMBEDDING_DIMS,
          abortSignal: AbortSignal.timeout(timeoutMs),
        },
      }),
      timeoutMs,
      `embedContent(${taskType})`
    );

    const values = response.embeddings?.[0]?.values;
    if (!values || values.length !== EMBEDDING_DIMS) {
      return null;
    }

    setCachedEmbedding(cacheKey, values);
    return values;
  } catch (error) {
    console.warn("[RAG] embedText fail-open:", error instanceof Error ? error.message : String(error));
    return null;
  }
}

export async function retrieveRagContext(params: {
  query: string;
  stage?: number;
  matchCount?: number;
  minSimilarity?: number;
  embedTimeoutMs?: number;
  rpcTimeoutMs?: number;
}): Promise<RetrievedRagChunk[]> {
  if (!isSupabaseConfigured()) return [];

  const cleanQuery = normalizeMediationText(params.query);
  if (!cleanQuery) return [];

  const matchCount = params.matchCount ?? 4;
  const ragCacheKey = `${params.stage ?? 0}:${matchCount}:${cleanQuery}`;
  const cachedChunks = getCachedRagQuery(ragCacheKey);
  if (cachedChunks) return cachedChunks;

  const embedTimeoutMs = params.embedTimeoutMs ?? RAG_EMBED_TIMEOUT_MS;
  const rpcTimeoutMs = params.rpcTimeoutMs ?? RAG_RPC_TIMEOUT_MS;

  const embedding = await embedText(cleanQuery, {
    taskType: "RETRIEVAL_QUERY",
    timeoutMs: embedTimeoutMs,
  });
  if (!embedding) return [];

  try {
    const supabase = await createClient();
    const rpcCall = supabase.rpc("match_rag_context", {
      query_embedding: toPgVector(embedding),
      target_stage: params.stage ?? 0,
      match_count: matchCount,
      min_similarity: params.minSimilarity ?? 0.42,
    });

    const { data, error } = await withTimeout(
      Promise.resolve(rpcCall),
      rpcTimeoutMs,
      "match_rag_context"
    );

    if (error) {
      console.warn("[RAG] match_rag_context error:", error.message);
      return [];
    }

    if (!Array.isArray(data)) return [];
    const chunks = data as RetrievedRagChunk[];
    setCachedRagQuery(ragCacheKey, chunks);
    return chunks;
  } catch (error) {
    console.warn(
      "[RAG] retrieveRagContext fail-open:",
      error instanceof Error ? error.message : String(error)
    );
    return [];
  }
}

export function formatRagContextForPrompt(chunks: RetrievedRagChunk[]): string {
  if (!chunks || chunks.length === 0) return "";

  const lines = chunks.map((chunk, idx) => {
    const badge =
      chunk.origin === "learning"
        ? "APRENDIZAJE DEL USUARIO (CORRECCIÓN PRIORITARIA)"
        : "BASE OFICIAL MASC NL";
    const stageLabel = chunk.stage > 0 ? `Etapa ${chunk.stage}` : "Transversal";
    return `${idx + 1}. [${badge} | ${stageLabel} | ${chunk.title} | sim=${chunk.similarity.toFixed(2)}]\n${chunk.content}`;
  });

  return lines.join("\n\n");
}

export function chunkKnowledgeText(
  rawText: string,
  rawTitle: string,
  maxChunkChars = 1100
): Array<{ title: string; content: string }> {
  const cleanTitle = normalizeMediationText(rawTitle) || "Nota de conocimiento MASC";
  const paragraphs = rawText
    .split(/\r?\n+/)
    .map((line) => normalizeMediationText(line))
    .filter((line) => line.length > 0);

  if (paragraphs.length === 0) return [];

  const rawChunks: string[] = [];
  let buffer = "";

  for (const para of paragraphs) {
    if (para.length > maxChunkChars) {
      if (buffer) {
        rawChunks.push(buffer);
        buffer = "";
      }
      // Split oversized paragraph by sentence boundaries or clean word slices
      const sentences = para.match(/[^.!?]+[.!?]*\s*/g) ?? [para];
      let sentenceAcc = "";
      for (const sentence of sentences) {
        const piece = sentence.trim();
        if (!piece) continue;
        if (piece.length > maxChunkChars) {
          if (sentenceAcc) {
            rawChunks.push(sentenceAcc);
            sentenceAcc = "";
          }
          for (let start = 0; start < piece.length; start += maxChunkChars) {
            rawChunks.push(piece.slice(start, start + maxChunkChars).trim());
          }
        } else if ((sentenceAcc + " " + piece).trim().length > maxChunkChars) {
          rawChunks.push(sentenceAcc);
          sentenceAcc = piece;
        } else {
          sentenceAcc = sentenceAcc ? `${sentenceAcc} ${piece}` : piece;
        }
      }
      if (sentenceAcc) rawChunks.push(sentenceAcc);
      continue;
    }

    const candidate = buffer ? `${buffer}\n${para}` : para;
    if (candidate.length > maxChunkChars) {
      rawChunks.push(buffer);
      buffer = para;
    } else {
      buffer = candidate;
    }
  }

  if (buffer) rawChunks.push(buffer);

  return rawChunks.map((content, idx) => ({
    title:
      rawChunks.length === 1
        ? cleanTitle
        : `${cleanTitle} (Parte ${idx + 1}/${rawChunks.length})`,
    content,
  }));
}

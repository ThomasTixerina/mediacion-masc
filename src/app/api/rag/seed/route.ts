import { NextResponse } from "next/server";
import { embedText, toPgVector } from "@/lib/rag";
import { OFFICIAL_RAG_CHUNKS } from "@/lib/ragSeedData";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient, requireApiAuth } from "@/lib/supabase/server";

export const maxDuration = 60;

const OFFICIAL_SOURCE_NAME = "base_oficial_masc_nl";

export async function POST() {
  const auth = await requireApiAuth();
  if (auth instanceof NextResponse) return auth;

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase no configurado" },
      { status: 503 }
    );
  }

  try {
    const supabase = await createClient();

    // Inspect existing rows visible via RLS for base_oficial_masc_nl
    const { data: existingRows, error: selectError } = await supabase
      .from("rag_knowledge_chunks")
      .select("id, user_id, title")
      .eq("source_name", OFFICIAL_SOURCE_NAME);

    if (selectError) {
      return NextResponse.json({ error: selectError.message }, { status: 500 });
    }

    const rows = existingRows ?? [];
    const globalOfficialTitles = new Set<string>(
      rows.filter((r) => r.user_id === null).map((r) => r.title)
    );
    const existingUserTitles = new Set<string>(
      rows.filter((r) => r.user_id === auth.userId).map((r) => r.title)
    );

    // Skip chunks that already exist as read-only global official rows (user_id: null)
    const chunksToSync = OFFICIAL_RAG_CHUNKS.filter(
      (chunk) => !globalOfficialTitles.has(chunk.title)
    );
    const skippedOfficialCount =
      OFFICIAL_RAG_CHUNKS.length - chunksToSync.length;

    if (chunksToSync.length === 0) {
      return NextResponse.json({
        insertedCount: 0,
        replacedCount: 0,
        skippedOfficialCount,
        totalOfficialChunks: OFFICIAL_RAG_CHUNKS.length,
      });
    }

    // Generate embeddings in small batches of 5 before modifying the DB
    const rowsToInsert: Array<{
      user_id: string;
      source_name: string;
      stage: number;
      category: string;
      title: string;
      content: string;
      embedding: string;
    }> = [];

    for (let i = 0; i < chunksToSync.length; i += 5) {
      const batch = chunksToSync.slice(i, i + 5);
      const embeddings = await Promise.all(
        batch.map((chunk) =>
          embedText(`${chunk.title}\n${chunk.content}`, {
            taskType: "RETRIEVAL_DOCUMENT",
            title: chunk.title,
            timeoutMs: 8000,
          })
        )
      );

      for (let j = 0; j < batch.length; j += 1) {
        const vector = embeddings[j];
        if (!vector) {
          return NextResponse.json(
            {
              error: `No se pudo vectorizar el bloque oficial "${batch[j].title}". Reintenta en unos segundos.`,
            },
            { status: 502 }
          );
        }

        rowsToInsert.push({
          user_id: auth.userId,
          source_name: OFFICIAL_SOURCE_NAME,
          stage: batch[j].stage,
          category: batch[j].category,
          title: batch[j].title,
          content: batch[j].content,
          embedding: toPgVector(vector),
        });
      }
    }

    // Replace only rows owned by this user under source_name = "base_oficial_masc_nl"
    const { error: deleteError } = await supabase
      .from("rag_knowledge_chunks")
      .delete()
      .eq("user_id", auth.userId)
      .eq("source_name", OFFICIAL_SOURCE_NAME);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    const { data: insertedRows, error: insertError } = await supabase
      .from("rag_knowledge_chunks")
      .insert(rowsToInsert)
      .select("id, title");

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    const replacedCount = chunksToSync.filter((chunk) =>
      existingUserTitles.has(chunk.title)
    ).length;
    const totalWritten = insertedRows?.length ?? rowsToInsert.length;
    const insertedCount = Math.max(0, totalWritten - replacedCount);

    return NextResponse.json({
      insertedCount,
      replacedCount,
      skippedOfficialCount,
      totalOfficialChunks: OFFICIAL_RAG_CHUNKS.length,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Error inesperado sincronizando base oficial MASC.",
      },
      { status: 500 }
    );
  }
}

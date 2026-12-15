import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { chunkKnowledgeText, embedText, toPgVector } from "@/lib/rag";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient, requireApiAuth } from "@/lib/supabase/server";
import { normalizeMediationText } from "@/lib/textClean";

const CreateKnowledgeSchema = z.object({
  sourceName: z.string().trim().min(2).max(100).default("notebooklm_personal"),
  stage: z.number().int().min(0).max(6).default(0),
  category: z.string().trim().min(2).max(40).default("notebooklm"),
  title: z.string().trim().min(2).max(140),
  content: z.string().trim().min(15).max(30000),
});

const KNOWLEDGE_SELECT_COLUMNS =
  "id, user_id, source_name, stage, category, title, content, created_at";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth instanceof NextResponse) return auth;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase no configurado" }, { status: 503 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rag_knowledge_chunks")
    .select(KNOWLEDGE_SELECT_COLUMNS)
    .order("stage", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(120);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const chunks = data ?? [];
  const officialCount = chunks.filter((c) => c.user_id === null).length;
  const userCount = chunks.filter((c) => c.user_id !== null).length;

  return NextResponse.json({
    chunks,
    summary: {
      totalCount: chunks.length,
      officialCount,
      userCount,
    },
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth instanceof NextResponse) return auth;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase no configurado" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = CreateKnowledgeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos para indexar documento", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const cleanSource =
      normalizeMediationText(parsed.data.sourceName).slice(0, 100) || "notebooklm_personal";
    const cleanCategory =
      normalizeMediationText(parsed.data.category).slice(0, 40) || "notebooklm";

    const pieceList = chunkKnowledgeText(parsed.data.content, parsed.data.title).slice(0, 15);
    if (pieceList.length === 0) {
      return NextResponse.json(
        { error: "No hay contenido válido tras sanitizar el texto." },
        { status: 400 }
      );
    }

    // Generate embeddings in small batches of 5 to keep API latency snappy
    const rowsToInsert: Array<{
      user_id: string;
      source_name: string;
      stage: number;
      category: string;
      title: string;
      content: string;
      embedding: string;
    }> = [];

    for (let i = 0; i < pieceList.length; i += 5) {
      const batch = pieceList.slice(i, i + 5);
      const embeddings = await Promise.all(
        batch.map((piece) =>
          embedText(`${piece.title}\n${piece.content}`, {
            taskType: "RETRIEVAL_DOCUMENT",
            title: piece.title,
            timeoutMs: 6500,
          })
        )
      );

      for (let j = 0; j < batch.length; j += 1) {
        const vector = embeddings[j];
        if (!vector) {
          return NextResponse.json(
            {
              error: `No se pudo vectorizar el fragmento "${batch[j].title}". Intenta con un texto más corto.`,
            },
            { status: 502 }
          );
        }
        rowsToInsert.push({
          user_id: auth.userId,
          source_name: cleanSource,
          stage: parsed.data.stage,
          category: cleanCategory,
          title: batch[j].title,
          content: batch[j].content,
          embedding: toPgVector(vector),
        });
      }
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("rag_knowledge_chunks")
      .insert(rowsToInsert)
      .select(KNOWLEDGE_SELECT_COLUMNS);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        insertedCount: data?.length ?? rowsToInsert.length,
        chunks: data ?? [],
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error inesperado indexando documento" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth instanceof NextResponse) return auth;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase no configurado" }, { status: 503 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "ID de fragmento inválido" }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("rag_knowledge_chunks")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deletedId: id });
}

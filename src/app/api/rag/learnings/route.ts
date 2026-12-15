import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { embedText, toPgVector } from "@/lib/rag";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient, requireApiAuth } from "@/lib/supabase/server";
import { normalizeMediationText } from "@/lib/textClean";

const CreateLearningSchema = z.object({
  stage: z.number().int().min(0).max(6).default(0),
  kind: z
    .enum(["avatar_correction", "evaluator_rule", "rubric_note", "style_preference"])
    .default("avatar_correction"),
  title: z.string().trim().min(2).max(160),
  lesson: z.string().trim().min(5).max(2500),
  sourceTurnExcerpt: z.string().trim().max(1000).nullable().optional(),
});

const PatchLearningSchema = z.object({
  id: z.string().uuid(),
  active: z.boolean().optional(),
  title: z.string().trim().min(2).max(160).optional(),
  lesson: z.string().trim().min(5).max(2500).optional(),
  stage: z.number().int().min(0).max(6).optional(),
});

const LEARNING_SELECT_COLUMNS =
  "id, stage, kind, title, lesson, source_turn_excerpt, active, created_at";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth instanceof NextResponse) return auth;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase no configurado" }, { status: 503 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rag_learnings")
    .select(LEARNING_SELECT_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ learnings: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth instanceof NextResponse) return auth;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase no configurado" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = CreateLearningSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos para guardar aprendizaje", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const cleanTitle = normalizeMediationText(parsed.data.title);
    const cleanLesson = normalizeMediationText(parsed.data.lesson);
    const cleanExcerpt = parsed.data.sourceTurnExcerpt
      ? normalizeMediationText(parsed.data.sourceTurnExcerpt)
      : null;

    if (cleanTitle.length < 2 || cleanLesson.length < 5) {
      return NextResponse.json(
        { error: "El título o la regla quedó demasiado corta tras limpiar el texto." },
        { status: 400 }
      );
    }

    const embedding = await embedText(`${cleanTitle}\n${cleanLesson}`, {
      taskType: "RETRIEVAL_DOCUMENT",
      title: cleanTitle,
      timeoutMs: 6000,
    });

    if (!embedding) {
      return NextResponse.json(
        { error: "No se pudo generar el vector del aprendizaje. Reintenta en unos segundos." },
        { status: 502 }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("rag_learnings")
      .insert({
        user_id: auth.userId,
        stage: parsed.data.stage,
        kind: parsed.data.kind,
        title: cleanTitle,
        lesson: cleanLesson,
        source_turn_excerpt: cleanExcerpt,
        active: true,
        embedding: toPgVector(embedding),
      })
      .select(LEARNING_SELECT_COLUMNS)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ learning: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error inesperado guardando aprendizaje" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth instanceof NextResponse) return auth;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase no configurado" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = PatchLearningSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Parámetros inválidos" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (typeof parsed.data.active === "boolean") updates.active = parsed.data.active;
    if (typeof parsed.data.stage === "number") updates.stage = parsed.data.stage;

    const cleanTitle = parsed.data.title ? normalizeMediationText(parsed.data.title) : undefined;
    const cleanLesson = parsed.data.lesson ? normalizeMediationText(parsed.data.lesson) : undefined;
    if (cleanTitle) updates.title = cleanTitle;
    if (cleanLesson) updates.lesson = cleanLesson;

    if (cleanTitle || cleanLesson) {
      const supabaseRead = await createClient();
      const { data: existing } = await supabaseRead
        .from("rag_learnings")
        .select("title, lesson")
        .eq("id", parsed.data.id)
        .eq("user_id", auth.userId)
        .single();

      const nextTitle = cleanTitle ?? existing?.title ?? "Regla";
      const nextLesson = cleanLesson ?? existing?.lesson ?? "";
      const embedding = await embedText(`${nextTitle}\n${nextLesson}`, {
        taskType: "RETRIEVAL_DOCUMENT",
        title: nextTitle,
        timeoutMs: 6000,
      });
      if (!embedding) {
        return NextResponse.json(
          { error: "No se pudo recalcular el vector al actualizar la regla." },
          { status: 502 }
        );
      }
      updates.embedding = toPgVector(embedding);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Nada que actualizar" }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("rag_learnings")
      .update(updates)
      .eq("id", parsed.data.id)
      .eq("user_id", auth.userId)
      .select(LEARNING_SELECT_COLUMNS)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ learning: data });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error actualizando aprendizaje" },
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
    return NextResponse.json({ error: "ID de aprendizaje inválido" }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("rag_learnings")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deletedId: id });
}

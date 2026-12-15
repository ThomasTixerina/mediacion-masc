import { NextResponse } from "next/server";
import { hasGeminiApiKey } from "@/lib/gemini";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  return NextResponse.json({
    ok: true,
    hasApiKey: hasGeminiApiKey(),
    hasSupabaseConfig: isSupabaseConfigured(),
  });
}

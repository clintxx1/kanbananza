import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
import { parseBody, toErrorResponse, HttpError } from "@/lib/http";

const CreateTaskSchema = z.object({
  column_id: z.uuid(),
  title: z.string().trim().min(1, "Title is required").max(280),
  description: z.string().max(5000).optional(),
});

/** POST /api/tasks — create a card, appended to the end of its column. */
export async function POST(req: Request) {
  try {
    const body = await parseBody(req, CreateTaskSchema);
    const db = supabaseAdmin();

    const { data: last } = await db
      .from("tasks")
      .select("position")
      .eq("column_id", body.column_id)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const position = (last?.position ?? 0) + 1;

    const { data, error } = await db
      .from("tasks")
      .insert({
        column_id: body.column_id,
        title: body.title,
        description: body.description ?? null,
        position,
      })
      .select("*")
      .single();
    if (error) throw new HttpError(500, error.message);

    return NextResponse.json(data, { status: 201 });
  } catch (e) {
    return toErrorResponse(e);
  }
}

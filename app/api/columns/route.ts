import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
import { parseBody, toErrorResponse, HttpError } from "@/lib/http";

const CreateColumnSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
});

/** POST /api/columns — create a column, appended to the end. */
export async function POST(req: Request) {
  try {
    const { name } = await parseBody(req, CreateColumnSchema);
    const db = supabaseAdmin();

    const { data: last } = await db
      .from("columns")
      .select("position")
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const position = (last?.position ?? 0) + 1;

    const { data, error } = await db
      .from("columns")
      .insert({ name, position })
      .select("*")
      .single();
    if (error) throw new HttpError(500, error.message);

    return NextResponse.json(data, { status: 201 });
  } catch (e) {
    return toErrorResponse(e);
  }
}

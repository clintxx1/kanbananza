import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
import {
  parseBody,
  toErrorResponse,
  fromSupabase,
  definedOnly,
  HttpError,
} from "@/lib/http";

const UpdateColumnSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    position: z.number().optional(),
  })
  .refine((o) => Object.values(o).some((v) => v !== undefined), {
    message: "Nothing to update",
  });

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/columns/[id] — rename and/or reorder. */
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await parseBody(req, UpdateColumnSchema);
    const db = supabaseAdmin();

    const { data, error } = await db
      .from("columns")
      .update(definedOnly(body))
      .eq("id", id)
      .select("*")
      .single();
    if (error) fromSupabase(error, "Column not found");

    return NextResponse.json(data);
  } catch (e) {
    return toErrorResponse(e);
  }
}

/** DELETE /api/columns/[id] — delete a column (its tasks cascade). */
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const db = supabaseAdmin();

    const { error } = await db.from("columns").delete().eq("id", id);
    if (error) throw new HttpError(500, error.message);

    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}

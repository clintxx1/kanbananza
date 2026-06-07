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

const UpdateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(280).optional(),
    description: z.string().max(5000).nullable().optional(),
    column_id: z.uuid().optional(),
    position: z.number().optional(),
    reminder_at: z
      .string()
      .refine((s) => !Number.isNaN(Date.parse(s)), "Invalid date")
      .nullable()
      .optional(),
    reminder_notified: z.boolean().optional(),
  })
  .refine((o) => Object.values(o).some((v) => v !== undefined), {
    message: "Nothing to update",
  });

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/tasks/[id] — update fields, move (column_id+position), or set reminder. */
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await parseBody(req, UpdateTaskSchema);
    const db = supabaseAdmin();

    const { data, error } = await db
      .from("tasks")
      .update(definedOnly(body))
      .eq("id", id)
      .select("*")
      .single();
    if (error) fromSupabase(error, "Task not found");

    return NextResponse.json(data);
  } catch (e) {
    return toErrorResponse(e);
  }
}

/** DELETE /api/tasks/[id] — delete a card. */
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const db = supabaseAdmin();

    const { error } = await db.from("tasks").delete().eq("id", id);
    if (error) throw new HttpError(500, error.message);

    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}

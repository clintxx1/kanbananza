import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
import { parseBody, toErrorResponse, fromSupabase, HttpError } from "@/lib/http";

const TimerSchema = z.object({ action: z.enum(["start", "stop", "reset"]) });

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/tasks/[id]/timer — start/stop/reset the stopwatch.
 *  - start: record timer_started_at (no-op if already running)
 *  - stop:  fold elapsed into time_spent_seconds, clear timer_started_at
 *  - reset: zero the accumulated time and stop
 */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const { action } = await parseBody(req, TimerSchema);
    const db = supabaseAdmin();

    const { data: task, error: getErr } = await db
      .from("tasks")
      .select("id, time_spent_seconds, timer_started_at")
      .eq("id", id)
      .single();
    if (getErr) fromSupabase(getErr, "Task not found");
    if (!task) throw new HttpError(404, "Task not found");

    let updates: Record<string, unknown> = {};
    const now = new Date();

    if (action === "start") {
      if (!task.timer_started_at) updates = { timer_started_at: now.toISOString() };
    } else if (action === "stop") {
      if (task.timer_started_at) {
        const elapsed = Math.max(
          0,
          Math.floor(
            (now.getTime() - new Date(task.timer_started_at).getTime()) / 1000
          )
        );
        updates = {
          time_spent_seconds: (task.time_spent_seconds ?? 0) + elapsed,
          timer_started_at: null,
        };
      }
    } else {
      updates = { time_spent_seconds: 0, timer_started_at: null };
    }

    // No state change (e.g. start while already running): return current row.
    if (Object.keys(updates).length === 0) {
      const { data, error } = await db
        .from("tasks")
        .select("*")
        .eq("id", id)
        .single();
      if (error) fromSupabase(error, "Task not found");
      return NextResponse.json(data);
    }

    const { data, error } = await db
      .from("tasks")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();
    if (error) fromSupabase(error, "Task not found");

    return NextResponse.json(data);
  } catch (e) {
    return toErrorResponse(e);
  }
}

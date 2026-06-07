import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { toErrorResponse, HttpError } from "@/lib/http";
import type { Column, Task, ColumnWithTasks } from "@/lib/types";

// Always read fresh from the database.
export const dynamic = "force-dynamic";

const DEFAULT_COLUMNS = ["To Do", "In Progress", "Done"];

/** GET /api/board — columns (ordered) with their tasks (ordered). Seeds defaults on first run. */
export async function GET() {
  try {
    const db = supabaseAdmin();

    let { data: columns, error: colErr } = await db
      .from("columns")
      .select("*")
      .order("position", { ascending: true });
    if (colErr) throw new HttpError(500, colErr.message);

    // First run: seed the default columns.
    if (!columns || columns.length === 0) {
      const seed = DEFAULT_COLUMNS.map((name, i) => ({ name, position: i + 1 }));
      const { data: inserted, error: seedErr } = await db
        .from("columns")
        .insert(seed)
        .select("*");
      if (seedErr) throw new HttpError(500, seedErr.message);
      columns = (inserted ?? []).sort(
        (a: Column, b: Column) => a.position - b.position
      );
    }

    const { data: tasks, error: taskErr } = await db
      .from("tasks")
      .select("*")
      .order("position", { ascending: true });
    if (taskErr) throw new HttpError(500, taskErr.message);

    const byColumn = new Map<string, Task[]>();
    for (const c of columns as Column[]) byColumn.set(c.id, []);
    for (const t of (tasks ?? []) as Task[]) {
      byColumn.get(t.column_id)?.push(t);
    }

    const result: ColumnWithTasks[] = (columns as Column[]).map((c) => ({
      ...c,
      tasks: byColumn.get(c.id) ?? [],
    }));

    return NextResponse.json({ columns: result });
  } catch (e) {
    return toErrorResponse(e);
  }
}

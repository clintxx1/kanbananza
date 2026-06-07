import { positionBetween } from "./position";
import type { Board, ColumnWithTasks, Task } from "./types";

export type TaskMove = { board: Board; columnId: string; position: number };

/**
 * Move a task to `toColumnId`, inserting it before `overTaskId` (or at the end
 * when `overTaskId` is null). Returns the new board plus the moved task's new
 * column + fractional position.
 */
export function moveTaskInBoard(
  board: Board,
  activeId: string,
  toColumnId: string,
  overTaskId: string | null
): TaskMove | null {
  const columns: ColumnWithTasks[] = board.columns.map((c) => ({
    ...c,
    tasks: [...c.tasks],
  }));

  let active: Task | undefined;
  for (const c of columns) {
    const idx = c.tasks.findIndex((t) => t.id === activeId);
    if (idx !== -1) {
      active = c.tasks[idx];
      c.tasks.splice(idx, 1);
      break;
    }
  }
  if (!active) return null;

  const target = columns.find((c) => c.id === toColumnId);
  if (!target) return null;

  let insertAt = target.tasks.length;
  if (overTaskId && overTaskId !== activeId) {
    const oi = target.tasks.findIndex((t) => t.id === overTaskId);
    if (oi !== -1) insertAt = oi;
  }

  const prev = target.tasks[insertAt - 1];
  const next = target.tasks[insertAt];
  const position = positionBetween(prev?.position ?? null, next?.position ?? null);

  target.tasks.splice(insertAt, 0, { ...active, column_id: toColumnId, position });

  return { board: { columns }, columnId: toColumnId, position };
}

export type ColumnMove = { board: Board; position: number };

/** Reorder columns so `activeId` lands where `overColumnId` is. */
export function moveColumnInBoard(
  board: Board,
  activeId: string,
  overColumnId: string
): ColumnMove | null {
  const columns = [...board.columns];
  const from = columns.findIndex((c) => c.id === activeId);
  const to = columns.findIndex((c) => c.id === overColumnId);
  if (from === -1 || to === -1 || from === to) return null;

  const [moved] = columns.splice(from, 1);
  columns.splice(to, 0, moved);

  const prev = columns[to - 1];
  const next = columns[to + 1];
  const position = positionBetween(prev?.position ?? null, next?.position ?? null);
  columns[to] = { ...moved, position };

  return { board: { columns }, position };
}

import type { Task } from "./types";

/**
 * Total elapsed seconds for a task, including the currently-running segment.
 * `nowMs` is passed in so callers can re-render on a ticking clock.
 */
export function elapsedSeconds(
  task: Pick<Task, "time_spent_seconds" | "timer_started_at">,
  nowMs: number
): number {
  const base = task.time_spent_seconds ?? 0;
  if (!task.timer_started_at) return base;
  const startedMs = new Date(task.timer_started_at).getTime();
  return base + Math.max(0, Math.floor((nowMs - startedMs) / 1000));
}

/** Format seconds as `H:MM:SS`, or `M:SS` when under an hour. */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const ss = String(seconds).padStart(2, "0");
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${ss}`;
  return `${minutes}:${ss}`;
}

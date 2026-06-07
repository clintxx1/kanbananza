"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { formatDistanceToNowStrict } from "date-fns";
import { Bell, Clock, Pause, Play } from "lucide-react";
import type { Task } from "@/lib/types";
import { elapsedSeconds, formatDuration } from "@/lib/timer";
import { useNow } from "@/lib/use-now";
import { useTimer } from "@/lib/api/hooks";
import { cn } from "@/lib/utils";

export function TaskCard({ task, onOpen }: { task: Task; onOpen: () => void }) {
  const running = !!task.timer_started_at;
  const now = useNow(running);
  const elapsed = elapsedSeconds(task, now);
  const timer = useTimer();

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: task.id,
      data: { type: "task", columnId: task.column_id, task },
    });
  const style = { transform: CSS.Translate.toString(transform), transition };

  const hasReminder = !!task.reminder_at;
  const overdue =
    hasReminder && new Date(task.reminder_at as string).getTime() <= Date.now();

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onOpen}
      className={cn(
        "group rounded-lg border border-neutral-200 bg-white p-3 shadow-sm transition dark:border-neutral-700 dark:bg-neutral-800",
        "cursor-pointer hover:border-neutral-300 hover:shadow dark:hover:border-neutral-600",
        isDragging && "opacity-40"
      )}
      {...attributes}
      {...listeners}
    >
      <p className="text-sm leading-snug text-neutral-800 dark:text-neutral-100">
        {task.title}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {(elapsed > 0 || running) && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs",
              running
                ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                : "bg-neutral-100 text-neutral-500 dark:bg-neutral-700 dark:text-neutral-300"
            )}
          >
            <Clock className="size-3" />
            {formatDuration(elapsed)}
          </span>
        )}

        {hasReminder && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs",
              overdue
                ? "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400"
                : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400"
            )}
          >
            <Bell className="size-3" />
            {formatDistanceToNowStrict(new Date(task.reminder_at as string), {
              addSuffix: true,
            })}
          </span>
        )}

        <button
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            timer.mutate({ id: task.id, action: running ? "stop" : "start" });
          }}
          aria-label={running ? "Stop timer" : "Start timer"}
          className={cn(
            "ml-auto inline-flex size-6 items-center justify-center rounded-md text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 dark:text-neutral-500 dark:hover:bg-neutral-700 dark:hover:text-neutral-200",
            running
              ? "text-green-600 opacity-100 dark:text-green-400"
              : "opacity-0 group-hover:opacity-100"
          )}
        >
          {running ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        </button>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { formatDistanceToNowStrict } from "date-fns";
import { Bell, BellOff, Clock, Pause, Play, RotateCcw, Trash2 } from "lucide-react";
import type { Task } from "@/lib/types";
import { elapsedSeconds, formatDuration } from "@/lib/timer";
import { useNow } from "@/lib/use-now";
import { useDeleteTask, useTimer, useUpdateTask } from "@/lib/api/hooks";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/** ISO timestamp -> value for <input type="datetime-local"> (local time). */
function toLocalInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}
/** datetime-local value (local time) -> ISO timestamp. */
function fromLocalInputValue(v: string): string | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function TaskModal({
  task,
  open,
  onClose,
}: {
  task: Task | null;
  open: boolean;
  onClose: () => void;
}) {
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const timer = useTimer();

  // Staged edits — committed only via Update / Ctrl+Enter (not auto-saved).
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [reminder, setReminder] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description ?? "");
      setReminder(toLocalInputValue(task.reminder_at));
    }
    setConfirmDelete(false);
    // Re-sync only when switching to a different card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task?.id]);

  const running = !!task?.timer_started_at;
  const now = useNow(running);
  const elapsed = task ? elapsedSeconds(task, now) : 0;

  if (!task) return null;

  const titleDirty = title.trim().length > 0 && title.trim() !== task.title;
  const descDirty = description !== (task.description ?? "");
  const reminderDirty = reminder !== toLocalInputValue(task.reminder_at);
  const dirty = titleDirty || descDirty || reminderDirty;

  const reminderIso = fromLocalInputValue(reminder);
  const reminderRelative = reminderIso
    ? formatDistanceToNowStrict(new Date(reminderIso), { addSuffix: true })
    : "";

  function handleUpdate() {
    if (!task || !dirty) return;
    const patch: Record<string, unknown> = {};
    if (titleDirty) patch.title = title.trim();
    if (descDirty) patch.description = description || null;
    if (reminderDirty) {
      patch.reminder_at = fromLocalInputValue(reminder);
      patch.reminder_notified = false; // allow the reminder to fire again
    }
    updateTask.mutate({ id: task.id, patch }, { onSuccess: () => onClose() });
  }

  return (
    <>
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent
        className="max-w-xl"
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            handleUpdate();
          }
        }}
      >
        <DialogTitle className="sr-only">Edit card</DialogTitle>
        <DialogDescription className="sr-only">
          Edit the card title, description, time tracking and reminder.
        </DialogDescription>

        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
            Title
          </label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Card title"
            className="h-11 text-lg font-semibold hover:border-neutral-300 dark:hover:border-neutral-600"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
            Description
          </label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add more detail…"
            className="min-h-[100px]"
          />
        </div>

        {/* Time tracking — applied immediately */}
        <div className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
              <Clock className="size-4" /> Time tracked
            </div>
            <span
              className={`font-mono text-lg ${
                running
                  ? "text-green-600 dark:text-green-400"
                  : "text-neutral-800 dark:text-neutral-200"
              }`}
            >
              {formatDuration(elapsed)}
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            {running ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => timer.mutate({ id: task.id, action: "stop" })}
              >
                <Pause /> Stop
              </Button>
            ) : (
              <Button size="sm" onClick={() => timer.mutate({ id: task.id, action: "start" })}>
                <Play /> Start
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              disabled={elapsed === 0 && !running}
              onClick={() => timer.mutate({ id: task.id, action: "reset" })}
            >
              <RotateCcw /> Reset
            </Button>
          </div>
        </div>

        {/* Reminder — staged until Update */}
        <div className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-800">
          <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400">
            <Bell className="size-4" /> Reminder
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Input
              type="datetime-local"
              value={reminder}
              onChange={(e) => setReminder(e.target.value)}
              className="w-auto"
            />
            {reminder && (
              <>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">{reminderRelative}</span>
                <Button size="sm" variant="ghost" onClick={() => setReminder("")}>
                  <BellOff /> Clear
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-1">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 /> Delete
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleUpdate}
              disabled={!dirty || updateTask.isPending}
              title="⌘/Ctrl + Enter"
            >
              {updateTask.isPending ? "Updating…" : "Update"}
            </Button>
          </div>
        </div>

        <p className="-mt-2 text-right text-[11px] text-neutral-400 dark:text-neutral-500">
          Tip: press ⌘/Ctrl + Enter to update
        </p>
      </DialogContent>
    </Dialog>

    <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete this card?</DialogTitle>
          <DialogDescription>
            {`"${task.title}" will be permanently deleted. This can't be undone.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              deleteTask.mutate(task.id);
              setConfirmDelete(false);
              onClose();
            }}
          >
            Delete card
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}

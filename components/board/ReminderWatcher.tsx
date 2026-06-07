"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useBoard, useUpdateTask } from "@/lib/api/hooks";

/**
 * Watches the board for reminders that have come due, fires a browser
 * notification + toast, and marks them notified. Runs while the tab is open.
 */
export function ReminderWatcher() {
  const { data } = useBoard();
  const updateTask = useUpdateTask();
  const mutateRef = useRef(updateTask.mutate);
  mutateRef.current = updateTask.mutate;
  const firedRef = useRef<Set<string>>(new Set());

  // Ask for notification permission once.
  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "default") {
      void Notification.requestPermission().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!data) return;

    const check = () => {
      const nowMs = Date.now();
      for (const c of data.columns) {
        for (const t of c.tasks) {
          if (!t.reminder_at || t.reminder_notified || firedRef.current.has(t.id)) {
            continue;
          }
          if (new Date(t.reminder_at).getTime() <= nowMs) {
            firedRef.current.add(t.id);
            if ("Notification" in window && Notification.permission === "granted") {
              try {
                new Notification("⏰ Reminder", { body: t.title });
              } catch {
                // ignore notification failures
              }
            }
            toast(`⏰ Reminder: ${t.title}`);
            mutateRef.current({ id: t.id, patch: { reminder_notified: true } });
          }
        }
      }
    };

    check();
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, [data]);

  return null;
}

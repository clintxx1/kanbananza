"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "./client";
import type { Board, Task } from "@/lib/types";

export const BOARD_KEY = ["board"] as const;

export function useBoard() {
  return useQuery({ queryKey: BOARD_KEY, queryFn: api.getBoard });
}

// --- immutable cache helpers ----------------------------------------------
function findTask(board: Board, taskId: string): Task | undefined {
  for (const c of board.columns) {
    const t = c.tasks.find((t) => t.id === taskId);
    if (t) return t;
  }
  return undefined;
}
function patchTaskInBoard(board: Board, taskId: string, patch: Partial<Task>): Board {
  return {
    columns: board.columns.map((c) => ({
      ...c,
      tasks: c.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
    })),
  };
}
function removeTaskFromBoard(board: Board, taskId: string): Board {
  return {
    columns: board.columns.map((c) => ({
      ...c,
      tasks: c.tasks.filter((t) => t.id !== taskId),
    })),
  };
}
function removeColumnFromBoard(board: Board, columnId: string): Board {
  return { columns: board.columns.filter((c) => c.id !== columnId) };
}

// --- columns ---------------------------------------------------------------
export function useCreateColumn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.createColumn(name),
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => qc.invalidateQueries({ queryKey: BOARD_KEY }),
  });
}

export function useUpdateColumn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; name?: string; position?: number }) => {
      const { id, ...patch } = vars;
      return api.updateColumn(id, patch);
    },
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => qc.invalidateQueries({ queryKey: BOARD_KEY }),
  });
}

export function useDeleteColumn() {
  const qc = useQueryClient();
  return useMutation<{ ok: true }, Error, string, { prev?: Board }>({
    mutationFn: (id) => api.deleteColumn(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: BOARD_KEY });
      const prev = qc.getQueryData<Board>(BOARD_KEY);
      if (prev) qc.setQueryData<Board>(BOARD_KEY, removeColumnFromBoard(prev, id));
      return { prev };
    },
    onError: (e, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(BOARD_KEY, ctx.prev);
      toast.error(e.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: BOARD_KEY }),
  });
}

// --- tasks -----------------------------------------------------------------
export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { column_id: string; title: string; description?: string }) =>
      api.createTask(vars),
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => qc.invalidateQueries({ queryKey: BOARD_KEY }),
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation<Task, Error, { id: string; patch: Record<string, unknown> }, { prev?: Board }>({
    mutationFn: ({ id, patch }) => api.updateTask(id, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: BOARD_KEY });
      const prev = qc.getQueryData<Board>(BOARD_KEY);
      if (prev) qc.setQueryData<Board>(BOARD_KEY, patchTaskInBoard(prev, id, patch as Partial<Task>));
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(BOARD_KEY, ctx.prev);
      toast.error(e.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: BOARD_KEY }),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation<{ ok: true }, Error, string, { prev?: Board }>({
    mutationFn: (id) => api.deleteTask(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: BOARD_KEY });
      const prev = qc.getQueryData<Board>(BOARD_KEY);
      if (prev) qc.setQueryData<Board>(BOARD_KEY, removeTaskFromBoard(prev, id));
      return { prev };
    },
    onError: (e, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(BOARD_KEY, ctx.prev);
      toast.error(e.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: BOARD_KEY }),
  });
}

export function useTimer() {
  const qc = useQueryClient();
  return useMutation<Task, Error, { id: string; action: "start" | "stop" | "reset" }, { prev?: Board }>({
    mutationFn: ({ id, action }) => api.timer(id, action),
    onMutate: async ({ id, action }) => {
      await qc.cancelQueries({ queryKey: BOARD_KEY });
      const prev = qc.getQueryData<Board>(BOARD_KEY);
      if (prev) {
        const task = findTask(prev, id);
        if (task) {
          const nowIso = new Date().toISOString();
          let patch: Partial<Task>;
          if (action === "start") {
            patch = { timer_started_at: task.timer_started_at ?? nowIso };
          } else if (action === "stop") {
            const extra = task.timer_started_at
              ? Math.max(0, Math.floor((Date.now() - new Date(task.timer_started_at).getTime()) / 1000))
              : 0;
            patch = { timer_started_at: null, time_spent_seconds: task.time_spent_seconds + extra };
          } else {
            patch = { timer_started_at: null, time_spent_seconds: 0 };
          }
          qc.setQueryData<Board>(BOARD_KEY, patchTaskInBoard(prev, id, patch));
        }
      }
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(BOARD_KEY, ctx.prev);
      toast.error(e.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: BOARD_KEY }),
  });
}

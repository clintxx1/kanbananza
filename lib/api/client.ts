import type { Board, Column, Task } from "@/lib/types";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers ?? {}) },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error as string;
    } catch {
      // non-JSON error body; keep default message
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

/** Thin typed wrappers over the /api routes. */
export const api = {
  getBoard: () => request<Board>("/api/board"),

  createColumn: (name: string) =>
    request<Column>("/api/columns", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
  updateColumn: (id: string, patch: Partial<Pick<Column, "name" | "position">>) =>
    request<Column>(`/api/columns/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  deleteColumn: (id: string) =>
    request<{ ok: true }>(`/api/columns/${id}`, { method: "DELETE" }),

  createTask: (input: { column_id: string; title: string; description?: string }) =>
    request<Task>("/api/tasks", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateTask: (id: string, patch: Record<string, unknown>) =>
    request<Task>(`/api/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  deleteTask: (id: string) =>
    request<{ ok: true }>(`/api/tasks/${id}`, { method: "DELETE" }),
  timer: (id: string, action: "start" | "stop" | "reset") =>
    request<Task>(`/api/tasks/${id}/timer`, {
      method: "POST",
      body: JSON.stringify({ action }),
    }),
};

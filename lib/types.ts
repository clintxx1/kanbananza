// Shared domain types. These mirror the columns/tasks tables in
// supabase/migrations and the JSON returned by the /api routes.

export type Task = {
  id: string;
  column_id: string;
  title: string;
  description: string | null;
  position: number;
  // Time tracking
  time_spent_seconds: number; // accumulated, completed sessions
  timer_started_at: string | null; // ISO timestamp while running, else null
  // Reminder
  reminder_at: string | null; // ISO timestamp, else null
  reminder_notified: boolean;
  created_at: string;
  updated_at: string;
};

export type Column = {
  id: string;
  name: string;
  position: number;
  created_at: string;
};

export type ColumnWithTasks = Column & { tasks: Task[] };

export type Board = {
  columns: ColumnWithTasks[];
};

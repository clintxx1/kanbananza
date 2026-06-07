"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { useQueryClient } from "@tanstack/react-query";
import { BOARD_KEY, useBoard, useUpdateColumn, useUpdateTask } from "@/lib/api/hooks";
import type { Board as BoardData, Task } from "@/lib/types";
import { moveColumnInBoard, moveTaskInBoard } from "@/lib/board-move";
import { Column } from "./Column";
import { AddColumn } from "./AddColumn";
import { TaskModal } from "./TaskModal";
import { ReminderWatcher } from "./ReminderWatcher";

export function Board() {
  const { data, isLoading, isError, error } = useBoard();
  const qc = useQueryClient();
  const updateTask = useUpdateTask();
  const updateColumn = useUpdateColumn();

  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const sensors = useSensors(
    // Mouse: drag after a small move. Touch: press-and-hold so taps still
    // scroll the page / open the card. Keyboard for accessibility.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const columnIds = useMemo(() => (data?.columns ?? []).map((c) => c.id), [data]);
  const selectedTask = useMemo(() => {
    if (!data || !selectedTaskId) return null;
    for (const c of data.columns) {
      const t = c.tasks.find((t) => t.id === selectedTaskId);
      if (t) return t;
    }
    return null;
  }, [data, selectedTaskId]);

  function handleDragStart(e: DragStartEvent) {
    const d = e.active.data.current;
    if (d?.type === "task") setActiveTask(d.task as Task);
  }

  function handleDragEnd(e: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = e;
    if (!over) return;

    const board = qc.getQueryData<BoardData>(BOARD_KEY);
    if (!board) return;

    const activeType = active.data.current?.type;
    const od = over.data.current;

    if (activeType === "column") {
      let overColumnId: string | null = null;
      if (od?.type === "column") overColumnId = String(over.id);
      else if (od?.type === "task" || od?.type === "column-dropzone")
        overColumnId = od.columnId as string;
      if (!overColumnId) return;

      const res = moveColumnInBoard(board, String(active.id), overColumnId);
      if (!res) return;
      qc.setQueryData(BOARD_KEY, res.board);
      updateColumn.mutate({ id: String(active.id), position: res.position });
      return;
    }

    if (activeType === "task") {
      let toColumnId: string | null = null;
      let overTaskId: string | null = null;
      if (od?.type === "task") {
        toColumnId = od.columnId as string;
        overTaskId = String(over.id);
      } else if (od?.type === "column-dropzone" || od?.type === "column") {
        toColumnId = od.columnId as string;
      }
      if (!toColumnId) return;

      const res = moveTaskInBoard(board, String(active.id), toColumnId, overTaskId);
      if (!res) return;
      qc.setQueryData(BOARD_KEY, res.board);
      updateTask.mutate({
        id: String(active.id),
        patch: { column_id: res.columnId, position: res.position },
      });
    }
  }

  if (isLoading) return <BoardSkeleton />;
  if (isError)
    return (
      <div className="p-8 text-sm text-red-600 dark:text-red-400">
        Failed to load board: {(error as Error)?.message}
      </div>
    );
  if (!data) return null;

  return (
    <>
      <ReminderWatcher />
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveTask(null)}
      >
        <div className="flex h-full flex-col gap-3 overflow-y-auto p-4 md:flex-row md:items-start md:gap-4 md:overflow-x-auto md:overflow-y-hidden md:p-6">
          <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
            {data.columns.map((col) => (
              <Column key={col.id} column={col} onOpenTask={setSelectedTaskId} />
            ))}
          </SortableContext>
          <AddColumn />
        </div>

        <DragOverlay>
          {activeTask ? (
            <div className="w-64 rotate-3 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg dark:border-neutral-700 dark:bg-neutral-800">
              <p className="text-sm text-neutral-800 dark:text-neutral-100">
                {activeTask.title}
              </p>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <TaskModal
        task={selectedTask}
        open={!!selectedTask}
        onClose={() => setSelectedTaskId(null)}
      />
    </>
  );
}

function BoardSkeleton() {
  return (
    <div className="flex gap-4 p-6">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="w-72 shrink-0 rounded-xl bg-neutral-100/80 p-3 dark:bg-neutral-900/70"
        >
          <div className="mb-3 h-4 w-24 animate-pulse rounded bg-neutral-200 dark:bg-neutral-700" />
          <div className="space-y-2">
            <div className="h-14 animate-pulse rounded-lg bg-white dark:bg-neutral-800" />
            <div className="h-14 animate-pulse rounded-lg bg-white dark:bg-neutral-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

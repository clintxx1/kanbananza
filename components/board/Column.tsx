"use client";

import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { ColumnWithTasks } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDeleteColumn, useUpdateColumn } from "@/lib/api/hooks";
import { TaskCard } from "./TaskCard";
import { AddTask } from "./AddTask";

export function Column({
  column,
  onOpenTask,
}: {
  column: ColumnWithTasks;
  onOpenTask: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: column.id, data: { type: "column", columnId: column.id } });
  const { setNodeRef: setDropRef } = useDroppable({
    id: `dz:${column.id}`,
    data: { type: "column-dropzone", columnId: column.id },
  });

  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(column.name);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const deleteColumn = useDeleteColumn();
  const updateColumn = useUpdateColumn();

  const taskIds = column.tasks.map((t) => t.id);
  const style = { transform: CSS.Translate.toString(transform), transition };

  function commitRename() {
    const trimmed = name.trim();
    setRenaming(false);
    if (trimmed && trimmed !== column.name) {
      updateColumn.mutate({ id: column.id, name: trimmed });
    } else {
      setName(column.name);
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex w-full flex-col rounded-xl bg-neutral-100/80 dark:bg-neutral-900/70 md:max-h-full md:w-72 md:shrink-0 ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      <div className="flex items-center gap-1 px-3 py-2.5">
        <button
          className="cursor-grab text-neutral-400 hover:text-neutral-600 active:cursor-grabbing dark:text-neutral-500 dark:hover:text-neutral-300"
          aria-label="Drag list"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>

        {renaming ? (
          <Input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitRename();
              if (e.key === "Escape") {
                setName(column.name);
                setRenaming(false);
              }
            }}
            className="h-7 py-0 text-sm font-medium"
          />
        ) : (
          <h2
            className="flex-1 cursor-text truncate text-sm font-semibold text-neutral-700 dark:text-neutral-300"
            onDoubleClick={() => setRenaming(true)}
          >
            {column.name}
            <span className="ml-2 text-xs font-normal text-neutral-400 dark:text-neutral-500">
              {column.tasks.length}
            </span>
          </h2>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-7">
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setTimeout(() => setRenaming(true), 0)}>
              <Pencil /> Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              destructive
              onSelect={() => setTimeout(() => setConfirmOpen(true), 0)}
            >
              <Trash2 /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div
        ref={setDropRef}
        className="flex min-h-[8px] flex-1 flex-col gap-2 px-2 pb-2 md:overflow-y-auto"
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {column.tasks.map((task) => (
            <TaskCard key={task.id} task={task} onOpen={() => onOpenTask(task.id)} />
          ))}
        </SortableContext>

        {column.tasks.length === 0 && (
          <div className="rounded-lg border border-dashed border-neutral-300 py-6 text-center text-xs text-neutral-400 dark:border-neutral-700 dark:text-neutral-500">
            Drop cards here
          </div>
        )}

        <AddTask columnId={column.id} />
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete this list?</DialogTitle>
            <DialogDescription>
              {`"${column.name}"${
                column.tasks.length
                  ? ` and its ${column.tasks.length} card${
                      column.tasks.length === 1 ? "" : "s"
                    }`
                  : ""
              } will be permanently deleted. This can't be undone.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                deleteColumn.mutate(column.id);
                setConfirmOpen(false);
              }}
            >
              Delete list
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

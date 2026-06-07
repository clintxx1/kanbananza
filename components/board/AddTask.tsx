"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCreateTask } from "@/lib/api/hooks";

export function AddTask({ columnId }: { columnId: string }) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const createTask = useCreateTask();

  function submit() {
    const t = title.trim();
    if (!t) {
      setAdding(false);
      return;
    }
    createTask.mutate(
      { column_id: columnId, title: t },
      {
        onSuccess: () => {
          setTitle("");
          setAdding(false); // hide the composer after a successful add
        },
      }
    );
  }

  if (!adding) {
    return (
      <button
        onClick={() => setAdding(true)}
        className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-neutral-500 transition hover:bg-neutral-200/60 hover:text-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
      >
        <Plus className="size-4" /> Add a card
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Textarea
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Card title…"
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
          if (e.key === "Escape") {
            setAdding(false);
            setTitle("");
          }
        }}
        className="min-h-[60px]"
      />
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={submit}>
          Add card
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setAdding(false);
            setTitle("");
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

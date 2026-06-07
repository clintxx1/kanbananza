"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateColumn } from "@/lib/api/hooks";

export function AddColumn() {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const createColumn = useCreateColumn();

  function submit() {
    const n = name.trim();
    if (!n) {
      setAdding(false);
      return;
    }
    createColumn.mutate(n);
    setName("");
    setAdding(false);
  }

  if (!adding) {
    return (
      <button
        onClick={() => setAdding(true)}
        className="flex w-full items-center gap-1.5 rounded-xl border border-dashed border-neutral-300 px-3 py-2.5 text-sm text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-700 dark:border-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-200 md:w-72 md:shrink-0"
      >
        <Plus className="size-4" /> Add a list
      </button>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2 rounded-xl bg-neutral-100/80 p-2 dark:bg-neutral-900/70 md:w-72 md:shrink-0">
      <Input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="List name…"
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
          if (e.key === "Escape") {
            setAdding(false);
            setName("");
          }
        }}
      />
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={submit}>
          Add list
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setAdding(false);
            setName("");
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

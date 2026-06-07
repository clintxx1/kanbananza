import { Board } from "@/components/board/Board";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <main className="flex h-dvh flex-col">
      <header className="flex items-center gap-2 border-b border-neutral-200 bg-white px-6 py-3 dark:border-neutral-800 dark:bg-neutral-900">
        <h1 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          🍌 Kanbananza
        </h1>
        <span className="hidden text-xs text-neutral-400 dark:text-neutral-500 sm:inline">
          drag cards · track time · set reminders
        </span>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>
      <div className="min-h-0 flex-1">
        <Board />
      </div>
    </main>
  );
}

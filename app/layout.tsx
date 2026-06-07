import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { BananaBackground } from "@/components/banana-background";

export const metadata: Metadata = {
  title: "Kanbananza",
  description:
    "A fun, Notion-style kanban todo board with drag-and-drop, time tracking, and reminders.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="h-dvh bg-neutral-50 text-neutral-900 antialiased dark:bg-neutral-950 dark:text-neutral-100">
        <Providers>
          <BananaBackground />
          {children}
        </Providers>
      </body>
    </html>
  );
}

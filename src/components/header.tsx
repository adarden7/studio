'use client';

import { Music4 } from 'lucide-react';

export function Header() {
  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="mx-auto flex max-w-7xl items-center gap-3 p-4">
        <div className="bg-primary/10 text-primary p-2 rounded-lg">
          <Music4 className="size-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Worship Insights Dashboard
        </h1>
      </div>
    </header>
  );
}

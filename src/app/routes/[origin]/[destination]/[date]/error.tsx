"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function RouteDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
      <Card className="max-w-md mx-auto text-center p-8">
        <RefreshCw className="mx-auto size-12 text-muted mb-4" />
        <h2 className="font-display text-xl font-black tracking-[-0.04em] text-foreground">
          Could not load route detail
        </h2>
        <p className="mt-2 text-sm text-muted">
          The sample fare context for this route is unavailable.
        </p>
        <div className="mt-6 flex gap-3 justify-center">
          <Button onClick={reset}>Try again</Button>
          <Link href="/">
            <Button variant="secondary">Go home</Button>
          </Link>
        </div>
      </Card>
    </main>
  );
}

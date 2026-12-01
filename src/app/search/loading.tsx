import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

export default function SearchLoading() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10">
      <LoadingSkeleton className="h-8 w-1/3 mb-8" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <LoadingSkeleton key={i} className="h-72" />
        ))}
      </div>
    </main>
  );
}

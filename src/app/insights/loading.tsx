import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

export default function InsightsLoading() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10">
      <LoadingSkeleton className="h-8 w-1/3 mb-8" />
      <LoadingSkeleton className="h-10 w-1/2 mb-4" />
      <LoadingSkeleton className="h-64 mb-6" />
      <LoadingSkeleton className="h-72 mb-6" />
      <LoadingSkeleton className="h-48" />
    </main>
  );
}

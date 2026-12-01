import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

export default function RouteDetailLoading() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10">
      <LoadingSkeleton className="h-8 w-1/3 mb-8" />
      <LoadingSkeleton className="h-10 w-1/2 mb-4" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <LoadingSkeleton className="h-64" />
          <LoadingSkeleton className="h-64" />
          <LoadingSkeleton className="h-64" />
        </div>
        <div className="space-y-6">
          <LoadingSkeleton className="h-48" />
          <LoadingSkeleton className="h-48" />
          <LoadingSkeleton className="h-48" />
        </div>
      </div>
    </main>
  );
}

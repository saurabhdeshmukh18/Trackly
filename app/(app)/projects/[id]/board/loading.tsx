import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex h-full gap-4 overflow-x-auto p-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex w-80 shrink-0 flex-col gap-2 rounded-lg bg-muted/40 p-2">
          <div className="flex items-center justify-between px-2 py-2">
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ))}
    </div>
  );
}

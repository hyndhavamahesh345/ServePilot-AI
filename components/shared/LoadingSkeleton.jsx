import { cn } from '@/lib/utils/cn';

export function Skeleton({ className }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-md bg-[#e9e7e0]',
        className
      )}
    />
  );
}

export function LoadingSkeleton({ rows = 5, cards = 4 }) {
  return (
    <div className="space-y-6">
      {cards > 0 && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: cards }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#111318]/10 bg-white p-5 space-y-3"
            >
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-28" />
            </div>
          ))}
        </div>
      )}
      <div className="rounded-xl border border-[#111318]/10 bg-white p-5 space-y-3">
        <Skeleton className="h-4 w-44 mb-4" />
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-center gap-4 py-2">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-1/5" />
            <Skeleton className="h-4 w-16 ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

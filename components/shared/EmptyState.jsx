import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export function EmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'There are no items matching your current view.',
  action,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-[#111318]/15 bg-[#FAF9F6] px-6 py-12 text-center',
        className
      )}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#111318]/10 bg-white text-[#575b66] mb-3">
        <Icon className="h-4 w-4" strokeWidth={1.5} />
      </div>
      <h3 className="text-sm font-semibold text-[#111318]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-[#787c87]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

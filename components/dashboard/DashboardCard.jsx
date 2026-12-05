import { cn } from '@/lib/utils/cn';

export function DashboardCard({
  title,
  value,
  subtitle,
  tone = 'default',
  className,
}) {
  const accentText = {
    default: 'text-[#111318]',
    warning: 'text-amber-700',
    danger: 'text-red-700',
    success: 'text-[#0F766E]',
  };

  return (
    <div
      className={cn(
        'rounded-xl border border-[#111318]/10 bg-white p-5 transition-colors hover:border-[#111318]/20',
        className
      )}
    >
      <p className="text-xs font-medium text-[#575b66]">{title}</p>
      <p
        className={cn(
          'mt-2 text-2xl font-semibold tracking-tight tabular-nums',
          accentText[tone] || accentText.default
        )}
      >
        {value}
      </p>
      {subtitle && <p className="mt-1.5 text-xs text-[#787c87]">{subtitle}</p>}
    </div>
  );
}

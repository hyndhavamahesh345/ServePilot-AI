import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export const Input = React.forwardRef(function Input(
  { className, type = 'text', ...props },
  ref
) {
  return (
    <input
      type={type}
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-lg border border-[#111318]/15 bg-white px-3 py-1.5 text-sm text-[#111318] transition-colors placeholder:text-[#787c87] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/25 focus-visible:border-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
});

export function Label({ className, ...props }) {
  return (
    <label
      className={cn('text-xs font-medium text-[#575b66] leading-none', className)}
      {...props}
    />
  );
}

export const Textarea = React.forwardRef(function Textarea(
  { className, ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-[80px] w-full rounded-lg border border-[#111318]/15 bg-white px-3 py-2 text-sm text-[#111318] transition-colors placeholder:text-[#787c87] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/25 focus-visible:border-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
});

export const Select = React.forwardRef(function Select(
  { className, children, ...props },
  ref
) {
  return (
    <select
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-lg border border-[#111318]/15 bg-white px-3 py-1.5 text-sm text-[#111318] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/25 focus-visible:border-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});

import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors tabular-nums',
  {
    variants: {
      variant: {
        default: 'border-[#0F766E]/25 bg-[#0F766E]/10 text-[#0F766E]',
        navy: 'border-[#111318] bg-[#111318] text-white',
        secondary: 'border-[#111318]/10 bg-[#FAF9F6] text-[#575b66]',
        success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        warning: 'border-amber-200 bg-amber-50 text-amber-800',
        destructive: 'border-red-200 bg-red-50 text-red-700',
        info: 'border-sky-200 bg-sky-50 text-sky-700',
        outline: 'border-[#111318]/20 bg-transparent text-[#111318]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export function Badge({ className, variant, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/35 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[#0F766E] text-white hover:bg-[#0d645d]',
        navy: 'bg-[#111318] text-white hover:bg-[#1f2430]',
        destructive: 'bg-red-600 text-white hover:bg-red-700',
        warning: 'bg-amber-600 text-white hover:bg-amber-700',
        outline: 'border border-[#111318]/15 bg-white text-[#111318] hover:bg-[#FAF9F6]',
        secondary: 'bg-[#f1f0ec] text-[#111318] hover:bg-[#e7e5df]',
        ghost: 'text-[#575b66] hover:bg-[#111318]/5 hover:text-[#111318]',
        link: 'text-[#0F766E] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-10 rounded-lg px-6',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export const Button = React.forwardRef(function Button(
  { className, variant, size, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
});

export { buttonVariants };

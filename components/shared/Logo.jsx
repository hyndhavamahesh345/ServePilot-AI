import { cn } from '@/lib/utils/cn';

/**
 * Minimal geometric ServePilot mark (flat glyph + wordmark).
 */
export function Logo({ variant = 'dark', className }) {
  const isLight = variant === 'light';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2.5"
          y="2.5"
          width="19"
          height="19"
          rx="5"
          stroke={isLight ? '#FFFFFF' : '#111318'}
          strokeWidth="1.75"
        />
        <path
          d="M7.5 14.5L10.5 11.5L13 14L16.5 9.5"
          stroke={isLight ? '#2dd4bf' : '#0F766E'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16.5" cy="9.5" r="1.5" fill={isLight ? '#2dd4bf' : '#0F766E'} />
      </svg>
      <span
        className={cn(
          'text-sm font-semibold tracking-tight leading-none',
          isLight ? 'text-white' : 'text-[#111318]'
        )}
      >
        ServePilot
      </span>
    </span>
  );
}

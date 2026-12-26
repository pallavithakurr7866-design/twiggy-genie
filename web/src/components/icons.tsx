import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/** Brand emblem: stacked geometric Dabba Signal tiffin tiers inside an architectural frame. */
export function DabbaMark({ className = 'h-9 w-9', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className} {...props}>
      <rect x="2" y="2" width="36" height="36" rx="10" fill="#16110E" />
      {/* Top carry arch */}
      <path
        d="M13 13 C13 8.8 27 8.8 27 13"
        stroke="#F2A71B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Three stacked colour-coded tiffin tiers */}
      <rect x="10.5" y="13" width="19" height="5.5" rx="2.2" fill="#F6F5F2" />
      <rect x="10.5" y="20" width="19" height="5.5" rx="2.2" fill="#F2A71B" />
      <rect x="10.5" y="27" width="19" height="5.5" rx="2.2" fill="#C13114" />
      {/* Signal dot */}
      <circle cx="20" cy="22.75" r="1.4" fill="#16110E" />
    </svg>
  );
}

/** Crisp FSSAI-inspired geometric diet emblem (veg dot, Jain diamond, eggetarian oval, non-veg triangle). */
export function DietSymbol({ diet, className = 'h-4 w-4' }: { diet: string; className?: string }) {
  if (diet === 'nonveg') {
    return (
      <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className={className}>
        <rect
          x="1.5"
          y="1.5"
          width="15"
          height="15"
          rx="3.5"
          fill="#F6F5F2"
          stroke="#C13114"
          strokeWidth="1.6"
        />
        <path d="M9 4.8L13.2 12.2H4.8L9 4.8Z" fill="#C13114" />
      </svg>
    );
  }
  if (diet === 'eggetarian') {
    return (
      <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className={className}>
        <rect
          x="1.5"
          y="1.5"
          width="15"
          height="15"
          rx="3.5"
          fill="#F6F5F2"
          stroke="#9E5E00"
          strokeWidth="1.6"
        />
        <ellipse cx="9" cy="9.2" rx="3.1" ry="4.1" fill="#B86E00" />
      </svg>
    );
  }
  if (diet === 'jain') {
    return (
      <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className={className}>
        <rect
          x="1.5"
          y="1.5"
          width="15"
          height="15"
          rx="3.5"
          fill="#F6F5F2"
          stroke="#16110E"
          strokeWidth="1.6"
        />
        <path
          d="M9 4.2L13.6 9L9 13.8L4.4 9L9 4.2Z"
          fill="#F2A71B"
          stroke="#16110E"
          strokeWidth="1.1"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className={className}>
      <rect
        x="1.5"
        y="1.5"
        width="15"
        height="15"
        rx="3.5"
        fill="#F6F5F2"
        stroke="#1C7C3E"
        strokeWidth="1.6"
      />
      <circle cx="9" cy="9" r="3.6" fill="#1C7C3E" />
    </svg>
  );
}

export function MicIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <rect x="9" y="3.5" width="6" height="10.5" rx="3" stroke="currentColor" strokeWidth="2" />
      <path
        d="M5.75 11.5C5.75 15 8.55 17.75 12 17.75C15.45 17.75 18.25 15 18.25 11.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M12 17.75V21M9 21H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function WaveformIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path d="M5 10V14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M9.5 6.5V17.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M14.5 4.5V19.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M19 9V15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function SendIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M5 12H19M13.5 6.5L19 12L13.5 17.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowDownIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M12 5V19M6.5 13.5L12 19L17.5 13.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlusIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path d="M12 6V18M6 12H18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function MinusIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path d="M6 12H18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function ShieldCheckIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M12 3L19.5 6V11.8C19.5 16.4 16.2 19.8 12 21C7.8 19.8 4.5 16.4 4.5 11.8V6L12 3Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M8.8 12.1L11 14.3L15.4 9.7"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SlidersIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path d="M4 7H20M4 17H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="9" cy="7" r="2.5" fill="currentColor" />
      <circle cx="15.5" cy="17" r="2.5" fill="currentColor" />
    </svg>
  );
}

export function SignOutIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M14.5 7.5V5.75C14.5 4.78 13.72 4 12.75 4H6.75C5.78 4 5 4.78 5 5.75V18.25C5 19.22 5.78 20 6.75 20H12.75C13.72 20 14.5 19.22 14.5 18.25V16.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M10.5 12H20M17 8.75L20.25 12L17 15.25"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RefreshIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M18.75 8.5A7.25 7.25 0 1 0 19.25 13.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M19 4.5V8.75H14.75"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MapPinIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M12 20.5C12 20.5 18 15.2 18 10.2C18 6.89 15.31 4.2 12 4.2C8.69 4.2 6 6.89 6 10.2C6 15.2 12 20.5 12 20.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10.2" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function ClockIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="2" />
      <path
        d="M12 7.8V12.2L15 13.9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronDownIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M7 10L12 15L17 10"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckIcon({ className = 'h-3.5 w-3.5', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M3.2 8.2L6.5 11.5L12.8 4.8"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AlertIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
      <path d="M12 8.2V12.6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="12" cy="16" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function LockLatchIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="3" stroke="currentColor" strokeWidth="2" />
      <path
        d="M8.5 10.5V7.5C8.5 5.57 10.07 4 12 4C13.93 4 15.5 5.57 15.5 7.5V10.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="12" cy="15.5" r="1.5" fill="currentColor" />
    </svg>
  );
}

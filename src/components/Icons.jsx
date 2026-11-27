// Simple line icons. Decorative: always aria-hidden; the button or text next to
// them carries the label.

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
};

export function BackIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" {...base}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

export function MinusIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" {...base}>
      <path d="M5 12h14" />
    </svg>
  );
}

export function PlusIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" {...base}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function CheckCircleIcon({ size = 64 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" {...base} strokeWidth={3}>
      <circle cx="32" cy="32" r="29" />
      <path d="M20 33l8 8 16-17" />
    </svg>
  );
}

export function FaceIdIcon({ size = 72 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" {...base} strokeWidth={3}>
      <path d="M6 22V14a8 8 0 0 1 8-8h8M50 6h8a8 8 0 0 1 8 8v8M66 50v8a8 8 0 0 1-8 8h-8M22 66h-8a8 8 0 0 1-8-8v-8" />
      <path d="M25 27v5M47 27v5M36 28v12h-3M27 48c5 4 13 4 18 0" />
    </svg>
  );
}

export function AppIcon() {
  // Clarium's app icon on the lock screen: the word mark's initial, no logo.
  return (
    <span className="app-icon" aria-hidden="true">
      C
    </span>
  );
}

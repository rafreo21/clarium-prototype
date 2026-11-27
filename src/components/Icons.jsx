import logoSrc from '../assets/clarium-logo-72.png';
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

// Clarium's logo: the app icon on notifications and the SMS, and next to the
// word mark in the header. A 72 px copy of src/assets/clarium-logo.png.
export function Logo({ size = 24, className = '' }) {
  return <img src={logoSrc} width={size} height={size} alt="" aria-hidden="true" className={`logo ${className}`} />;
}

export function AppIcon() {
  return <Logo size={24} className="app-icon" />;
}

export function CloseIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" {...base}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function SettingsIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" {...base}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}

export function CardIcon({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" {...base}>
      <rect x="6" y="13" width="44" height="30" rx="5" />
      <path d="M6 22h44M14 34h10" />
    </svg>
  );
}

export function LockIcon({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" {...base}>
      <rect x="12" y="24" width="32" height="22" rx="5" />
      <path d="M19 24v-6a9 9 0 0 1 18 0v6M28 33v5" />
    </svg>
  );
}

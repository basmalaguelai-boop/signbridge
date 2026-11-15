export default function SignBridgeMark({ className = "h-9 w-9" }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="9.5" fill="#2e1b12" stroke="#4a2e1e" strokeWidth="1.5" />
      <path d="M6.5 21.5c0-5.3 4.2-9.5 9.5-9.5s9.5 4.2 9.5 9.5" stroke="#c4572f" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M10.8 24c0-2.9 2.3-5.2 5.2-5.2s5.2 2.3 5.2 5.2" stroke="#d98a3a" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="16" cy="8.6" r="1.7" fill="#faf3e7" />
    </svg>
  );
}
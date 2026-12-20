export function KhmerFlag({ className = "" }) {
  return (
    <svg viewBox="0 0 30 20" aria-hidden="true" className={className}>
      <rect width="30" height="20" fill="#032ea1" />
      <rect y="5" width="30" height="10" fill="#e00025" />
      <g fill="#fff">
        <path d="M10.8 13.2h8.4v-.6h-.8V9.4l-1.2-1.1V6.8h-.9v1.3h-3.6V6.8h-.9v1.5l-1.2 1.1v3.2h-.8z" />
        <rect x="9.6" y="11.5" width=".9" height="1.7" />
        <rect x="19.5" y="11.5" width=".9" height="1.7" />
      </g>
    </svg>
  );
}

export function EnglishFlag({ className = "" }) {
  return (
    <svg viewBox="0 0 60 40" aria-hidden="true" className={className}>
      <rect width="60" height="40" fill="#012169" />
      <path d="M0 0l60 40M60 0L0 40" stroke="#fff" strokeWidth="8" />
      <path d="M0 0l60 40M60 0L0 40" stroke="#c8102e" strokeWidth="4" />
      <path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="13" />
      <path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="7" />
    </svg>
  );
}

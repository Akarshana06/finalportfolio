export function FiligreeFrame({ className = '' }) {
  return (
    <svg className={`filigree ${className}`} viewBox="0 0 400 560" fill="none" aria-hidden="true">
      <rect x="8" y="8" width="384" height="544" stroke="currentColor" strokeWidth="1.2" />
      <rect x="18" y="18" width="364" height="524" stroke="currentColor" strokeOpacity="0.45" />
      <path d="M28 70 Q28 28 70 28" stroke="currentColor" />
      <path d="M372 70 Q372 28 330 28" stroke="currentColor" />
      <path d="M28 490 Q28 532 70 532" stroke="currentColor" />
      <path d="M372 490 Q372 532 330 532" stroke="currentColor" />
      <path d="M40 40 l8-10 8 10z" stroke="currentColor" />
      <path d="M344 40 l8-10 8 10z" stroke="currentColor" />
      <circle cx="200" cy="28" r="3" fill="currentColor" />
      <circle cx="200" cy="532" r="3" fill="currentColor" />
    </svg>
  );
}

export function GoldRule() {
  return (
    <span className="gold-rule" aria-hidden="true">
      <i />
      <b />
      <i />
    </span>
  );
}

/** 0xArena logos. Both PNGs are transparent and meant for dark surfaces. */

export function Wordmark({ className = "h-6" }: { className?: string }) {
  return <img src="/brand/wordmark.png" alt="0xArena" className={`w-auto ${className}`} />;
}

/** Decorative: always shown next to the wordmark or a heading */
export function Emblem({ className = "h-9" }: { className?: string }) {
  return <img src="/brand/emblem.png" alt="" className={`w-auto ${className}`} />;
}

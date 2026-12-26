import { useId } from "react";
import {
  Binary, Bug, Cloud, Fingerprint, Globe, KeyRound, Radar, Shapes, Smartphone, Cpu,
  type LucideIcon,
} from "lucide-react";
import { Emblem } from "./Brand";

const CATEGORY_ICONS: [RegExp, LucideIcon][] = [
  [/web/, Globe],
  [/crypto/, KeyRound],
  [/pwn|binary|exploit/, Bug],
  [/rev/, Binary],
  [/forensic|stego/, Fingerprint],
  [/osint|recon/, Radar],
  [/mobile|android|ios/, Smartphone],
  [/cloud/, Cloud],
  [/hardware|iot/, Cpu],
];

/** Icon tile for a challenge category */
export function CategoryMark({ name, className = "w-10 h-10" }: { name?: string | null; className?: string }) {
  const key = (name ?? "").toLowerCase();
  const Icon = CATEGORY_ICONS.find(([match]) => match.test(key))?.[1] ?? Shapes;
  return (
    <span className={`mark-tile ${className}`} aria-hidden="true">
      <Icon className="w-1/2 h-1/2" strokeWidth={1.75} />
    </span>
  );
}

// Every pair is dark enough for the white initial
const PAIRS = [
  ["#a63dff", "#4a10a8"],
  ["#c2409f", "#5b1573"],
  ["#6a5cff", "#2b1c8c"],
  ["#b06a12", "#5a1f52"],
  ["#d0436a", "#5c1450"],
  ["#4a74e8", "#3a1a92"],
];

/** Monogram for a team or player; the same name always gets the same colours */
export function NameMark({ name, className = "w-10 h-10" }: { name?: string | null; className?: string }) {
  const id = useId();
  const text = (name ?? "").trim();
  let hash = 0;
  for (const ch of text) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  const [from, to] = PAIRS[hash % PAIRS.length];
  return (
    <svg viewBox="0 0 60 60" className={`flex-shrink-0 rounded-[28%] ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="60" height="60" fill={`url(#${id})`} />
      <text
        x="30" y="40" textAnchor="middle" fill="#fff" fontSize="28" fontWeight="700"
        style={{ fontStretch: "120%" }}
      >
        {([...text][0] ?? "?").toUpperCase()}
      </text>
    </svg>
  );
}

/** Shared loading state */
export function Loader({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-5" role="status">
      <div className="breathe"><Emblem className="h-16" /></div>
      <p className="text-muted">{label}</p>
    </div>
  );
}

import { useState, type ReactNode } from "react";
import { PHASE_LABEL } from "../lib/data";
import { resolveMedia } from "../lib/format";

/** The Arrowpad mark: an arrow whose shaft is a bonding curve, leaving the
 * pad it launched from. Ink with a brand-coloured head; reads at 16px. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="logo-mark">
      <path className="logo-pad" d="M4 27.5H14" />
      <path className="logo-shaft" d="M7 23.5C15.5 23.5 21 18.5 24.6 9.2" />
      <path className="logo-head" d="M19.7 11.4L24.9 8.4L26.9 14" />
    </svg>
  );
}

export function Wordmark() {
  return <span className="wordmark">arrowpad</span>;
}

/** Flat tile colours for tokens without an image: quiet, earthy, printed-ink tones. */
const TONES = ["#3d5a4f", "#8a4b32", "#5b5470", "#6b6a3a", "#3f5670", "#7a4552", "#4f6340", "#85663a", "#4a4f63", "#6e5a4b"];

export function toneFor(symbol: string): string {
  let hash = 0;
  for (let i = 0; i < symbol.length; i++) hash = (hash * 31 + symbol.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

export function TokenAvatar({ logo, symbol, size = 40, rounded = 10 }: { logo?: string; symbol: string; size?: number; rounded?: number }) {
  const [failed, setFailed] = useState(false);
  const src = resolveMedia(logo);
  if (src && !failed) {
    return (
      <img
        className="avatar"
        src={src}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size, borderRadius: rounded }}
        onError={() => setFailed(true)}
        loading="lazy"
      />
    );
  }
  return (
    <span
      className="avatar avatar-fallback"
      style={{ width: size, height: size, borderRadius: rounded, background: toneFor(symbol), fontSize: Math.max(10, size * 0.32) }}
      aria-hidden
    >
      {symbol.slice(0, 3).toUpperCase() || "?"}
    </span>
  );
}

export function PhaseBadge({ phase }: { phase: number }) {
  const tone = phase === 0 ? "green" : phase === 2 ? "blue" : phase === 1 ? "amber" : "red";
  return <span className={`badge badge-${tone}`}>{PHASE_LABEL[phase] ?? "Unknown"}</span>;
}

export function Change({ bps }: { bps: number }) {
  const up = bps >= 0;
  const text = bps >= 100_000 ? `${(bps / 10_000 + 1).toFixed(1)}×` : `${Math.abs(bps / 100).toFixed(Math.abs(bps) >= 10_000 ? 0 : 1)}%`;
  return (
    <span className={`change ${up ? "up" : "down"}`}>
      <span className="change-arrow" aria-hidden>
        {up ? "+" : "−"}
      </span>
      {text}
    </span>
  );
}

export function Progress({ bps, label, thin = false }: { bps: number; label?: string; thin?: boolean }) {
  const pct = Math.min(100, Math.max(0, bps / 100));
  return (
    <div
      className={`progress ${thin ? "thin" : ""}`}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Progress"}
    >
      <div className="progress-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="stat">
      <span className="label">{label}</span>
      <span className="stat-value">{value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </div>
  );
}

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost btn-xs"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard unavailable */
        }
      }}
    >
      {copied ? "Copied" : label}
    </button>
  );
}

export function Skeleton({ height = 16, width = "100%", radius = 8 }: { height?: number | string; width?: number | string; radius?: number }) {
  return <span className="skeleton" style={{ height, width, borderRadius: radius }} aria-hidden />;
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function InfoDot({ title }: { title: string }) {
  return (
    <span className="info-dot" title={title} aria-label={title}>
      i
    </span>
  );
}

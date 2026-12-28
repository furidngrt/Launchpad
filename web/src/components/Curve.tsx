import type { ReactNode } from "react";

/**
 * A drawing of a launch's bonding curve: price rises slowly at first and
 * steeply near the end, the way a constant-product curve with virtual reserves
 * does. The part already sold is filled; the dot marks where the launch is now
 * and the small square at the end is the locked pool it graduates into.
 *
 * The shape is illustrative. Only the position of the dot comes from data.
 */

const STEEPNESS = 0.8;
const SAMPLES = 64;

function shape(x: number): number {
  const f = (t: number) => 1 / (1 - STEEPNESS * t) ** 2;
  return (f(x) - f(0)) / (f(1) - f(0));
}

type Variant = "card" | "panel" | "hero" | "wide";

const GEOMETRY: Record<Variant, { w: number; h: number; pad: [number, number, number, number]; stroke: number; dot: number }> = {
  // pad: top, right, bottom, left
  card: { w: 240, h: 52, pad: [6, 8, 4, 2], stroke: 1.5, dot: 3 },
  panel: { w: 320, h: 120, pad: [14, 14, 10, 4], stroke: 1.75, dot: 4 },
  hero: { w: 560, h: 250, pad: [26, 24, 18, 4], stroke: 2, dot: 5 },
  wide: { w: 1080, h: 280, pad: [36, 24, 20, 4], stroke: 2.5, dot: 6 },
};

export function CurveFigure({
  progress,
  listed = false,
  variant = "card",
  children,
}: {
  /** Share of the curve already sold, from 0 to 1. */
  progress: number;
  listed?: boolean;
  variant?: Variant;
  /** Labels laid over the drawing, positioned by the caller with the helpers below. */
  children?: (at: (x: number) => { left: string; top: string }) => ReactNode;
}) {
  const g = GEOMETRY[variant];
  const [pt, pr, pb, pl] = g.pad;
  const p = listed ? 1 : Math.min(1, Math.max(0, progress));
  const px = (x: number) => pl + x * (g.w - pl - pr);
  const py = (x: number) => g.h - pb - shape(x) * (g.h - pt - pb);
  const base = g.h - pb;

  const points = (from: number, to: number) => {
    const out: string[] = [];
    const steps = Math.max(2, Math.round(SAMPLES * (to - from)));
    for (let i = 0; i <= steps; i++) {
      const x = from + ((to - from) * i) / steps;
      out.push(`${px(x).toFixed(2)},${py(x).toFixed(2)}`);
    }
    return out;
  };

  const sold = p > 0 ? points(0, p) : [];
  const rest = p < 1 ? points(p, 1) : [];
  const area = p > 0 ? `M${px(0)},${base} L${sold.join(" L")} L${px(p).toFixed(2)},${base} Z` : "";
  const at = (x: number) => ({ left: `${(px(x) / g.w) * 100}%`, top: `${(py(x) / g.h) * 100}%` });
  const endX = px(1);
  const endY = py(1);

  return (
    <div className={`curve curve-${variant} ${listed ? "curve-listed" : ""}`}>
      <svg viewBox={`0 0 ${g.w} ${g.h}`} role="img" aria-label={listed ? "Curve complete, trading in the locked pool" : `Curve ${Math.round(p * 100)}% sold`}>
        {variant !== "card" && (
          <g className="curve-grid">
            {[0.25, 0.5, 0.75].map((t) => (
              <line key={t} x1={pl} x2={g.w - pr} y1={base - t * (base - pt)} y2={base - t * (base - pt)} />
            ))}
          </g>
        )}
        <line className="curve-base" x1={pl} x2={g.w - pr} y1={base} y2={base} />
        {area && <path className="curve-area" d={area} />}
        {rest.length > 1 && <polyline className="curve-rest" points={rest.join(" ")} vectorEffect="non-scaling-stroke" strokeWidth={g.stroke} />}
        {sold.length > 1 && <polyline className="curve-line" points={sold.join(" ")} strokeWidth={g.stroke} />}
        {p > 0 && p < 1 && <line className="curve-drop" x1={px(p)} x2={px(p)} y1={py(p)} y2={base} />}
        <rect className="curve-end" x={endX - g.dot - 1} y={endY - g.dot - 1} width={(g.dot + 1) * 2} height={(g.dot + 1) * 2} rx={2} />
        {!listed && p < 1 && (
          <g className="curve-now">
            <circle className="curve-halo" cx={px(p)} cy={py(p)} r={g.dot * 2.4} />
            <circle className="curve-dot" cx={px(p)} cy={py(p)} r={g.dot} />
          </g>
        )}
      </svg>
      {children && <div className="curve-labels">{children(at)}</div>}
    </div>
  );
}

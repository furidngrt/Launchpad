import { Link } from "react-router-dom";

import { PHASE, type LaunchSummary } from "../lib/data";
import { formatAge, formatEth, formatPercent, formatPrice, shortAddress } from "../lib/format";
import { CurveFigure } from "./Curve";
import { Change, PhaseBadge, Progress, TokenAvatar } from "./ui";

const progressOf = (launch: LaunchSummary) => launch.progressBps / 10_000;

/** Card for the grid view: identity, valuation, and where it sits on its curve. */
export function LaunchCard({ launch, createdAt }: { launch: LaunchSummary; createdAt?: number }) {
  const listed = launch.record.phase === PHASE.Listed;
  return (
    <Link to={`/token/${launch.address}`} className="lcard">
      <div className="lcard-head">
        <TokenAvatar logo={launch.logo} symbol={launch.symbol} size={40} rounded={11} />
        <div className="lcard-names">
          <span className="lcard-name truncate">{launch.name}</span>
          <span className="lcard-sub">
            <span>${launch.symbol}</span>
            {createdAt !== undefined && <span>{formatAge(createdAt)}</span>}
          </span>
        </div>
        <PhaseBadge phase={launch.record.phase} />
      </div>

      <div className="lcard-figures">
        <div>
          <span className="label">Market cap</span>
          <span className="lcard-mcap figure">
            {formatEth(launch.marketCap, 4)}
            <span className="unit">ETH</span>
          </span>
        </div>
        <Change bps={launch.changeBps} />
      </div>

      <div className="lcard-curve">
        <CurveFigure progress={progressOf(launch)} listed={listed} variant="card" />
        <div className="lcard-curve-meta">
          <span>{listed ? "Liquidity locked" : "Bonding curve"}</span>
          <span className="figure">{listed ? "Pool" : formatPercent(launch.progressBps, 0)}</span>
        </div>
      </div>
    </Link>
  );
}

/** The most valuable live launch, drawn on its curve in the hero band. */
export function SpotlightCard({ launch, createdAt }: { launch: LaunchSummary; createdAt?: number }) {
  const listed = launch.record.phase === PHASE.Listed;
  const p = progressOf(launch);
  return (
    <Link to={`/token/${launch.address}`} className="spotlight">
      <div className="spotlight-head">
        <TokenAvatar logo={launch.logo} symbol={launch.symbol} size={44} rounded={12} />
        <div className="spotlight-names">
          <span className="spotlight-tag">Spotlight</span>
          <span className="spotlight-name truncate">{launch.name}</span>
        </div>
        <div className="spotlight-change">
          <Change bps={launch.changeBps} />
          <span>since launch</span>
        </div>
      </div>

      <CurveFigure progress={p} listed={listed} variant="hero">
        {(at) => (
          <>
            <span className="curve-label curve-label-start" style={at(0)}>
              Opens
            </span>
            {!listed && p > 0.04 && p < 0.9 && (
              <span className="curve-label curve-label-now" style={at(p)}>
                {formatPercent(launch.progressBps, 0)} sold
              </span>
            )}
            <span className="curve-label curve-label-end" style={at(1)}>
              {listed ? "Graduated · locked pool" : `Graduates at ${formatEth(launch.record.graduationTarget, 2)} ETH`}
            </span>
          </>
        )}
      </CurveFigure>

      <div className="spotlight-stats">
        <div>
          <span className="label">Market cap</span>
          <span className="figure">{formatEth(launch.marketCap, 4)} ETH</span>
        </div>
        <div>
          <span className="label">Price</span>
          <span className="figure">{formatPrice(launch.priceWad)}</span>
        </div>
        <div>
          <span className="label">{listed ? "Creator" : "Raised"}</span>
          <span className="figure">{listed ? shortAddress(launch.record.creator) : `${formatEth(launch.raised, 4)} ETH`}</span>
        </div>
      </div>

      <span className="spotlight-cta">
        <span>
          Trade ${launch.symbol}
          {createdAt !== undefined && <span className="spotlight-age"> · launched {formatAge(createdAt)} ago</span>}
        </span>
        <span className="spotlight-arrow" aria-hidden>
          →
        </span>
      </span>
    </Link>
  );
}

/** Row for the table view. */
export function LaunchRow({ launch, createdAt, rank }: { launch: LaunchSummary; createdAt?: number; rank: number }) {
  return (
    <Link to={`/token/${launch.address}`} className="row">
      <span className="row-rank">{rank}</span>
      <span className="row-token">
        <TokenAvatar logo={launch.logo} symbol={launch.symbol} size={32} rounded={9} />
        <span className="row-names">
          <span className="truncate">{launch.name}</span>
          <span className="muted small">${launch.symbol}</span>
        </span>
      </span>
      <span className="row-num figure">{formatPrice(launch.priceWad)}</span>
      <span className="row-num">
        <Change bps={launch.changeBps} />
      </span>
      <span className="row-num figure">{formatEth(launch.marketCap, 3)}</span>
      <span className="row-num row-progress">
        {launch.record.phase === PHASE.Listed ? (
          <span className="badge badge-blue">Pool</span>
        ) : (
          <>
            <Progress bps={launch.progressBps} thin />
            <span className="figure small">{formatPercent(launch.progressBps, 0)}</span>
          </>
        )}
      </span>
      <span className="row-num muted small hide-sm">{formatAge(createdAt)}</span>
    </Link>
  );
}

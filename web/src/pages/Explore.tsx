import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { LaunchCard, LaunchRow, SpotlightCard } from "../components/LaunchCard";
import { CurveFigure } from "../components/Curve";
import { EmptyState, Skeleton } from "../components/ui";
import { ICONS, Icon } from "../components/Header";
import { chain } from "../config/wagmi";
import { PHASE, useLaunchTimes, useLaunches, type LaunchSummary } from "../lib/data";
import { formatEth } from "../lib/format";

type Tab = "top" | "new" | "near" | "graduated";
type View = "grid" | "list";

const TABS: { id: Tab; label: string }[] = [
  { id: "top", label: "Top" },
  { id: "new", label: "Newest" },
  { id: "near", label: "Near graduation" },
  { id: "graduated", label: "Graduated" },
];

function readView(): View {
  try {
    return localStorage.getItem("view") === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

export function Explore() {
  const { data, isLoading, isError, refetch } = useLaunches(100);
  const { data: times } = useLaunchTimes();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>("top");
  const [view, setView] = useState<View>(readView);
  const query = (params.get("q") ?? "").trim().toLowerCase();

  const created = (l: LaunchSummary) => times?.get(l.address.toLowerCase());

  const all = useMemo(() => {
    const list = data?.launches ?? [];
    if (!query) return list;
    return list.filter((l) => l.name.toLowerCase().includes(query) || l.symbol.toLowerCase().includes(query) || l.address.toLowerCase() === query);
  }, [data, query]);

  const spotlight = useMemo(() => {
    const list = data?.launches ?? [];
    // Prefer the most valuable launch still on its curve, where there is
    // something left to watch; fall back to the most valuable overall.
    const live = list.filter((l) => l.record.phase === PHASE.Curve).sort(byMarketCap);
    return live[0] ?? [...list].sort(byMarketCap)[0];
  }, [data]);

  const stats = useMemo(() => {
    const list = data?.launches ?? [];
    return {
      total: data?.count ?? 0,
      live: list.filter((l) => l.record.phase === PHASE.Curve).length,
      graduated: list.filter((l) => l.record.phase === PHASE.Listed).length,
      raised: list.reduce((sum, l) => sum + l.raised, 0n),
    };
  }, [data]);

  const shown = useMemo(() => {
    const list = [...all];
    if (tab === "top") return list.sort(byMarketCap);
    if (tab === "new") return list.sort((a, b) => b.index - a.index);
    if (tab === "near") return list.filter((l) => l.record.phase === PHASE.Curve).sort((a, b) => b.progressBps - a.progressBps);
    return list.filter((l) => l.record.phase === PHASE.Listed).sort(byMarketCap);
  }, [all, tab]);

  const changeView = (next: View) => {
    setView(next);
    try {
      localStorage.setItem("view", next);
    } catch {
      /* storage unavailable */
    }
  };

  return (
    <div className="explore">
      {!query && (
        <>
          <section className="container hero">
            <Link to="/how-it-works" className="hero-chip">
              <span className="hero-chip-tag">
                <span className="status-dot live" aria-hidden />
                Live
              </span>
              <span>Fair launches on {chain.name}</span>
              <Icon d={ICONS.arrow} size={13} />
            </Link>
            <h1 className="display">
              Launch on a curve.
              <span className="soft"> Graduate into liquidity that never leaves.</span>
            </h1>
            <p className="lede">
              Every token starts with its whole supply on a bonding curve. When the curve fills, it moves into a pool whose liquidity is locked for good.
            </p>
            <div className="hero-actions">
              <Link to="/create" className="btn btn-primary btn-lg">
                Launch a token
              </Link>
              <Link to="/how-it-works" className="btn btn-soft btn-lg">
                How it works
                <Icon d={ICONS.arrow} size={14} />
              </Link>
            </div>
            <ul className="hero-facts" aria-label="Guarantees">
              <li>Fixed supply</li>
              <li>No owner keys</li>
              <li>Fees in ETH</li>
              <li>Liquidity locked forever</li>
            </ul>
          </section>

          <section className="container showcase">
            <div className="showcase-frame">
              {isLoading ? (
                <div className="spotlight spotlight-loading">
                  <Skeleton height={40} width="55%" radius={10} />
                  <Skeleton height={180} radius={12} />
                  <Skeleton height={36} radius={10} />
                </div>
              ) : spotlight ? (
                <SpotlightCard launch={spotlight} createdAt={created(spotlight)} />
              ) : (
                <div className="spotlight spotlight-empty">
                  <span className="spotlight-tag">Spotlight</span>
                  <CurveFigure progress={0.62} variant="hero" />
                  <p>The first launch on this network will appear here.</p>
                  <Link to="/create" className="btn btn-primary btn-sm">
                    Be the first
                  </Link>
                </div>
              )}
            </div>

            <dl className="stats">
              <div>
                <dt>Launches</dt>
                <dd>{isLoading ? "—" : stats.total}</dd>
              </div>
              <div>
                <dt>On the curve</dt>
                <dd>{isLoading ? "—" : stats.live}</dd>
              </div>
              <div>
                <dt>Graduated</dt>
                <dd>{isLoading ? "—" : stats.graduated}</dd>
              </div>
              <div>
                <dt>Raised in total</dt>
                <dd>
                  {isLoading ? "—" : formatEth(stats.raised, 4)}
                  {!isLoading && <span className="unit">ETH</span>}
                </dd>
              </div>
            </dl>
          </section>
        </>
      )}

      <section className={`container section ${query ? "" : "section-ruled"}`}>
        <div className="block-head">
          <div>
            <h2>
              {query ? `Results for “${params.get("q")}”` : "Launches."}
              {!query && <span className="soft">Live from the chain.</span>}
              {data && <span className="count-chip">{data.count}</span>}
            </h2>
            <p className="block-sub">{query ? "Matching names, symbols and addresses." : "Every token created on Arrowpad, newest trades first in."}</p>
          </div>
        </div>

        <div className="toolbar">
          <div className="pills" role="tablist" aria-label="Sort and filter">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} className={`pill ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="view-toggle" role="group" aria-label="View">
            <button className={view === "grid" ? "active" : ""} onClick={() => changeView("grid")} aria-pressed={view === "grid"}>
              Cards
            </button>
            <button className={view === "list" ? "active" : ""} onClick={() => changeView("list")} aria-pressed={view === "list"}>
              Table
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="cards">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="lcard">
                <div className="lcard-stage">
                  <Skeleton height={22} width="40%" radius={999} />
                  <Skeleton height={30} width="60%" />
                  <Skeleton height={52} radius={10} />
                </div>
                <div className="lcard-foot">
                  <Skeleton height={30} width={30} radius={9} />
                  <div className="lcard-names">
                    <Skeleton width="70%" height={12} />
                    <Skeleton width="40%" height={10} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load launches"
            action={
              <button className="btn btn-secondary btn-sm" onClick={() => refetch()}>
                Retry
              </button>
            }
          >
            The network did not answer. This is usually temporary.
          </EmptyState>
        ) : shown.length === 0 ? (
          <EmptyState
            title={query ? "Nothing matches that search" : tab === "graduated" ? "Nothing has graduated yet" : "No launches here yet"}
            action={
              !query && (
                <Link to="/create" className="btn btn-primary btn-sm">
                  Launch a token
                </Link>
              )
            }
          >
            {query ? "Try a name, a symbol, or paste the full token address." : "Launches appear here the moment they are created."}
          </EmptyState>
        ) : view === "grid" ? (
          <div className="cards">
            {shown.map((launch) => (
              <LaunchCard key={launch.address} launch={launch} createdAt={created(launch)} />
            ))}
          </div>
        ) : (
          <div className="rows">
            <div className="row row-head" aria-hidden>
              <span className="row-rank">#</span>
              <span>Token</span>
              <span className="row-num">Price</span>
              <span className="row-num">Since launch</span>
              <span className="row-num">Mkt cap</span>
              <span className="row-num">Curve</span>
              <span className="row-num hide-sm">Age</span>
            </div>
            {shown.map((launch, i) => (
              <LaunchRow key={launch.address} launch={launch} createdAt={created(launch)} rank={i + 1} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function byMarketCap(a: LaunchSummary, b: LaunchSummary) {
  return b.marketCap > a.marketCap ? 1 : b.marketCap < a.marketCap ? -1 : 0;
}

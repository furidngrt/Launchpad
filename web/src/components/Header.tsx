import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import { chain } from "../config/wagmi";
import { deployment } from "../generated/contracts";
import { useBlockNumber } from "../lib/data";
import { ConnectButton } from "./ConnectButton";
import { Logo } from "./ui";

/* ------------------------------------------------------------------ theme */

type Theme = "light" | "dark";

const themeListeners = new Set<() => void>();

function readTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function setTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", theme === "dark" ? "#0f0f0e" : "#f7f6f2");
  try {
    localStorage.setItem("theme", theme);
  } catch {
    /* storage unavailable */
  }
  themeListeners.forEach((listener) => listener());
}

function useTheme(): Theme {
  return useSyncExternalStore(
    (listener) => {
      themeListeners.add(listener);
      return () => themeListeners.delete(listener);
    },
    readTheme,
    () => "light",
  );
}

function ThemeSwitch() {
  const theme = useTheme();
  return (
    <div className="theme-switch" role="group" aria-label="Theme">
      <button className={theme === "light" ? "active" : ""} onClick={() => setTheme("light")} aria-pressed={theme === "light"}>
        Light
      </button>
      <button className={theme === "dark" ? "active" : ""} onClick={() => setTheme("dark")} aria-pressed={theme === "dark"}>
        Dark
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ icons */

function Icon({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden className="icon">
      <path d={d} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const ICONS = {
  tokens: "M4 19.5h16M6.5 16V11M11 16V6.5M15.5 16v-3.5M20 16V8.5",
  portfolio: "M4 8.5h16v10a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-10ZM8.5 8.5V6A1.5 1.5 0 0 1 10 4.5h4A1.5 1.5 0 0 1 15.5 6v2.5M4 13h16",
  guide: "M5 4.5h10.5L19 8v11.5H5v-15ZM15 4.5V8.5h4M8.5 12.5h7M8.5 16h5",
  launch: "M12 5v14M5 12h14",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM20 20l-4.5-4.5",
  menu: "M4 7.5h16M4 12h16M4 16.5h16",
  close: "M6 6l12 12M18 6 6 18",
  external: "M14 5h5v5M19 5l-8 8M17 13.5V19H5V7h5.5",
};

/* ------------------------------------------------------------------ search */

function SearchBox({ autoFocus = false, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue(params.get("q") ?? "");
  }, [params]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key === "/" && !/input|textarea|select/i.test(target.tagName)) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = value.trim();
        if (/^0x[0-9a-fA-F]{40}$/.test(q)) navigate(`/token/${q}`);
        else navigate(q ? `/?q=${encodeURIComponent(q)}` : "/");
        input.current?.blur();
        onDone?.();
      }}
    >
      <Icon d={ICONS.search} size={15} />
      <input
        ref={input}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search name, symbol or address"
        aria-label="Search tokens"
      />
      <kbd>/</kbd>
    </form>
  );
}

/* ------------------------------------------------------------------ shared */

function NavItem({ to, icon, children, end = false }: { to: string; icon: string; children: ReactNode; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
      <Icon d={icon} />
      <span>{children}</span>
    </NavLink>
  );
}

function NetworkStatus() {
  const { data: block } = useBlockNumber();
  return (
    <div className="network">
      <div className="network-row">
        <span className={`status-dot ${block ? "live" : ""}`} aria-hidden />
        <span>{chain.name}</span>
        <span className="network-block mono">{block ? `#${block.toLocaleString("en-US")}` : "connecting…"}</span>
      </div>
      <a className="network-link" href={`${deployment.explorer}/address/${deployment.contracts.LaunchFactory}#code`} target="_blank" rel="noreferrer">
        Verified contracts
        <Icon d={ICONS.external} size={13} />
      </a>
    </div>
  );
}

function pageTitle(pathname: string): string {
  if (pathname.startsWith("/token/")) return "Token";
  if (pathname.startsWith("/create")) return "Create";
  if (pathname.startsWith("/portfolio")) return "Portfolio";
  if (pathname.startsWith("/how-it-works")) return "How it works";
  return "Tokens";
}

/* ------------------------------------------------------------------ sidebar */

/** Desktop navigation rail. Hidden below the tablet breakpoint, where the top
 * bar takes over with a menu sheet. */
export function Sidebar() {
  return (
    <aside className="sidebar" aria-label="Site">
      <Link to="/" className="brand" aria-label="Launchpad home">
        <Logo size={28} />
        <span className="brand-name">Launchpad</span>
      </Link>

      <p className="sidebar-intro">Fair token launches on a bonding curve, graduating into liquidity that stays locked.</p>

      <nav className="side-nav" aria-label="Main">
        <span className="side-heading">Browse</span>
        <NavItem to="/" end icon={ICONS.tokens}>
          Tokens
        </NavItem>
        <NavItem to="/portfolio" icon={ICONS.portfolio}>
          Portfolio
        </NavItem>
        <NavItem to="/how-it-works" icon={ICONS.guide}>
          How it works
        </NavItem>

        <span className="side-heading">Create</span>
        <NavItem to="/create" icon={ICONS.launch}>
          Launch a token
        </NavItem>
      </nav>

      <div className="sidebar-foot">
        <NetworkStatus />
        <ThemeSwitch />
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ top bar */

export function Header() {
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    setSearching(false);
  }, [location.pathname, location.search]);

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          <Link to="/" className="brand only-mobile" aria-label="Launchpad home">
            <Logo size={26} />
            <span className="brand-name">Launchpad</span>
          </Link>
          <span className="topbar-title only-desktop">{pageTitle(location.pathname)}</span>
        </div>

        <div className="topbar-search">
          <SearchBox />
        </div>

        <div className="topbar-actions">
          <button className="icon-button only-mobile" onClick={() => setSearching((v) => !v)} aria-label="Search">
            <Icon d={ICONS.search} size={17} />
          </button>
          <Link to="/create" className="btn btn-secondary btn-sm only-desktop">
            Launch a token
          </Link>
          <ConnectButton compact />
          <button className="icon-button only-mobile" onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open}>
            <Icon d={open ? ICONS.close : ICONS.menu} size={17} />
          </button>
        </div>
      </div>

      {searching && (
        <div className="mobile-search only-mobile">
          <SearchBox autoFocus onDone={() => setSearching(false)} />
        </div>
      )}

      {open && (
        <div className="mobile-sheet only-mobile">
          <nav className="side-nav" aria-label="Main">
            <NavItem to="/" end icon={ICONS.tokens}>
              Tokens
            </NavItem>
            <NavItem to="/portfolio" icon={ICONS.portfolio}>
              Portfolio
            </NavItem>
            <NavItem to="/how-it-works" icon={ICONS.guide}>
              How it works
            </NavItem>
          </nav>
          <Link to="/create" className="btn btn-primary btn-block">
            Launch a token
          </Link>
          <div className="sheet-foot">
            <NetworkStatus />
            <ThemeSwitch />
          </div>
        </div>
      )}
    </header>
  );
}

/* ------------------------------------------------------------------ footer */

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <p className="footer-legal">
          Unaudited software on a test network. Launch tokens are volatile and can lose all their value. Names and symbols are not verified; the token address
          is the only identifier that cannot be copied.
        </p>
        <div className="footer-links">
          <Link to="/how-it-works">How it works</Link>
          <a href={`${deployment.explorer}/address/${deployment.contracts.LaunchFactory}#code`} target="_blank" rel="noreferrer">
            Contracts
          </a>
          <span className="muted">Charts by TradingView Lightweight Charts</span>
        </div>
      </div>
    </footer>
  );
}

import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

export const EMAIL = "majd.skhalife@gmail.com";
export const LINKEDIN = "https://www.linkedin.com/in/majd-khalife/";
export const GITHUB = "https://github.com/majdkhalife";

const nav = [
  { label: "Projects", to: "/#projects" },
  { label: "Health", to: "/#health" },
  { label: "Fuel", to: "/fuel" },
  { label: "About", to: "/#about" },
  { label: "Contact", to: "/#contact" },
];

/** Scrolls to #hash after navigation, or to the top on a new page. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <ScrollManager />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>
      <header className="relative z-40 md:sticky md:top-0 border-b border-line bg-paper/90 backdrop-blur">
        <nav className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-4 md:px-8">
          <Link to="/" className="font-mono text-[15px] font-medium text-ink">
            majd_khalife/lab
          </Link>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[15px]">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} className="py-2 text-ink-2 hover:text-accent">
                {n.label}
              </Link>
            ))}
            <a href={GITHUB} className="py-2 text-ink-2 hover:text-accent">
              GitHub ↗
            </a>
          </div>
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-[1200px] px-6 md:px-8">
        {children}
      </main>
      <footer className="mx-auto max-w-[1200px] px-6 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-6 border-t border-ink py-10">
          <span className="font-mono text-[13px] text-muted">© {new Date().getFullYear()} Majd Khalife · Montréal</span>
          <div className="flex flex-wrap gap-6 font-mono text-[14px]">
            <a href={`mailto:${EMAIL}`} className="text-accent hover:text-accent-ink">Email</a>
            <a href={LINKEDIN} className="text-accent hover:text-accent-ink">LinkedIn ↗</a>
            <a href={GITHUB} className="text-accent hover:text-accent-ink">GitHub ↗</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

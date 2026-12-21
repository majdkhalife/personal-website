import { Link } from "react-router-dom";

export const NotFound = () => (
  <section className="flex flex-col items-start gap-5 py-32">
    <span className="font-mono text-[13px] text-muted">404</span>
    <h1 className="font-display text-[44px] font-semibold leading-tight">That page doesn't exist.</h1>
    <Link
      to="/"
      className="inline-flex min-h-11 items-center bg-accent px-5 text-[15px] font-semibold text-white hover:bg-accent-ink"
    >
      Back to the lab
    </Link>
  </section>
);

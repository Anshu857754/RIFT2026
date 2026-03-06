import Link from "next/link";
import { PropsWithChildren } from "react";
import { APP_ID } from "@/lib/algorand";
import WalletButton from "@/components/WalletButton";
import { useTheme } from "@/lib/theme-context";

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isNight = theme === "night";

  return (
    <button
      onClick={toggleTheme}
      aria-label={`Switch to ${isNight ? "day" : "night"} mode`}
      className="focus-ring soft-float rounded-xl border border-slate-500/45 bg-slate-900/45 px-3 py-2 text-xs font-semibold text-slate-100 md:text-sm"
    >
      <span className="flex items-center gap-2">
        {isNight ? "Night" : "Day"}
        <span aria-hidden>{isNight ? "Moon" : "Sun"}</span>
      </span>
    </button>
  );
}

export default function Layout({ children }: PropsWithChildren) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-700/50 bg-slate-950/45 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-5">
          <Link href="/" className="focus-ring text-lg font-semibold tracking-wide text-cyan-200 md:text-xl">
            TrustChain
          </Link>
          <nav className="order-3 flex w-full items-center gap-4 overflow-x-auto whitespace-nowrap pt-1 text-sm text-slate-200 md:order-none md:w-auto md:gap-6 md:pt-0">
            <Link href="/" className="focus-ring rounded-md px-2 py-1 transition hover:text-cyan-300">
              Home
            </Link>
            <Link href="/dashboard" className="focus-ring rounded-md px-2 py-1 transition hover:text-cyan-300">
              Dashboard
            </Link>
            <Link href="/issue" className="focus-ring rounded-md px-2 py-1 transition hover:text-cyan-300">
              Issue Credential
            </Link>
            <Link href="/verify" className="focus-ring rounded-md px-2 py-1 transition hover:text-cyan-300">
              Verify
            </Link>
          </nav>
          <div className="flex items-center gap-2 md:gap-3">
            <ThemeToggle />
            <span className="hidden rounded-lg border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs text-violet-100 md:block">
              App ID: {APP_ID || "Not Set"}
            </span>
            <WalletButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 md:px-5 md:py-10">{children}</main>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/print", label: "1. Print Sheets" },
  { href: "/scan", label: "2. Scan Car" },
  { href: "/showcase", label: "3. Road Showcase" },
];

export function SiteNav() {
  const pathname = usePathname() || "/";

  return (
    <nav
      className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 py-3 px-4"
      aria-label="Main navigation"
    >
      <Link
        href="/"
        className="font-display text-xl font-bold text-rose-600 tracking-tight flex items-center gap-2 hover:text-rose-700 transition"
      >
        <span
          aria-hidden
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-300 text-slate-900 shadow-sm ring-2 ring-slate-900/10 text-sm font-black"
        >
          C
        </span>
        <span>Colour-a-Car</span>
      </Link>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {links.map((l) => {
          const active =
            pathname === l.href || pathname.startsWith(`${l.href}/`);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-4 py-1.5 text-sm font-extrabold transition ${
                active
                  ? "bg-rose-500 text-white shadow-sm"
                  : "bg-white/90 text-slate-700 ring-1 ring-slate-200 hover:bg-rose-50 hover:text-rose-700"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

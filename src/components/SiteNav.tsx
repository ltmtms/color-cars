"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navLinks = [
  {
    href: "/",
    label: "Guided Studio",
    activeClass: "bg-[#ff4d73] text-[#fffdf5] shadow-[0_3px_0_#c81e4a]",
    idleClass: "bg-[#fff1f4] text-[#b4234a] border-[#ffc2d4] hover:bg-[#ffe1e9]",
  },
  {
    href: "/print",
    label: "1. Print",
    activeClass: "bg-[#fb7124] text-[#fffdf5] shadow-[0_3px_0_#c2410c]",
    idleClass: "bg-[#fff6de] text-[#9a4604] border-[#ffd685] hover:bg-[#ffebc0]",
  },
  {
    href: "/scan",
    label: "3. Scan",
    activeClass: "bg-[#0096d6] text-[#fffdf5] shadow-[0_3px_0_#0369a1]",
    idleClass: "bg-[#e7f8ff] text-[#056092] border-[#99e0ff] hover:bg-[#d1f2ff]",
  },
  {
    href: "/showcase",
    label: "4. Road Parade",
    activeClass: "bg-[#10b981] text-[#fffdf5] shadow-[0_3px_0_#047857]",
    idleClass: "bg-[#e7fcf2] text-[#066e4c] border-[#8ee9c5] hover:bg-[#d1f8e6]",
  },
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
        className="font-display text-xl sm:text-2xl font-bold text-[#ff4d73] tracking-tight flex items-center gap-2.5 hover:opacity-90 transition"
      >
        <span
          aria-hidden
          className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ffd166] via-[#ffb703] to-[#fb7124] text-[#271b4a] shadow-[0_3px_0_#d95b00] border-2 border-[#fff4cf]"
        >
          <svg viewBox="0 0 28 20" className="w-5 h-5" fill="none">
            <path
              d="M3 13 L5 7 Q7 4 14 4 Q20 4 23 8 L25 11 L25 14 L3 14 Z"
              fill="#ff4d73"
              stroke="#271b4a"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="8.5" cy="14.5" r="3" fill="#fff8e7" stroke="#271b4a" strokeWidth="2" />
            <circle cx="19.5" cy="14.5" r="3" fill="#fff8e7" stroke="#271b4a" strokeWidth="2" />
          </svg>
        </span>
        <span className="text-[#271b4a]">
          Colour<span className="text-[#ff4d73]">-a-</span>
          <span className="text-[#0096d6]">Car</span>
        </span>
      </Link>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {navLinks.map((l) => {
          const active =
            l.href === "/"
              ? pathname === "/"
              : pathname === l.href || pathname.startsWith(`${l.href}/`);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-extrabold border-2 transition ${
                active ? `${l.activeClass} border-transparent` : l.idleClass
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

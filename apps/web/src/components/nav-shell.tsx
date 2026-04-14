import Link from "next/link";

const links = [
  { href: "/", label: "Overview" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/research", label: "Research" },
  { href: "/login", label: "Login" },
];

export function NavShell() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-[rgba(15,17,16,0.78)] backdrop-blur-xl">
      <div className="shell flex items-center justify-between py-4">
        <Link href="/" className="text-sm font-semibold text-[var(--accent-2)]">
          Alpha Research Lab
        </Link>
        <nav className="flex items-center gap-3 text-sm text-[var(--muted)]">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-[8px] px-3 py-2 transition hover:bg-white/5 hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

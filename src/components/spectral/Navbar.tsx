import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";
import { Link } from "react-router-dom";

const links = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how" },
  { label: "Demo", href: "#demo" },
  { label: "Technology", href: "#tech" },
  { label: "API", href: "#api" },
];

export const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? (y / h) * 100 : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled ? "glass border-b border-border/60" : "bg-transparent"
      }`}
    >
      {/* Progress bar */}
      <div
        className="absolute top-0 left-0 h-[2px] bg-gradient-to-r from-primary via-accent-teal to-primary transition-[width] duration-150"
        style={{ width: `${progress}%`, boxShadow: "0 0 10px hsl(var(--primary) / 0.6)" }}
      />
      <div className="container mx-auto flex items-center justify-between h-16 px-4 sm:px-6">
        <a href="#top" aria-label="Spectral Integrity home">
          <Logo />
        </a>
        <nav className="hidden md:flex items-center gap-8">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="font-mono text-xs uppercase tracking-wider text-muted-foreground hover:text-primary transition-colors"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="hidden md:block">
          <Button variant="ghostNeon" size="sm" asChild>
            <Link to="/app">▶ Try Live Demo</Link>
          </Button>
        </div>
        <button
          className="md:hidden text-foreground p-2"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          <div className="w-5 flex flex-col gap-1">
            <span className={`h-px bg-foreground transition-all ${open ? "rotate-45 translate-y-1" : ""}`} />
            <span className={`h-px bg-foreground transition-all ${open ? "opacity-0" : ""}`} />
            <span className={`h-px bg-foreground transition-all ${open ? "-rotate-45 -translate-y-1" : ""}`} />
          </div>
        </button>
      </div>
      {open && (
        <div className="md:hidden glass border-t border-border/60 px-4 py-4 flex flex-col gap-3">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="font-mono text-sm uppercase tracking-wider text-muted-foreground hover:text-primary"
            >
              {l.label}
            </a>
          ))}
          <Button variant="ghostNeon" size="sm" asChild className="mt-2">
            <Link to="/app" onClick={() => setOpen(false)}>▶ Try Live Demo</Link>
          </Button>
        </div>
      )}
    </header>
  );
};

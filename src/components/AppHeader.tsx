import { NavLink } from "react-router-dom";
import { Radio } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { to: "/", label: "Firewall" },
  { to: "/demo", label: "Demo" },
  { to: "/logs", label: "Logs" },
  { to: "/api-guide", label: "API" },
];

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="container flex h-14 items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Radio className="h-5 w-5 text-primary" />
            <span className="absolute -inset-1 rounded-full bg-primary/20 blur-md" aria-hidden />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Spectral Integrity</span>
            <span className="font-mono text-sm font-bold tracking-wider text-foreground">VOICE FIREWALL</span>
          </div>
        </div>
        <nav className="flex items-center gap-1">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.to === "/"}
              className={({ isActive }) =>
                cn(
                  "rounded-md px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary text-glow"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )
              }
            >
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

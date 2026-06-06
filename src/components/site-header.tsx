import { Link } from "@tanstack/react-router";
import { Radar } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/70 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 items-center justify-between px-6 max-w-6xl">
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <div className="flex size-8 items-center justify-center rounded-lg" style={{ background: "var(--gradient-primary)" }}>
            <Radar className="size-4 text-primary-foreground" />
          </div>
          PriceRadar
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
          <a href="/#features" className="hover:text-foreground transition">Features</a>
          <a href="/#pricing" className="hover:text-foreground transition">Pricing</a>
          <Link to="/dashboard" className="hover:text-foreground transition">Dashboard</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm"><Link to="/auth">Sign in</Link></Button>
          <Button asChild size="sm"><Link to="/auth">Get started</Link></Button>
        </div>
      </div>
    </header>
  );
}
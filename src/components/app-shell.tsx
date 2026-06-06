import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { Radar, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const router = useRouter();
  const qc = useQueryClient();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    router.invalidate();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/70 backdrop-blur-xl">
        <div className="container mx-auto flex h-16 items-center justify-between px-6 max-w-7xl">
          <Link to="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight">
            <div className="flex size-8 items-center justify-center rounded-lg" style={{ background: "var(--gradient-primary)" }}>
              <Radar className="size-4 text-primary-foreground" />
            </div>
            PriceRadar
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <Link to="/dashboard" className="hover:text-foreground transition" activeProps={{ className: "text-foreground" }}>Dashboard</Link>
          </nav>
          <Button onClick={signOut} variant="ghost" size="sm" className="gap-2"><LogOut className="size-4" /> Sign out</Button>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus, TrendingDown, TrendingUp, Radar, Loader2, MoreHorizontal,
  Eye, BellRing, PauseCircle, Trash2, PlayCircle,
} from "lucide-react";
import { pctChange, timeAgo } from "@/lib/price-utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · PriceRadar" }] }),
  component: Dashboard,
});

type Product = {
  id: string;
  url: string;
  title: string;
  image_url: string | null;
  source: string;
  currency: string;
  current_price: number | null;
  initial_price: number | null;
  target_price: number | null;
  last_checked_at: string | null;
  created_at: string;
  status: "active" | "inactive";
};

type Filter = "active" | "inactive" | "all";
type Confirm =
  | { kind: "stop"; ids: string[] }
  | { kind: "delete"; ids: string[] }
  | null;

function Dashboard() {
  const qc = useQueryClient();
  const [url, setUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState<Filter>("active");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [editAlert, setEditAlert] = useState<Product | null>(null);
  const [targetInput, setTargetInput] = useState("");

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Product[];
    },
  });

  const stopTracking = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from("products").update({ status: "inactive" }).in("id", ids);
      if (error) throw error;
      const { error: aErr } = await supabase.from("alerts").update({ is_active: false }).in("product_id", ids);
      if (aErr) throw aErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      setSelected(new Set());
      toast.success("Product tracking stopped successfully.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const resumeTracking = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").update({ status: "active" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["products"] }); toast.success("Tracking resumed."); },
    onError: (e: Error) => toast.error(e.message),
  });

  const deletePermanent = useMutation({
    mutationFn: async (ids: string[]) => {
      await supabase.from("alerts").delete().in("product_id", ids);
      await supabase.from("price_history").delete().in("product_id", ids);
      const { error } = await supabase.from("products").delete().in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      setSelected(new Set());
      toast.success("Product removed successfully.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateTarget = useMutation({
    mutationFn: async ({ id, target }: { id: string; target: number | null }) => {
      const { error } = await supabase.from("products").update({ target_price: target }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["products"] }); toast.success("Alert updated."); setEditAlert(null); },
    onError: (e: Error) => toast.error(e.message),
  });

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    try { new URL(url); } catch { return toast.error("Enter a valid URL"); }
    setAdding(true);
    try {
      const { data, error } = await supabase.functions.invoke("track-product", {
        body: { url },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error ?? "Failed to scrape product");
      setUrl("");
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success(`Tracking ${data.product?.title ?? "product"}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to track product";
      toast.error(msg);
    } finally {
      setAdding(false);
    }
  }

  const counts = useMemo(() => ({
    active: products.filter(p => p.status === "active").length,
    inactive: products.filter(p => p.status === "inactive").length,
    all: products.length,
  }), [products]);

  const filtered = useMemo(() => {
    if (filter === "all") return products;
    return products.filter(p => p.status === filter);
  }, [products, filter]);

  const allSelected = filtered.length > 0 && filtered.every(p => selected.has(p.id));
  const toggleAll = () => {
    setSelected(prev => {
      if (allSelected) { const n = new Set(prev); filtered.forEach(p => n.delete(p.id)); return n; }
      const n = new Set(prev); filtered.forEach(p => n.add(p.id)); return n;
    });
  };
  const toggleOne = (id: string) => {
    setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const confirmText = confirm?.kind === "stop"
    ? { title: "Stop Tracking Product?", desc: "You will stop receiving price updates and alerts for this product. Historical price data will be preserved and can be reactivated later.", cta: "Stop Tracking" }
    : confirm?.kind === "delete"
    ? { title: "Delete Product Permanently?", desc: "This action cannot be undone. The product, alerts, and price history will be permanently removed.", cta: "Delete Forever" }
    : null;

  const runConfirm = () => {
    if (!confirm) return;
    if (confirm.kind === "stop") stopTracking.mutate(confirm.ids);
    else deletePermanent.mutate(confirm.ids);
    setConfirm(null);
  };

  return (
    <AppShell>
      <div className="container mx-auto max-w-7xl px-6 py-10">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Watchlist</h1>
          <p className="text-muted-foreground">Paste a product link from Amazon UAE, Noon, Namshi or Sharaf DG.</p>
        </div>

        <form onSubmit={handleAdd} className="mt-6 flex flex-col sm:flex-row gap-2 rounded-xl border border-border bg-card p-2 shadow-[var(--shadow-card)]">
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.amazon.ae/..." className="border-0 h-12 text-base focus-visible:ring-0" />
          <Button type="submit" disabled={adding} size="lg" className="h-12 gap-2 shadow-[var(--shadow-elegant)]">
            {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Track product
          </Button>
        </form>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <StatCard label="Active products" value={counts.active} icon={<Radar className="size-5 text-primary" />} />
          <StatCard label="Inactive products" value={counts.inactive} icon={<PauseCircle className="size-5 text-muted-foreground" />} />
          <StatCard label="Total tracked" value={counts.all} icon={<TrendingUp className="size-5" />} />
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <Tabs value={filter} onValueChange={(v) => { setFilter(v as Filter); setSelected(new Set()); }}>
            <TabsList>
              <TabsTrigger value="active">Active ({counts.active})</TabsTrigger>
              <TabsTrigger value="inactive">Inactive ({counts.inactive})</TabsTrigger>
              <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
            </TabsList>
          </Tabs>
          {selected.size > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">{selected.size} selected</span>
              <Button variant="outline" size="sm" onClick={() => setConfirm({ kind: "stop", ids: [...selected] })}>
                <PauseCircle className="size-4" /> Stop tracking
              </Button>
              <Button variant="destructive" size="sm" onClick={() => setConfirm({ kind: "delete", ids: [...selected] })}>
                <Trash2 className="size-4" /> Delete
              </Button>
            </div>
          )}
        </div>

        <div className="mt-4 rounded-xl border border-border bg-card shadow-[var(--shadow-card)] overflow-hidden">
          {isLoading ? (
            <div className="py-20 text-center text-muted-foreground"><Loader2 className="inline size-5 animate-spin" /></div>
          ) : filtered.length === 0 ? (
            <div className="p-16 text-center">
              <Radar className="mx-auto size-10 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">No {filter === "all" ? "" : filter} products</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {filter === "inactive" ? "Products you stop tracking will appear here." : "Paste a product URL above to start tracking its price."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-muted-foreground">
                  <tr className="text-left">
                    <th className="p-3 w-10"><Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all" /></th>
                    <th className="p-3 font-medium">Product</th>
                    <th className="p-3 font-medium">Price</th>
                    <th className="p-3 font-medium">Change</th>
                    <th className="p-3 font-medium">Target</th>
                    <th className="p-3 font-medium">Updated</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => {
                    const pct = pctChange(p.current_price, p.initial_price);
                    const isDown = pct != null && pct < 0;
                    return (
                      <tr key={p.id} className="border-t border-border hover:bg-muted/20">
                        <td className="p-3"><Checkbox checked={selected.has(p.id)} onCheckedChange={() => toggleOne(p.id)} /></td>
                        <td className="p-3 min-w-[220px] max-w-[360px]">
                          <div className="text-xs text-muted-foreground">{p.source}</div>
                          <Link to="/product/$id" params={{ id: p.id }} className="font-medium hover:underline line-clamp-2">{p.title}</Link>
                        </td>
                        <td className="p-3 whitespace-nowrap font-medium">{p.currency} {p.current_price?.toFixed(2) ?? "—"}</td>
                        <td className="p-3 whitespace-nowrap">
                          {pct == null ? <span className="text-muted-foreground">—</span> : (
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${isDown ? "bg-[oklch(0.7_0.18_155/0.15)] text-[oklch(0.78_0.18_155)]" : "bg-[oklch(0.65_0.22_25/0.15)] text-[oklch(0.75_0.22_25)]"}`}>
                              {isDown ? <TrendingDown className="size-3" /> : <TrendingUp className="size-3" />} {pct.toFixed(1)}%
                            </span>
                          )}
                        </td>
                        <td className="p-3 whitespace-nowrap text-muted-foreground">{p.target_price != null ? `${p.currency} ${p.target_price.toFixed(2)}` : "—"}</td>
                        <td className="p-3 whitespace-nowrap text-muted-foreground">{timeAgo(p.last_checked_at)}</td>
                        <td className="p-3">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${p.status === "active" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
                            <span className={`size-1.5 rounded-full ${p.status === "active" ? "bg-primary" : "bg-muted-foreground"}`} />
                            {p.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-8"><MoreHorizontal className="size-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem asChild>
                                <Link to="/product/$id" params={{ id: p.id }}><Eye className="size-4" /> View Details</Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setEditAlert(p); setTargetInput(p.target_price?.toString() ?? ""); }}>
                                <BellRing className="size-4" /> Edit Alert
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {p.status === "active" ? (
                                <DropdownMenuItem onClick={() => setConfirm({ kind: "stop", ids: [p.id] })}>
                                  <PauseCircle className="size-4" /> Stop Tracking
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem onClick={() => resumeTracking.mutate(p.id)}>
                                  <PlayCircle className="size-4" /> Resume Tracking
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setConfirm({ kind: "delete", ids: [p.id] })}>
                                <Trash2 className="size-4" /> Delete Permanently
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmText?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmText?.desc}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={runConfirm}
              className={confirm?.kind === "delete" ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}
            >
              {confirmText?.cta}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!editAlert} onOpenChange={(o) => !o && setEditAlert(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Edit price alert</AlertDialogTitle>
            <AlertDialogDescription>
              Notify me when the price for <span className="font-medium text-foreground">{editAlert?.title}</span> drops to or below this target.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{editAlert?.currency}</span>
            <Input type="number" step="0.01" min="0" value={targetInput} onChange={(e) => setTargetInput(e.target.value)} placeholder="0.00" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              if (!editAlert) return;
              const t = targetInput.trim() === "" ? null : Number(targetInput);
              if (t !== null && (Number.isNaN(t) || t < 0)) return toast.error("Enter a valid price");
              updateTarget.mutate({ id: editAlert.id, target: t });
            }}>Save</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">{label}</div>
        <div className="text-muted-foreground">{icon}</div>
      </div>
      <div className="mt-2 text-3xl font-semibold tracking-tight">{value}</div>
    </div>
  );
}
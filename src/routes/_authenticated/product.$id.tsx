import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, ExternalLink, BellRing, Loader2, RefreshCw } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from "recharts";
import { pctChange, timeAgo, generateHistory } from "@/lib/price-utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/product/$id")({
  head: () => ({ meta: [{ title: "Product · PriceRadar" }] }),
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [target, setTarget] = useState("");

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: history = [] } = useQuery({
    queryKey: ["history", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("price_history").select("price, recorded_at").eq("product_id", id).order("recorded_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => { if (product?.target_price != null) setTarget(String(product.target_price)); }, [product?.target_price]);

  const saveTarget = useMutation({
    mutationFn: async () => {
      const val = target === "" ? null : parseFloat(target);
      const { error } = await supabase.from("products").update({ target_price: val }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["product", id] }); toast.success("Alert saved"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const refresh = useMutation({
    mutationFn: async () => {
      if (!product) return;
      const { data, error } = await supabase.functions.invoke("track-product", {
        body: { url: product.url, productId: id },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error ?? "Failed to refresh price");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product", id] });
      qc.invalidateQueries({ queryKey: ["history", id] });
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Price refreshed");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <AppShell><div className="py-24 text-center"><Loader2 className="inline size-6 animate-spin" /></div></AppShell>;
  if (!product) return <AppShell><div className="py-24 text-center text-muted-foreground">Product not found. <Link to="/dashboard" className="text-primary underline">Back to dashboard</Link></div></AppShell>;

  const pct = pctChange(product.current_price, product.initial_price);
  const chartData = (history.length ? history : generateHistory(product.url, product.current_price ?? 100)).map((h: any) => ({
    date: new Date(h.recorded_at ?? Date.now() + (h.day ?? 0) * 86400000).toLocaleDateString("en-AE", { month: "short", day: "numeric" }),
    price: Number(h.price),
  }));
  const min = Math.min(...chartData.map((c) => c.price));
  const max = Math.max(...chartData.map((c) => c.price));

  return (
    <AppShell>
      <div className="container mx-auto max-w-5xl px-6 py-10">
        <button onClick={() => navigate({ to: "/dashboard" })} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Back to watchlist
        </button>

        <div className="mt-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">{product.source}</div>
            <h1 className="mt-1 text-2xl md:text-3xl font-semibold tracking-tight">{product.title}</h1>
            <a href={product.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm text-primary hover:underline">
              View on store <ExternalLink className="size-3" />
            </a>
          </div>
          <Button onClick={() => refresh.mutate()} disabled={refresh.isPending} variant="outline" className="gap-2">
            {refresh.isPending ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Check now
          </Button>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
            <div className="text-xs text-muted-foreground">Current price</div>
            <div className="mt-1 text-3xl font-semibold tracking-tight">{product.currency} {product.current_price?.toFixed(2)}</div>
            {pct != null && <div className={`mt-1 text-xs font-medium ${pct < 0 ? "text-[oklch(0.78_0.18_155)]" : "text-[oklch(0.75_0.22_25)]"}`}>{pct.toFixed(1)}% vs start</div>}
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
            <div className="text-xs text-muted-foreground">All-time low</div>
            <div className="mt-1 text-3xl font-semibold tracking-tight">{product.currency} {min.toFixed(2)}</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
            <div className="text-xs text-muted-foreground">Last checked</div>
            <div className="mt-1 text-xl font-medium">{timeAgo(product.last_checked_at)}</div>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-medium">Price history</h2>
            <div className="text-xs text-muted-foreground">{chartData.length} data points</div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ left: 4, right: 12, top: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.68 0.2 268)" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="oklch(0.55 0.22 268)" stopOpacity={0.8} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="oklch(1 0 0 / 0.06)" vertical={false} />
                <XAxis dataKey="date" stroke="oklch(0.68 0.02 260)" fontSize={11} tickLine={false} axisLine={false} minTickGap={32} />
                <YAxis stroke="oklch(0.68 0.02 260)" fontSize={11} tickLine={false} axisLine={false} domain={["dataMin - 20", "dataMax + 20"]} />
                <Tooltip contentStyle={{ background: "oklch(0.18 0.04 265)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: 8, fontSize: 12 }} labelStyle={{ color: "oklch(0.97 0 0)" }} />
                {product.target_price != null && (
                  <ReferenceLine y={product.target_price} stroke="oklch(0.7 0.18 155)" strokeDasharray="4 4" label={{ value: `Target ${product.target_price}`, fill: "oklch(0.78 0.18 155)", fontSize: 11, position: "insideTopRight" }} />
                )}
                <Line type="monotone" dataKey="price" stroke="url(#grad)" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2">
            <BellRing className="size-5 text-primary" />
            <h2 className="text-lg font-medium">Alert settings</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Get an email the moment the price drops to your target.</p>
          <form onSubmit={(e) => { e.preventDefault(); saveTarget.mutate(); }} className="mt-4 flex flex-col sm:flex-row gap-3 max-w-md">
            <div className="flex-1 space-y-1">
              <Label htmlFor="target">Target price ({product.currency})</Label>
              <Input id="target" type="number" min="0" step="0.01" placeholder={`e.g. ${Math.floor((product.current_price ?? 100) * 0.85)}`} value={target} onChange={(e) => setTarget(e.target.value)} className="h-11" />
            </div>
            <Button type="submit" disabled={saveTarget.isPending} className="sm:self-end h-11">{saveTarget.isPending ? <Loader2 className="size-4 animate-spin" /> : "Save alert"}</Button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
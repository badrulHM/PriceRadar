import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Radar, BellRing, LineChart, ShoppingBag, Check, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PriceRadar — Track UAE ecommerce prices & get drop alerts" },
      { name: "description", content: "Paste any Amazon UAE, Noon, Namshi or Sharaf DG link. PriceRadar watches the price 24/7 and pings you the moment it drops." },
      { property: "og:title", content: "PriceRadar — Never overpay again" },
      { property: "og:description", content: "Smart price tracking for UAE ecommerce. Free to start." },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Radar, title: "Universal tracking", body: "Amazon UAE, Noon, Namshi, Sharaf DG and more — one dashboard for every cart." },
  { icon: LineChart, title: "Full price history", body: "Beautiful charts show every dip, spike and fake discount across weeks and months." },
  { icon: BellRing, title: "Target price alerts", body: "Set the price you want. We email you the second the product hits it." },
  { icon: ShoppingBag, title: "Smart buy timing", body: "Confidence scores tell you whether today's price is genuinely good — or marketing." },
];

const tiers = [
  { name: "Starter", price: "Free", desc: "For the occasional bargain hunter.", perks: ["Track up to 5 products", "Daily price checks", "Email alerts"], cta: "Start free" },
  { name: "Pro", price: "29 AED", per: "/mo", desc: "For dedicated shoppers.", perks: ["Track up to 100 products", "Hourly price checks", "Instant alerts", "Full history export"], cta: "Go Pro", highlight: true },
  { name: "Business", price: "99 AED", per: "/mo", desc: "For resellers & buyers.", perks: ["Unlimited products", "5-minute checks", "API access", "Priority support"], cta: "Contact sales" },
];

function Landing() {
  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <SiteHeader />
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10" style={{ background: "var(--gradient-hero)" }} />
        <div className="absolute inset-0 -z-10 opacity-[0.04]" style={{
          backgroundImage: "linear-gradient(var(--foreground) 1px, transparent 1px), linear-gradient(90deg, var(--foreground) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }} />
        <div className="container mx-auto px-6 pt-20 pb-28 md:pt-32 md:pb-40 max-w-6xl">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/40 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
              <Sparkles className="size-3.5 text-primary" />
              Now tracking Amazon UAE · Noon · Namshi · Sharaf DG
            </div>
            <h1 className="mt-6 text-5xl md:text-7xl font-semibold tracking-tight leading-[1.05]">
              Never overpay on <span className="bg-clip-text text-transparent" style={{ backgroundImage: "var(--gradient-primary)" }}>UAE ecommerce</span> again.
            </h1>
            <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl">
              Paste a product link. PriceRadar watches it 24/7, charts the real price history, and emails you the instant it drops to your target.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-12 px-6 text-base shadow-[var(--shadow-elegant)]">
                <Link to="/auth">Start tracking free <ArrowRight className="ml-1 size-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                <a href="#features">See how it works</a>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">No credit card · Free forever for 5 products</p>
          </motion.div>

          {/* Mock dashboard preview */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-16 rounded-2xl border border-border bg-card/60 p-2 backdrop-blur shadow-[var(--shadow-elegant)]">
            <div className="rounded-xl bg-background/80 p-6">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div className="flex items-center gap-2 text-sm font-medium"><Radar className="size-4 text-primary" /> Your watchlist</div>
                <div className="text-xs text-muted-foreground">12 products · 3 dropped today</div>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {[
                  { t: "Sony WH-1000XM5", was: 1599, now: 1199, src: "Amazon" },
                  { t: "Dyson V15 Detect", was: 2899, now: 2499, src: "Noon" },
                  { t: "Nike Air Max 270", was: 599, now: 449, src: "Namshi" },
                ].map((p) => (
                  <div key={p.t} className="rounded-lg border border-border bg-card p-4">
                    <div className="text-xs text-muted-foreground">{p.src}</div>
                    <div className="mt-1 text-sm font-medium truncate">{p.t}</div>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-xl font-semibold">AED {p.now}</span>
                      <span className="text-xs text-muted-foreground line-through">{p.was}</span>
                      <span className="ml-auto rounded-full bg-[oklch(0.7_0.18_155/0.15)] px-2 py-0.5 text-xs font-medium text-[oklch(0.78_0.18_155)]">
                        −{Math.round(((p.was - p.now) / p.was) * 100)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 border-t border-border">
        <div className="container mx-auto px-6 max-w-6xl">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight max-w-2xl">Built for shoppers who hate being fooled.</h2>
          <p className="mt-3 text-muted-foreground max-w-xl">Every feature is designed around one question: is this really a good price right now?</p>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {features.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-card)] transition hover:border-primary/50">
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-medium">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 border-t border-border bg-card/30">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="text-center max-w-xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Pricing that pays for itself.</h2>
            <p className="mt-3 text-muted-foreground">Cancel anytime. One good alert covers months of Pro.</p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {tiers.map((t) => (
              <div key={t.name} className={`relative rounded-2xl border p-8 ${t.highlight ? "border-primary bg-card shadow-[var(--shadow-elegant)]" : "border-border bg-card"}`}>
                {t.highlight && <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">Most popular</span>}
                <div className="text-sm font-medium text-muted-foreground">{t.name}</div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-semibold tracking-tight">{t.price}</span>
                  {t.per && <span className="text-muted-foreground">{t.per}</span>}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{t.desc}</p>
                <ul className="mt-6 space-y-3">
                  {t.perks.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 size-4 text-primary shrink-0" /> {p}
                    </li>
                  ))}
                </ul>
                <Button asChild className="mt-8 w-full" variant={t.highlight ? "default" : "outline"}>
                  <Link to="/auth">{t.cta}</Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 border-t border-border">
        <div className="container mx-auto px-6 max-w-4xl text-center">
          <h2 className="text-4xl md:text-5xl font-semibold tracking-tight">Your next great deal is one paste away.</h2>
          <p className="mt-4 text-muted-foreground text-lg">Join shoppers across the UAE saving on every cart.</p>
          <Button asChild size="lg" className="mt-8 h-12 px-8 text-base shadow-[var(--shadow-elegant)]">
            <Link to="/auth">Create your free account <ArrowRight className="ml-1 size-4" /></Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} PriceRadar. Prices in AED.
      </footer>
    </div>
  );
}

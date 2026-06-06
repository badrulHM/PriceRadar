export function detectSource(url: string): string {
  try {
    const h = new URL(url).hostname.toLowerCase();
    if (h.includes("amazon")) return "Amazon UAE";
    if (h.includes("noon")) return "Noon";
    if (h.includes("namshi")) return "Namshi";
    if (h.includes("sharafdg")) return "Sharaf DG";
    if (h.includes("carrefour")) return "Carrefour";
    return h.replace(/^www\./, "");
  } catch {
    return "unknown";
  }
}

export function guessTitleFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const segs = u.pathname.split("/").filter(Boolean);
    const longest = segs.sort((a, b) => b.length - a.length)[0] ?? "Tracked product";
    return decodeURIComponent(longest)
      .replace(/[-_+]/g, " ")
      .replace(/\.html?$/i, "")
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .slice(0, 80);
  } catch {
    return "Tracked product";
  }
}

/** Deterministic mock price between 100 and 4000 AED. */
export function mockPrice(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return Math.round((100 + (h % 3900)) * 100) / 100;
}

/** Generate 30 days of realistic price walk ending at currentPrice. */
export function generateHistory(seed: string, currentPrice: number, days = 30) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 33 + seed.charCodeAt(i)) >>> 0;
  const rand = () => { h = (h * 1664525 + 1013904223) >>> 0; return (h & 0xfffff) / 0xfffff; };
  const out: { day: number; price: number }[] = [];
  let p = currentPrice * (1 + (rand() - 0.3) * 0.25);
  for (let i = days; i >= 0; i--) {
    p = p * (1 + (rand() - 0.5) * 0.04);
    out.push({ day: -i, price: Math.round(p * 100) / 100 });
  }
  out[out.length - 1].price = currentPrice;
  return out;
}

export function pctChange(current: number | null | undefined, base: number | null | undefined): number | null {
  if (current == null || base == null || base === 0) return null;
  return ((current - base) / base) * 100;
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "never";
  const d = new Date(iso).getTime();
  const diff = (Date.now() - d) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
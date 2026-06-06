// Supabase Edge Function: track-product
// Scrapes a product URL via Firecrawl and saves it to the `products` table.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface ExtractedProduct {
  title: string | null;
  price: number | null;
  currency: string | null;
  image: string | null;
  availability: string | null;
}

function detectSource(url: string): string {
  const h = (() => { try { return new URL(url).hostname; } catch { return ""; } })().toLowerCase();
  if (h.includes("amazon")) return "Amazon";
  if (h.includes("noon")) return "Noon";
  if (h.includes("namshi")) return "Namshi";
  if (h.includes("sharafdg")) return "Sharaf DG";
  return "Other";
}

async function scrapeWithFirecrawl(url: string, apiKey: string): Promise<ExtractedProduct> {
  const schema = {
    type: "object",
    properties: {
      title: { type: "string", description: "Product title/name" },
      price: { type: "number", description: "Current numeric price" },
      currency: { type: "string", description: "Currency code or symbol (e.g. AED, USD)" },
      image: { type: "string", description: "Main product image URL" },
      availability: { type: "string", description: "Stock status, e.g. 'In Stock', 'Out of Stock'" },
    },
    required: ["title"],
  };

  const res = await fetch("https://api.firecrawl.dev/v2/scrape", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      url,
      formats: [
        { type: "json", schema, prompt: "Extract product title, current price, currency, main image URL, and availability." },
      ],
      onlyMainContent: true,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Firecrawl error ${res.status}: ${text.slice(0, 400)}`);
  }

  const json = await res.json();
  const extracted = json?.data?.json ?? json?.json ?? {};
  return {
    title: extracted.title ?? json?.data?.metadata?.title ?? null,
    price: typeof extracted.price === "number" ? extracted.price : (extracted.price ? parseFloat(String(extracted.price).replace(/[^\d.]/g, "")) : null),
    currency: extracted.currency ?? null,
    image: extracted.image ?? json?.data?.metadata?.ogImage ?? null,
    availability: extracted.availability ?? null,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { url, productId } = await req.json().catch(() => ({}));
    if (!url || typeof url !== "string") {
      return new Response(JSON.stringify({ success: false, error: "Missing 'url'" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    try { new URL(url); } catch {
      return new Response(JSON.stringify({ success: false, error: "Invalid URL" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
    if (!firecrawlKey) throw new Error("FIRECRAWL_API_KEY not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
    const authHeader = req.headers.get("Authorization") ?? "";

    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ success: false, error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const extracted = await scrapeWithFirecrawl(url, firecrawlKey);
    const source = detectSource(url);
    const now = new Date().toISOString();

    // Find the row to refresh: prefer explicit productId, else first row matching user+url
    type ProductRow = { id: string; title: string; image_url: string | null; currency: string; current_price: number | null };
    let existing: ProductRow | null = null;
    if (typeof productId === "string" && productId.length > 0) {
      const { data } = await supabase
        .from("products").select("*")
        .eq("user_id", userId).eq("id", productId).maybeSingle();
      existing = data;
    } else {
      const { data } = await supabase
        .from("products").select("*")
        .eq("user_id", userId).eq("url", url)
        .order("created_at", { ascending: true }).limit(1);
      existing = data?.[0] ?? null;
    }

    let product;
    if (existing) {
      const { data: updated, error: updErr } = await supabase
        .from("products")
        .update({
          title: extracted.title ?? existing.title,
          image_url: extracted.image ?? existing.image_url,
          currency: extracted.currency ?? existing.currency,
          current_price: extracted.price ?? existing.current_price,
          last_checked_at: now,
        })
        .eq("id", existing.id)
        .select("*")
        .single();
      if (updErr) throw updErr;
      product = updated;
    } else {
      const { data: inserted, error: insertErr } = await supabase
        .from("products")
        .insert({
          user_id: userId,
          url,
          title: extracted.title ?? "Untitled product",
          image_url: extracted.image,
          source,
          currency: extracted.currency ?? "AED",
          current_price: extracted.price,
          initial_price: extracted.price,
          last_checked_at: now,
        })
        .select("*")
        .single();
      if (insertErr) throw insertErr;
      product = inserted;
    }

    if (extracted.price != null) {
      await supabase.from("price_history").insert({
        user_id: userId,
        product_id: product.id,
        price: extracted.price,
        recorded_at: now,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        product: {
          ...product,
          availability: extracted.availability,
        },
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("track-product error:", message);
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
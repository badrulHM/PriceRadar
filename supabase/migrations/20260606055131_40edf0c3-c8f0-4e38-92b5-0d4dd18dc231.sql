
CREATE TABLE public.products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  image_url TEXT,
  source TEXT NOT NULL DEFAULT 'unknown',
  currency TEXT NOT NULL DEFAULT 'AED',
  current_price NUMERIC(12,2),
  initial_price NUMERIC(12,2),
  target_price NUMERIC(12,2),
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own products" ON public.products FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX products_user_idx ON public.products(user_id);

CREATE TABLE public.price_history (
  id BIGSERIAL PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  price NUMERIC(12,2) NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.price_history TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.price_history_id_seq TO authenticated;
GRANT ALL ON public.price_history TO service_role;
GRANT ALL ON SEQUENCE public.price_history_id_seq TO service_role;
ALTER TABLE public.price_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own price history read" ON public.price_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own price history insert" ON public.price_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE INDEX price_history_product_idx ON public.price_history(product_id, recorded_at DESC);

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER products_updated_at BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

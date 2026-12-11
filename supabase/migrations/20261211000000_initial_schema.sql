create type public.app_role as enum ('admin','user');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());
create or replace function public.claim_first_admin() returns boolean language sql security definer set search_path = public as $$ select false $$;
revoke all on function public.claim_first_admin() from public, anon;
create table public.payment_orders (
 id uuid primary key default gen_random_uuid(), access_hash text not null, webhook_hash text not null,
 addons jsonb not null default '[]', address jsonb not null, customer jsonb not null, extra_helmets jsonb not null default '[]',
 amount integer not null, quantity integer not null, option_name text not null, shipping text not null default 'padrao',
 status text not null default 'pending', fulfillment_status text not null default 'aguardando',
 gateway text not null default 'pixnerva' constraint payment_orders_gateway_check check (gateway in ('pixnerva','flevopag','sagacepay','freepay','kirvuspay','goatpay','lulapay','riccopay','fruitfy','elevypay')),
 lead_id text, provider_id text, pix_code text, pix_image text, expires_at timestamptz, paid_at timestamptz,
 pushcut_sent_at timestamptz, tiktok_sent_at timestamptz, tiktok_result text, trackfinder_sent_at timestamptz, trackfinder_result text,
 dialog_sent_at timestamptz, dialog_result text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
grant select, update on public.payment_orders to authenticated; grant all on public.payment_orders to service_role;
alter table public.payment_orders enable row level security;
create policy "admins read orders" on public.payment_orders for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admins update orders" on public.payment_orders for update to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create table public.payment_receipt_requests (id uuid primary key default gen_random_uuid(), access_hash text not null, order_id uuid not null references public.payment_orders(id) on delete cascade, expires_at timestamptz not null, file_name text, object_path text, uploaded_at timestamptz, created_at timestamptz not null default now());
grant select on public.payment_receipt_requests to authenticated; grant all on public.payment_receipt_requests to service_role;
alter table public.payment_receipt_requests enable row level security;
create policy "admins read receipts" on public.payment_receipt_requests for select to authenticated using (public.has_role(auth.uid(),'admin'));
create table public.payment_settings (id integer primary key default 1, active_gateway text not null default 'pixnerva' constraint payment_settings_active_gateway_check check (active_gateway in ('pixnerva','flevopag','sagacepay','freepay','kirvuspay','goatpay','lulapay','riccopay','fruitfy','elevypay')), kirvus_next_poll_at timestamptz, updated_at timestamptz not null default now());
grant select, update on public.payment_settings to authenticated; grant all on public.payment_settings to service_role;
alter table public.payment_settings enable row level security;
create policy "admins read settings" on public.payment_settings for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admins update settings" on public.payment_settings for update to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
insert into public.payment_settings (id) values (1);
create table public.pix_attempts (id uuid primary key default gen_random_uuid(), gateway text not null, is_retry boolean not null default false, order_id uuid, outcome text not null, provider_ms integer, reason text, total_ms integer not null default 0, created_at timestamptz not null default now());
grant select on public.pix_attempts to authenticated; grant all on public.pix_attempts to service_role;
alter table public.pix_attempts enable row level security;
create policy "admins read attempts" on public.pix_attempts for select to authenticated using (public.has_role(auth.uid(),'admin'));
create table public.leads (id text primary key, ad text, adset text, campaign text, city text, city_checked_at timestamptz, city_source text, click_id text, country text, draft jsonb, email text, ip text, landing text, name text, order_id uuid, page text, phone text, product text, region text, source text, status text not null default 'visitando', ttclid text, ttp text, user_agent text, created_at timestamptz not null default now(), last_activity timestamptz not null default now(), seen_at timestamptz default now());
grant select, update on public.leads to authenticated; grant all on public.leads to service_role;
alter table public.leads enable row level security;
create policy "admins read leads" on public.leads for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admins update leads" on public.leads for update to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admins read receipt files" on storage.objects for select to authenticated using (bucket_id='payment-receipts' and public.has_role(auth.uid(),'admin'));
ALTER PUBLICATION supabase_realtime ADD TABLE public.leads;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payment_orders;
ALTER TABLE public.leads REPLICA IDENTITY FULL;
ALTER TABLE public.payment_orders REPLICA IDENTITY FULL;
create or replace function public.live_leads() returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object('now', now(), 'leads', coalesce((select jsonb_agg(to_jsonb(l) order by l.created_at) from public.leads l where coalesce(l.seen_at, l.last_activity) > now() - interval '45 seconds'), '[]'::jsonb))
$$;
revoke all on function public.live_leads() from public, anon;
grant execute on function public.live_leads() to authenticated;
create index if not exists payment_orders_created_at_idx on public.payment_orders (created_at desc, id desc);
create index if not exists payment_orders_status_idx on public.payment_orders (status, created_at desc);
create index if not exists payment_orders_paid_at_idx on public.payment_orders (paid_at desc) where paid_at is not null;
create index if not exists payment_orders_provider_id_idx on public.payment_orders (provider_id);
create index if not exists leads_seen_idx on public.leads (seen_at desc);
create index if not exists leads_created_idx on public.leads (created_at desc);
create index if not exists pix_attempts_created_idx on public.pix_attempts (created_at desc);
create index if not exists receipt_requests_order_idx on public.payment_receipt_requests (order_id);
revoke execute on function public.has_role(uuid, public.app_role) from anon, public;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
ALTER TABLE public.leads ADD COLUMN advertising_blocked boolean NOT NULL DEFAULT true;
ALTER TABLE public.payment_orders ADD COLUMN advertising_blocked boolean NOT NULL DEFAULT true;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS secret_hash text;
CREATE OR REPLACE FUNCTION public.set_order_paid_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'approved' AND NEW.paid_at IS NULL THEN NEW.paid_at := now(); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_set_order_paid_at BEFORE INSERT OR UPDATE ON public.payment_orders FOR EACH ROW EXECUTE FUNCTION public.set_order_paid_at();
CREATE TABLE public.tiktok_catalog (
  product_key text PRIMARY KEY,
  sku_id text NOT NULL DEFAULT '',
  product_id text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tiktok_catalog TO authenticated;
GRANT ALL ON public.tiktok_catalog TO service_role;
ALTER TABLE public.tiktok_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins insert catalog" ON public.tiktok_catalog FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "admins update catalog" ON public.tiktok_catalog FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "admins delete catalog" ON public.tiktok_catalog FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "admins read catalog" ON public.tiktok_catalog FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
ALTER TABLE public.payment_orders ADD COLUMN tracking_parameters jsonb NOT NULL DEFAULT '{}'::jsonb, ADD COLUMN utmify_enabled boolean NOT NULL DEFAULT false, ADD COLUMN utmify_sent_status text, ADD COLUMN utmify_result jsonb, ADD COLUMN utmify_next_attempt_at timestamptz, ADD COLUMN utmify_locked_until timestamptz, ADD COLUMN utmify_lock_token uuid, ADD COLUMN utmify_refunded_at timestamptz;
CREATE INDEX payment_orders_utmify_queue ON public.payment_orders (utmify_next_attempt_at, id) WHERE utmify_enabled AND utmify_next_attempt_at IS NOT NULL;
CREATE FUNCTION public.queue_utmify_order() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN
 IF NEW.utmify_enabled AND NEW.pix_code IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status OR NEW.pix_code IS DISTINCT FROM OLD.pix_code) THEN
 NEW.utmify_next_attempt_at := now();
 IF NEW.status IN ('refunded','chargeback') AND NEW.utmify_refunded_at IS NULL THEN NEW.utmify_refunded_at := now(); END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER queue_utmify_order BEFORE INSERT OR UPDATE OF status, pix_code ON public.payment_orders FOR EACH ROW EXECUTE FUNCTION public.queue_utmify_order();
CREATE FUNCTION public.claim_utmify_order(p_order_id uuid, p_lock_token uuid) RETURNS SETOF public.payment_orders LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
 UPDATE public.payment_orders SET utmify_locked_until = now() + interval '60 seconds', utmify_lock_token = p_lock_token
 WHERE id = p_order_id AND utmify_enabled AND pix_code IS NOT NULL
 AND created_at >= now() - interval '7 days'
 AND (utmify_locked_until IS NULL OR utmify_locked_until <= now())
 AND utmify_next_attempt_at <= now()
 RETURNING *;
$$;
REVOKE ALL ON FUNCTION public.claim_utmify_order(uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_utmify_order(uuid,uuid) TO service_role;
REVOKE ALL ON FUNCTION public.queue_utmify_order() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.queue_utmify_order() TO service_role;
CREATE FUNCTION public.complete_utmify_order(p_order_id uuid, p_lock_token uuid, p_order_status text, p_sent_status text, p_complete boolean, p_result jsonb) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
 UPDATE public.payment_orders SET utmify_sent_status = COALESCE(NULLIF(p_sent_status,''),utmify_sent_status), utmify_result = p_result,
 utmify_next_attempt_at = CASE WHEN status IS DISTINCT FROM p_order_status THEN now() WHEN p_complete THEN NULL ELSE now() + interval '60 seconds' END,
 utmify_locked_until = NULL, utmify_lock_token = NULL
 WHERE id = p_order_id AND utmify_lock_token = p_lock_token;
$$;
REVOKE ALL ON FUNCTION public.complete_utmify_order(uuid,uuid,text,text,boolean,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_utmify_order(uuid,uuid,text,text,boolean,jsonb) TO service_role;CREATE TABLE public.integration_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.integration_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.integration_settings FROM anon, authenticated;
GRANT ALL ON public.integration_settings TO service_role;ALTER TABLE public.payment_settings ADD COLUMN IF NOT EXISTS gateway_fees jsonb NOT NULL DEFAULT '{}'::jsonb;
-- Storage bucket used by customer payment receipts.
insert into storage.buckets (id, name, public)
values ('payment-receipts', 'payment-receipts', false)
on conflict (id) do nothing;

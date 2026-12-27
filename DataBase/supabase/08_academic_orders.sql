-- El checkout académico guarda el comprobante sin habilitar pagos ni reservas.
-- Compatible con proyectos que ya instalaron 07_shop.sql.
create table if not exists public.shop_orders(
 id uuid primary key default gen_random_uuid(),owner uuid,created timestamptz default now(),
 status text not null default 'Pendiente de pago' check(status in ('Pendiente de pago','Pagado','En preparación','Enviado','Entregado','Cancelado','Reembolsado')),
 contact jsonb not null,items jsonb not null,total bigint not null,shipping int not null,discount bigint not null,tracking text,payment text unique
);

alter table public.shop_orders enable row level security;
revoke all on public.shop_orders from public, anon, authenticated;
grant select, insert, update on public.shop_orders to service_role;

create index if not exists shop_orders_recent_idx on public.shop_orders (created desc, id desc);
create index if not exists shop_orders_buyer_idx on public.shop_orders
  ((contact->>'scope'), owner, created desc, id desc) where contact->>'kind' = 'tryon-academic-v1';

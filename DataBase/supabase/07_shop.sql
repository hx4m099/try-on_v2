begin;
create table shop_variants(
 sku text primary key, product text not null references prendas(sku) on update cascade,
 size text not null,color text not null,hex text not null,
 stock int not null default 0, reserved int not null default 0 check(reserved between 0 and stock),
 inventory uuid references inventario_items(id), unique(product,size,color),
 check(stock=0 or inventory is not null)
);
create table shop_alerts(variant text references shop_variants(sku),email text,primary key(variant,email));
create table shop_settings(id int primary key check(id=1),shipping text not null,standard int not null check(standard>=0),express int not null check(express>=0));
insert into shop_settings values(1,'Estándar de 3 a 6 días hábiles. Exprés de 1 a 3 días hábiles. Retracto dentro de cinco días hábiles cuando aplique.',12000,22000);
create table shop_carts(owner uuid primary key,items jsonb not null);
create table shop_codes(code text primary key,percent int not null check(percent between 1 and 100),expires timestamptz not null);
create table shop_limits(bucket text primary key, hits int not null,started timestamptz default now());
create table if not exists shop_orders(
 id uuid primary key default gen_random_uuid(),owner uuid,created timestamptz default now(),
 status text not null default 'Pendiente de pago' check(status in ('Pendiente de pago','Pagado','En preparación','Enviado','Entregado','Cancelado','Reembolsado')),
 contact jsonb not null,items jsonb not null,total bigint not null,shipping int not null,discount bigint not null,tracking text,payment text unique
);
do $$ declare t text;begin
 foreach t in array array['shop_variants','shop_alerts','shop_settings','shop_orders','shop_limits','shop_codes','shop_carts'] loop
 execute format('alter table %I enable row level security',t);
 execute format('revoke all on %I from public, anon, authenticated',t);
 execute format('grant all on %I to service_role',t);
 end loop;
end $$;
-- One warehouse per variant. Allocated units cannot exceed its physical stock.
create function shop_check_stock() returns trigger language plpgsql as $$
declare units int;
begin
 if tg_op='UPDATE' and old.reserved>0 and (old.inventory is distinct from new.inventory or old.product<>new.product) then raise exception 'reserved';end if;
 if new.inventory is null then return new;end if;
 select i.cantidad into units from inventario_items i join prendas p on p.id=i.prenda_id
 where i.id=new.inventory and p.sku=new.product for update of i;
 if units is null or units<new.stock+(select coalesce(sum(stock),0) from shop_variants where inventory=new.inventory and sku<>new.sku) then raise exception 'stock';end if;
 return new;
end $$;
create trigger shop_allocation before insert or update on shop_variants for each row execute function shop_check_stock();
create function shop_guard() returns trigger language plpgsql as $$
begin
 if new.cantidad<(select coalesce(sum(stock),0) from shop_variants where inventory=new.id) then raise exception 'stock allocated';end if;
 return new;
end $$;
create trigger shop_inventory before update of cantidad on inventario_items for each row execute function shop_guard();
create function shop_rate(k text) returns boolean language plpgsql as $$
declare n int;
begin
 insert into shop_limits as l(bucket,hits) values(k,1) on conflict(bucket) do update
 set hits=case when l.started<now()-interval '1 minute' then 1 else l.hits+1 end,
 started=case when l.started<now()-interval '1 minute' then now() else l.started end returning hits into n;
 return n<=25;
end $$;
create function shop_quote(lines jsonb, coupon text, fast boolean, buyer uuid, address jsonb) returns jsonb language plpgsql as $$
declare l record;v record; subtotal bigint:=0; off_amount bigint:=0; freight int; receipt jsonb:='[]'; oid uuid; pct int;
begin
 if jsonb_array_length(lines) not between 1 and 60 then raise exception 'cart';end if;
 select case when fast then express else standard end into strict freight from shop_settings where id=1;
 for l in select sku,sum(qty)::int qty from jsonb_to_recordset(lines) as x(sku text,qty int) group by sku order by sku loop
 select a.*,p.nombre,p.valor_unitario cost,p.metadata->>'image_url' image into v
 from shop_variants a join prendas p on p.sku=a.product where a.sku=l.sku and p.estado='disponible' for update of a,p;
 if not found or v.cost is null or v.cost<=0 or l.qty not between 1 and 99 or v.stock-v.reserved<l.qty then raise exception 'stock';end if;
 subtotal:=subtotal+v.cost*l.qty;
 receipt:=receipt||jsonb_build_object('sku',v.sku,'qty',l.qty,'price',v.cost,'name',v.nombre,'size',v.size,'color',v.color,'image',v.image);
 if address is not null then update shop_variants set reserved=reserved+l.qty where sku=l.sku;end if;
 end loop;
 if coupon<>'' then
 select percent into pct from shop_codes where code=coupon and expires>now();
 if pct is null then raise exception 'coupon';end if;
 off_amount:=subtotal*pct/100;
 end if;
 if address is not null then
 insert into shop_orders(owner,contact,items,total,discount,shipping) values(buyer,address,receipt,subtotal-off_amount+freight,off_amount,freight) returning id into oid;
 end if;
 return jsonb_build_object('id',oid,'items',receipt,'total',subtotal-off_amount+freight,'discount',off_amount,'shipping',freight);
end $$;
create function shop_settle(oid uuid, tx text, cents bigint, approved boolean) returns boolean language plpgsql as $$
declare o shop_orders; l record; location_id uuid;
begin
 select * into strict o from shop_orders where id=oid for update;
 if cents<>o.total*100 then raise exception 'amount'; end if;
 if o.status<>'Pendiente de pago' then
 if o.payment=tx then return false; end if;
 raise exception 'transaction conflict';
 end if;
 for l in select * from jsonb_to_recordset(o.items) as x(sku text,qty int) order by sku loop
 update shop_variants set reserved=reserved-l.qty,stock=stock-case when approved then l.qty else 0 end where sku=l.sku returning inventory into strict location_id;
 if approved then update inventario_items set cantidad=cantidad-l.qty where id=location_id;end if;
 end loop;
 update shop_orders set payment=tx,status=case when approved then 'Pagado' else 'Cancelado' end where id=oid;
 return true;
end $$;
revoke execute on function shop_quote(jsonb,text,boolean,uuid,jsonb),shop_settle(uuid,text,bigint,boolean),shop_rate(text) from public,anon,authenticated;
grant execute on function shop_quote(jsonb,text,boolean,uuid,jsonb),shop_settle(uuid,text,bigint,boolean),shop_rate(text) to service_role;
commit;

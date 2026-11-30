-- Datos del cliente y forma de entrega en cada orden
alter table public.orders
  add column if not exists customer_name text,
  add column if not exists customer_phone text,
  add column if not exists customer_rut text,
  add column if not exists delivery_method text
    check (delivery_method is null or delivery_method in ('retiro', 'starken')),
  add column if not exists shipping_region text,
  add column if not exists shipping_commune text,
  add column if not exists shipping_address text,
  add column if not exists shipping_notes text;

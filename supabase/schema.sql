-- ============================================================
-- 123 RESTAURANT PORTAL — HARDENED SCHEMA (NO DARAJA REQUIRED)
-- Paste this entire script into Supabase -> SQL Editor -> Run
-- ============================================================

create extension if not exists pgcrypto;

-- 1. EXPLICIT OWNER WHITELIST
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

-- 2. MENU ITEMS
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Breakfast', 'Grill & Mains', 'Drinks')),
  description text not null default '',
  price integer not null check (price > 0),
  prep_mins integer not null default 15 check (prep_mins > 0),
  is_available boolean not null default true,
  is_popular boolean not null default false,
  image_url text,
  created_at timestamptz not null default now()
);

-- 3. ROOMS
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  room_number text not null unique,
  type text not null check (type in ('Single', 'Double', 'VIP')),
  price_per_night integer not null check (price_per_night > 0),
  status text not null default 'Available' check (status in ('Available', 'Occupied', 'Cleaning')),
  created_at timestamptz not null default now()
);

-- 4. FOOD ORDERS (totals calculated inside Postgres so browser tampering is impossible)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  tracking_token uuid not null unique default gen_random_uuid(),
  room_or_table text not null,
  customer_name text not null,
  phone text not null,
  items jsonb not null,
  note text not null default '',
  total_amount integer not null check (total_amount > 0),
  payment_method text not null check (payment_method in ('M-Pesa Till', 'Room Bill', 'Cash')),
  payment_status text not null default 'Unpaid' check (payment_status in ('Unpaid', 'Pending Verification', 'Paid')),
  order_status text not null default 'Pending' check (order_status in ('Pending', 'Preparing', 'Delivered')),
  mpesa_code text not null default '',
  created_at timestamptz not null default now()
);

-- 5. ROOM BOOKINGS (date overlap protection built in)
create table if not exists public.room_bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  tracking_token uuid not null unique default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete restrict,
  room_number text not null,
  customer_name text not null,
  phone text not null,
  check_in date not null,
  check_out date not null,
  nights integer not null check (nights > 0),
  total_amount integer not null check (total_amount > 0),
  payment_status text not null default 'Unpaid' check (payment_status in ('Unpaid', 'Pending Verification', 'Paid', 'Cancelled')),
  mpesa_code text not null default '',
  created_at timestamptz not null default now(),
  constraint valid_dates check (check_out > check_in)
);

-- 6. HOUSEKEEPING REQUESTS
create table if not exists public.housekeeping_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text not null unique,
  tracking_token uuid not null unique default gen_random_uuid(),
  room_number text not null,
  service text not null,
  details text not null default '',
  status text not null default 'Pending' check (status in ('Pending', 'In Progress', 'Done')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- ENABLE ROW LEVEL SECURITY (RLS) ON EVERY TABLE
-- ============================================================
alter table public.admin_users enable row level security;
alter table public.menu_items enable row level security;
alter table public.rooms enable row level security;
alter table public.orders enable row level security;
alter table public.room_bookings enable row level security;
alter table public.housekeeping_requests enable row level security;

drop policy if exists "read_own_admin_flag" on public.admin_users;
create policy "read_own_admin_flag" on public.admin_users
  for select using (auth.uid() = user_id);

drop policy if exists "public_read_menu" on public.menu_items;
create policy "public_read_menu" on public.menu_items
  for select using (true);

drop policy if exists "admin_manage_menu" on public.menu_items;
create policy "admin_manage_menu" on public.menu_items
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public_read_rooms" on public.rooms;
create policy "public_read_rooms" on public.rooms
  for select using (true);

drop policy if exists "admin_manage_rooms" on public.rooms;
create policy "admin_manage_rooms" on public.rooms
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_manage_orders" on public.orders;
create policy "admin_manage_orders" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_manage_bookings" on public.room_bookings;
create policy "admin_manage_bookings" on public.room_bookings
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_manage_housekeeping" on public.housekeeping_requests;
create policy "admin_manage_housekeeping" on public.housekeeping_requests
  for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================
-- SECURE GUEST RPCs (Server-calculated totals & private tracking)
-- ============================================================

-- 1. Create Food Order (looks up real menu prices inside Postgres)
create or replace function public.create_food_order(
  p_room_or_table text,
  p_customer_name text,
  p_phone text,
  p_payment_method text,
  p_mpesa_code text default '',
  p_note text default '',
  p_items jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_elem jsonb;
  v_qty integer;
  v_item record;
  v_total integer := 0;
  v_verified jsonb := '[]'::jsonb;
  v_code text;
  v_token uuid;
  v_clean_mpesa text;
  v_pay_status text;
begin
  if length(trim(coalesce(p_room_or_table, ''))) = 0 or length(p_room_or_table) > 20 then
    raise exception 'Room or table number is required';
  end if;
  if length(trim(coalesce(p_customer_name, ''))) = 0 then
    raise exception 'Customer name is required';
  end if;
  if length(trim(coalesce(p_phone, ''))) < 9 or length(p_phone) > 20 then
    raise exception 'Valid phone number is required';
  end if;
  if p_payment_method not in ('M-Pesa Till', 'Room Bill', 'Cash') then
    raise exception 'Invalid payment method';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'Select at least one menu item';
  end if;

  for v_elem in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_elem->>'qty')::integer, 0);
    if v_qty < 1 or v_qty > 50 then
      raise exception 'Invalid item quantity';
    end if;

    select id, name, price, is_available into v_item
    from public.menu_items
    where id = (v_elem->>'id')::uuid;

    if not found or not v_item.is_available then
      raise exception 'One or more selected items are currently out of stock';
    end if;

    v_total := v_total + (v_item.price * v_qty);
    v_verified := v_verified || jsonb_build_array(
      jsonb_build_object(
        'id', v_item.id,
        'name', v_item.name,
        'qty', v_qty,
        'price', v_item.price
      )
    );
  end loop;

  v_clean_mpesa := upper(left(trim(coalesce(p_mpesa_code, '')), 20));
  v_pay_status := case
    when p_payment_method = 'M-Pesa Till' and length(v_clean_mpesa) >= 6 then 'Pending Verification'
    else 'Unpaid'
  end;
  v_code := 'ORD-' || floor(10000 + random() * 90000)::int::text;

  insert into public.orders (
    order_code, room_or_table, customer_name, phone, items, note,
    total_amount, payment_method, payment_status, mpesa_code
  )
  values (
    v_code, trim(p_room_or_table), left(trim(p_customer_name), 80), trim(p_phone),
    v_verified, left(trim(coalesce(p_note, '')), 200),
    v_total, p_payment_method, v_pay_status, v_clean_mpesa
  )
  returning tracking_token into v_token;

  return jsonb_build_object(
    'order_code', v_code,
    'tracking_token', v_token,
    'total_amount', v_total,
    'payment_status', v_pay_status
  );
end;
$$;

-- 2. Create Room Booking (checks date overlaps + computes nights * price inside Postgres)
create or replace function public.create_room_booking(
  p_room_id uuid,
  p_customer_name text,
  p_phone text,
  p_check_in date,
  p_check_out date,
  p_mpesa_code text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room record;
  v_nights integer;
  v_total integer;
  v_code text;
  v_token uuid;
  v_clean_mpesa text;
  v_pay_status text;
begin
  v_nights := p_check_out - p_check_in;
  if v_nights is null or v_nights < 1 or v_nights > 60 then
    raise exception 'Select valid check-in and check-out dates (1 to 60 nights)';
  end if;
  if length(trim(coalesce(p_customer_name, ''))) = 0 then
    raise exception 'Guest name is required';
  end if;
  if length(trim(coalesce(p_phone, ''))) < 9 or length(p_phone) > 20 then
    raise exception 'Valid phone number is required';
  end if;

  select id, room_number, price_per_night into v_room
  from public.rooms
  where id = p_room_id;

  if not found then
    raise exception 'Selected room was not found';
  end if;

  if exists (
    select 1 from public.room_bookings
    where room_id = p_room_id
      and payment_status <> 'Cancelled'
      and check_in < p_check_out
      and check_out > p_check_in
  ) then
    raise exception 'Room % is already booked for those dates', v_room.room_number;
  end if;

  v_total := v_room.price_per_night * v_nights;
  v_clean_mpesa := upper(left(trim(coalesce(p_mpesa_code, '')), 20));
  v_pay_status := case
    when length(v_clean_mpesa) >= 6 then 'Pending Verification'
    else 'Unpaid'
  end;
  v_code := 'BK-' || floor(10000 + random() * 90000)::int::text;

  insert into public.room_bookings (
    booking_code, room_id, room_number, customer_name, phone,
    check_in, check_out, nights, total_amount, payment_status, mpesa_code
  )
  values (
    v_code, v_room.id, v_room.room_number, left(trim(p_customer_name), 80), trim(p_phone),
    p_check_in, p_check_out, v_nights, v_total, v_pay_status, v_clean_mpesa
  )
  returning tracking_token into v_token;

  return jsonb_build_object(
    'booking_code', v_code,
    'tracking_token', v_token,
    'total_amount', v_total,
    'payment_status', v_pay_status
  );
end;
$$;

-- 3. Create Housekeeping Request
create or replace function public.create_housekeeping_request(
  p_room_number text,
  p_service text,
  p_details text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_token uuid;
begin
  if length(trim(coalesce(p_room_number, ''))) = 0 or length(p_room_number) > 20 then
    raise exception 'Invalid room number';
  end if;
  if p_service not in (
    'Fresh Towels',
    'Full Room Cleaning',
    'Soap & Toiletries Refill',
    'Extra Pillow / Blanket',
    'Hot Shower / Maintenance',
    'Morning Wake-Up Call',
    'Do Not Disturb ON',
    'Do Not Disturb OFF'
  ) then
    raise exception 'Unsupported housekeeping service';
  end if;

  v_code := 'HK-' || floor(1000 + random() * 9000)::int::text;

  insert into public.housekeeping_requests (request_code, room_number, service, details, status)
  values (v_code, trim(p_room_number), p_service, left(trim(coalesce(p_details, '')), 200), 'Pending')
  returning tracking_token into v_token;

  return jsonb_build_object(
    'request_code', v_code,
    'tracking_token', v_token,
    'status', 'Pending'
  );
end;
$$;

-- 4. Private Token-Based Trackers (guests only see their own items)
create or replace function public.get_order_status(p_token uuid)
returns jsonb
language sql
security definer
stable
set search_path = public
as $$
  select jsonb_build_object(
    'order_code', order_code,
    'room_or_table', room_or_table,
    'total_amount', total_amount,
    'payment_method', payment_method,
    'payment_status', payment_status,
    'order_status', order_status,
    'mpesa_code', mpesa_code,
    'created_at', created_at
  )
  from public.orders
  where tracking_token = p_token
  limit 1;
$$;

create or replace function public.get_booking_status(p_token uuid)
returns jsonb
language sql
security definer
stable
set search_path = public
as $$
  select jsonb_build_object(
    'booking_code', booking_code,
    'room_number', room_number,
    'check_in', check_in,
    'check_out', check_out,
    'nights', nights,
    'total_amount', total_amount,
    'payment_status', payment_status,
    'mpesa_code', mpesa_code,
    'created_at', created_at
  )
  from public.room_bookings
  where tracking_token = p_token
  limit 1;
$$;

create or replace function public.get_housekeeping_status(p_token uuid)
returns jsonb
language sql
security definer
stable
set search_path = public
as $$
  select jsonb_build_object(
    'request_code', request_code,
    'room_number', room_number,
    'service', service,
    'details', details,
    'status', status,
    'created_at', created_at
  )
  from public.housekeeping_requests
  where tracking_token = p_token
  limit 1;
$$;

grant execute on function public.create_food_order(text, text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.create_room_booking(uuid, text, text, date, date, text) to anon, authenticated;
grant execute on function public.create_housekeeping_request(text, text, text) to anon, authenticated;
grant execute on function public.get_order_status(uuid) to anon, authenticated;
grant execute on function public.get_booking_status(uuid) to anon, authenticated;
grant execute on function public.get_housekeeping_status(uuid) to anon, authenticated;

-- Enable Supabase Realtime for live Owner Dashboard alerts
do $$ begin alter publication supabase_realtime add table public.orders; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.room_bookings; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.housekeeping_requests; exception when duplicate_object then null; end $$;

-- Seed starter Menu & Rooms (safe to re-run)
insert into public.menu_items (name, category, description, price, prep_mins, is_available, is_popular)
select * from (values
  ('Full Kenyan Breakfast', 'Breakfast', 'Spiced chai tangawizi, 2 eggs, 2 beef sausages, toast & 2 warm mandazi', 650, 15, true, true),
  ('Swahili Chai & Mahamri Platter', 'Breakfast', 'Pot of cardamom masala tea served with 4 fresh golden mahamri', 350, 10, true, false),
  ('Spanish Omelette & Arrowroots', 'Breakfast', '3-egg veggie omelette with boiled nduma and sliced avocado', 500, 15, true, false),
  ('Signature Mbuzi Grill (1/2 Kg)', 'Grill & Mains', 'Charcoal-grilled goat meat with hot ugali, kachumbari & pilipili', 1100, 25, true, true),
  ('Grilled Beef & Mukimo Plate', 'Grill & Mains', 'Tender grilled beef strips with mashed mukimo and greens', 850, 20, true, true),
  ('Kienyeji Chicken Wet Fry (1/4)', 'Grill & Mains', 'Slow-simmered traditional chicken in rich gravy + chapati', 750, 20, true, false),
  ('Fresh Passion / Mango Juice', 'Drinks', 'Chilled 400ml freshly blended seasonal fruit juice', 250, 5, true, false),
  ('Dawa Hot Honey-Lemon-Ginger', 'Drinks', 'Soothing Kenyan dawa brew served steaming hot', 250, 5, true, true),
  ('Mineral Water (1 Litre)', 'Drinks', 'Chilled sealed spring water', 120, 3, true, false)
) as v(name, category, description, price, prep_mins, is_available, is_popular)
where not exists (select 1 from public.menu_items);

insert into public.rooms (room_number, type, price_per_night, status)
values
  ('101', 'Single', 2500, 'Available'),
  ('102', 'Single', 2500, 'Available'),
  ('103', 'Double', 3800, 'Available'),
  ('104', 'Double', 3800, 'Available'),
  ('201', 'Double', 4000, 'Occupied'),
  ('VIP-1', 'VIP', 6500, 'Available')
on conflict (room_number) do nothing;

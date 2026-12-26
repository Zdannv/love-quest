-- Love Quest — tahap 15: 3 paket (Gratis, Normal, Premium), belanja di dalam game, bonus Legendary & chat berdua.
-- Jalankan SEKALI di Supabase → SQL Editor (setelah migration-14.sql). Aman kalau kejalanin dua kali.
-- Habis ini deploy ulang edge function "checkout" (Verify JWT tetap MATI), "owner-accounts", "owner-report" & "streak-push".

-- 1. Pesanan belanja disimpen di tabel orders yang sama, plan = 'toko', barangnya di kolom item
alter table public.orders add column if not exists item text;
create index if not exists orders_toko_idx on public.orders (couple_id, status) where plan = 'toko';

-- 2. Pengaturan toko. mulai = kapan toko ini dibuka: pasangan yang udah punya game sebelum itu tetap punya 16 hewan lamanya.
--    Ganti harga: update public.site_settings set value = value || '{"legendary": 25000}' where key = 'toko';
--    Tutup pembelian: update public.site_settings set value = value || '{"buka": false}' where key = 'toko';
insert into public.site_settings (key, value) values ('toko', jsonb_build_object(
  'mulai', now(), 'buka', true, 'epic', 10000, 'legendary', 20000, 'a:berlian', 10000, 'a:galaksi', 10000,
  'koin:500', 10000, 'koin:1400', 25000, 'koin:3000', 50000))
on conflict (key) do nothing;

-- Barang ini harganya ikut kunci yang mana. null = nggak dijual pakai uang.
create or replace function public.toko_kelas(p_item text) returns text language sql immutable as $$
  select case
    when p_item in ('k:harimau', 'k:singa', 'k:kitsune', 'p:harimau', 'p:singa', 'p:gajah', 'p:rusa', 'p:beruang') then 'epic'
    when p_item in ('k:naga', 'k:dino', 'k:unicorn', 'k:phoenix', 'p:naga', 'p:dino', 'p:unicorn', 'p:phoenix') then 'legendary'
    when p_item in ('a:berlian', 'a:galaksi', 'koin:500', 'koin:1400', 'koin:3000') then p_item
  end;
$$;
-- Harga (rupiah). Dipakai edge function checkout: harga dari HP pembeli nggak pernah dipercaya.
create or replace function public.toko_harga(p_item text) returns integer
language sql stable security definer set search_path = public as $$
  select (value->>public.toko_kelas(p_item))::int from public.site_settings
  where key = 'toko' and coalesce((value->>'buka')::boolean, true);
$$;
revoke all on function public.toko_harga(text) from public, anon, authenticated;
grant execute on function public.toko_harga(text) to service_role;
grant execute on function public.active_couple_id(text) to service_role;

-- 3. PAKET. Isi tiap paket ada di js/paket.js:
--    free = Gratis, normal = Normal, custom = Premium. basic = paket lama Rp29.000 (nggak dijual lagi, isinya tetap kayak dulu).
alter table public.couples drop constraint if exists couples_plan_check;
alter table public.couples add constraint couples_plan_check check (plan in ('free', 'basic', 'normal', 'custom'));
alter table public.orders drop constraint if exists orders_plan_check;
alter table public.orders add constraint orders_plan_check check (plan in ('basic', 'normal', 'custom', 'upgrade', 'toko'));
alter table public.promo_codes alter column plans set default array['normal', 'custom'];

-- Harga awal 3 paket (cuma dipasang sekali; habis itu ganti dari halaman /owner)
update public.site_settings set value = value || '{"normal": 49000, "custom": 99000}' where key = 'prices' and not (value ? 'normal');
insert into public.site_settings (key, value) values
  ('gratis', '{"buka": true, "maks": 1000}'),                                   -- daftar gratis: maks = paling banyak per hari
  ('iklan', '{"aktif": true, "jeda": 2, "daftar": []}') -- iklan di paket Gratis: jeda = tiap berapa kali main
on conflict (key) do nothing;

create or replace function public.promo_price(p_plan text) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select (value->>p_plan)::int from public.site_settings where key = 'prices'),
    case p_plan when 'basic' then 29000 when 'normal' then 49000 when 'custom' then 99000 when 'upgrade' then 20000 end);
$$;
-- Harga naik paket: dari Gratis = harga penuh, dari Normal = selisihnya, dari paket lama = harga upgrade lama. null = nggak bisa.
create or replace function public.harga_naik(p_dari text, p_ke text) returns integer
language sql stable security definer set search_path = public as $$
  select case
    when p_dari = 'free' and p_ke in ('normal', 'custom') then public.promo_price(p_ke)
    when p_dari = 'normal' and p_ke = 'custom' then greatest(public.promo_price('custom') - public.promo_price('normal'), 1000)
    when p_dari = 'basic' and p_ke = 'custom' then public.promo_price('upgrade') end;
$$;
revoke all on function public.harga_naik(text, text) from public, anon, authenticated;
grant execute on function public.harga_naik(text, text) to service_role;

create or replace function public.get_site_settings() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from public.site_settings
  where key in ('prices', 'packages', 'contact', 'announcement', 'testimonials', 'iklan');
$$;
create or replace function public.admin_set_setting(p_key text, p_value jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'bukan admin'; end if;
  if p_key not in ('prices', 'packages', 'contact', 'announcement', 'testimonials', 'iklan', 'gratis') then raise exception 'pengaturan nggak dikenal'; end if;
  if p_key = 'prices' and (
    coalesce((p_value->>'normal')::int, 0) < 1000 or coalesce((p_value->>'custom')::int, 0) < 1000 or coalesce((p_value->>'upgrade')::int, 0) < 1000
  ) then raise exception 'harga minimal Rp1.000'; end if;
  insert into public.site_settings (key, value, updated_at) values (p_key, p_value, now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;

-- Isi game per paket. Premium: semuanya. Normal: tanpa pertanyaan Deep Talk sendiri. Gratis: juga tanpa tema, karakter lama, lagu, logo & surat.
create or replace function public.get_couple(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'status', case
      when not active then 'inactive'
      when paid_until is not null and paid_until < public.today_wib() then 'expired'
      else 'ok' end,
    'plan', plan,
    'content', case
      when active and (paid_until is null or paid_until >= public.today_wib()) then
        case plan
          when 'custom' then content
          when 'normal' then content - 'talkCustom'
          when 'free' then (content - 'talkCustom' - 'theme' - 'characters' - 'music' - 'letters' - 'finalLetter' - 'duoMessages') #- '{photos,icon}'
          else (content - 'theme' - 'characters' - 'music') #- '{photos,faces}' end
      end
  )
  from public.couples where slug = p_slug limit 1;
$$;

-- Daftar gratis: catatan buat ngebatesin (nggak nyimpen alamat IP asli, cuma sidiknya; kehapus sendiri habis 2 hari)
create table if not exists public.gratis_log (sidik text not null, at timestamptz not null default now());
create index if not exists gratis_log_idx on public.gratis_log (at, sidik);
alter table public.gratis_log enable row level security; -- tanpa policy: cuma lewat fungsi di bawah
create or replace function public.gratis_boleh(p_sidik text) returns text
language plpgsql security definer set search_path = public as $$
declare v jsonb := coalesce((select value from public.site_settings where key = 'gratis'), '{}');
begin
  if not coalesce((v->>'buka')::boolean, true) then return 'tutup'; end if;
  delete from public.gratis_log where at < now() - interval '2 days';
  if (select count(*) from public.gratis_log where at > now() - interval '1 day') >= coalesce((v->>'maks')::int, 1000) then return 'penuh'; end if;
  -- satu jaringan HP bisa dipakai banyak orang barengan, jadi batasnya longgar
  if (select count(*) from public.gratis_log where sidik = p_sidik and at > now() - interval '1 hour') >= 12 then return 'pelan'; end if;
  insert into public.gratis_log (sidik) values (p_sidik);
  return 'ya';
end $$;
revoke all on function public.gratis_boleh(text) from public, anon, authenticated;
grant execute on function public.gratis_boleh(text) to service_role;

-- 4. BONUS PREMIUM: bebas pilih 1 karakter + 1 hewan Legendary, sekali aja
create table if not exists public.bonus (
  couple_id uuid not null references public.couples (id) on delete cascade,
  jenis     text not null check (jenis in ('k', 'p')),
  item      text not null,
  at        timestamptz not null default now(),
  primary key (couple_id, jenis)
);
alter table public.bonus enable row level security; -- tanpa policy: cuma lewat fungsi di bawah
create or replace function public.bonus_klaim(p_slug text, p_item text) returns boolean
language plpgsql security definer set search_path = public as $$
declare cid uuid := public.active_couple_id(p_slug);
begin
  if cid is null or p_item !~ '^[kp]:' or public.toko_kelas(p_item) is distinct from 'legendary' then return false; end if;
  if (select plan from public.couples where id = cid) <> 'custom' then return false; end if;
  insert into public.bonus (couple_id, jenis, item) values (cid, left(p_item, 1), p_item) on conflict do nothing;
  return exists (select 1 from public.bonus where couple_id = cid and item = p_item);
end $$;
revoke all on function public.bonus_klaim(text, text) from public;
grant execute on function public.bonus_klaim(text, text) to anon, authenticated;

-- Yang udah kebuka buat pasangan ini (dibaca game-nya)
create or replace function public.milik_get(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'buka', coalesce((t.value->>'buka')::boolean, true),
    'harga', t.value - 'mulai' - 'buka',
    'lama', c.plan = 'custom' and c.created_at < (t.value->>'mulai')::timestamptz,
    'plan', c.plan,
    'naik', jsonb_build_object('normal', public.harga_naik(c.plan, 'normal'), 'custom', public.harga_naik(c.plan, 'custom')),
    'bonus', case when c.plan = 'custom' then coalesce((select jsonb_object_agg(b.jenis, b.item) from public.bonus b where b.couple_id = c.id), '{}'::jsonb) end,
    'beli', coalesce((select jsonb_agg(x.item) from (
        select o.item from public.orders o where o.couple_id = c.id and o.plan = 'toko' and o.status = 'paid' and o.item !~ '^(koin|paket):'
        union select b.item from public.bonus b where b.couple_id = c.id) x), '[]'::jsonb),
    'koin', coalesce((select jsonb_agg(jsonb_build_object('id', right(o.id, 8), 'n', split_part(o.item, ':', 2)::int) order by o.paid_at) from public.orders o where o.couple_id = c.id and o.plan = 'toko' and o.status = 'paid' and o.item like 'koin:%'), '[]'::jsonb))
  from public.couples c, public.site_settings t
  where c.id = public.active_couple_id(p_slug) and t.key = 'toko';
$$;
revoke all on function public.milik_get(text) from public;
grant execute on function public.milik_get(text) to anon, authenticated;

-- pet_save: Gratis cuma bisa lihat hewannya. Paket lama cuma kucing. Legendary cuma kalau lunas / bonus (yang lagi dipakai nggak diutak-atik)
create or replace function public.pet_save(p_slug text, p_state jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare cid uuid := public.active_couple_id(p_slug); pl text; lama jsonb; old_kind text; new_kind text := p_state->>'kind'; butuh text;
begin
  if cid is null or char_length(p_state::text) > 20000 then return false; end if;
  select plan into pl from public.couples where id = cid;
  select state into lama from public.pets where couple_id = cid;
  old_kind := lama->>'kind';
  if new_kind is not null and new_kind is distinct from old_kind and (pl = 'free' or (pl = 'basic' and new_kind <> 'kucing')) then return false; end if;
  for butuh in
    select v.baru from (values
      ('p:' || new_kind, 'p:' || old_kind),
      ('k:' || (p_state #>> '{rp,pasangan,h}'), 'k:' || (lama #>> '{rp,pasangan,h}')),
      ('k:' || (p_state #>> '{rp,pengirim,h}'), 'k:' || (lama #>> '{rp,pengirim,h}'))) v(baru, sebelum)
    where v.baru is distinct from v.sebelum and public.toko_kelas(v.baru) = 'legendary'
  loop
    if not exists (select 1 from public.orders where couple_id = cid and plan = 'toko' and status = 'paid' and item = butuh)
       and not exists (select 1 from public.bonus where couple_id = cid and item = butuh) then return false; end if;
  end loop;
  insert into public.pets (couple_id, state, updated_at) values (cid, p_state, now())
  on conflict (couple_id) do update set state = excluded.state, updated_at = now();
  return true;
end $$;

-- 5. 💬 CHAT BERDUA (Premium). Semua akses lewat fungsi: harus tau kode game-nya & paketnya Premium
create table if not exists public.chats (
  id         bigint generated always as identity primary key,
  couple_id  uuid not null references public.couples (id) on delete cascade,
  player     text not null check (player in ('pasangan', 'pengirim')),
  kind       text not null default 'teks' check (kind in ('teks', 'stiker', 'hapus')),
  body       text not null check (char_length(body) <= 600),
  created_at timestamptz not null default now()
);
create index if not exists chats_idx on public.chats (couple_id, id desc);
create table if not exists public.chat_reads (
  couple_id uuid not null references public.couples (id) on delete cascade,
  player    text not null check (player in ('pasangan', 'pengirim')),
  last_id   bigint not null default 0,
  primary key (couple_id, player)
);
alter table public.chats enable row level security;
alter table public.chat_reads enable row level security;
create or replace function public.chat_couple(p_slug text) returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.couples where id = public.active_couple_id(p_slug) and plan = 'custom';
$$;
revoke all on function public.chat_couple(text) from public, anon, authenticated;

-- p_after = cuma yang lebih baru dari nomor ini; p_before = muat yang lebih lama
create or replace function public.chat_list(p_slug text, p_after bigint default 0, p_before bigint default null, p_limit int default 40) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.chat_couple(p_slug) is null then null else jsonb_build_object(
    'pesan', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'p', x.player, 'k', x.kind, 'b', x.body, 't', x.created_at) order by x.id)
      from (select * from public.chats where couple_id = public.chat_couple(p_slug) and id > coalesce(p_after, 0) and (p_before is null or id < p_before)
            order by id desc limit greatest(1, least(coalesce(p_limit, 40), 100))) x), '[]'::jsonb),
    'baca', coalesce((select jsonb_object_agg(player, last_id) from public.chat_reads where couple_id = public.chat_couple(p_slug)), '{}'::jsonb)) end;
$$;
create or replace function public.chat_send(p_slug text, p_player text, p_kind text, p_body text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cid uuid := public.chat_couple(p_slug); r public.chats; isi text := btrim(coalesce(p_body, ''));
begin
  if cid is null then return jsonb_build_object('error', 'paket'); end if;
  if p_player not in ('pasangan', 'pengirim') or p_kind not in ('teks', 'stiker') or isi = '' or char_length(isi) > 600 then return jsonb_build_object('error', 'isi'); end if;
  if (select count(*) from public.chats where couple_id = cid and player = p_player and created_at > now() - interval '1 minute') >= 40 then return jsonb_build_object('error', 'pelan'); end if;
  insert into public.chats (couple_id, player, kind, body) values (cid, p_player, p_kind, isi) returning * into r;
  if r.id % 100 = 0 then -- yang disimpen 5.000 pesan terakhir
    delete from public.chats where couple_id = cid and id < (select id from public.chats where couple_id = cid order by id desc offset 5000 limit 1);
  end if;
  return jsonb_build_object('id', r.id, 'p', r.player, 'k', r.kind, 'b', r.body, 't', r.created_at);
end $$;
create or replace function public.chat_baca(p_slug text, p_player text, p_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare cid uuid := public.chat_couple(p_slug);
begin
  if cid is null or p_player not in ('pasangan', 'pengirim') then return false; end if;
  insert into public.chat_reads (couple_id, player, last_id) values (cid, p_player, p_id)
  on conflict (couple_id, player) do update set last_id = greatest(public.chat_reads.last_id, excluded.last_id);
  return true;
end $$;
-- Tarik pesan sendiri: isinya beneran kehapus, yang tersisa cuma tandanya
create or replace function public.chat_hapus(p_slug text, p_player text, p_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.chats set kind = 'hapus', body = '' where id = p_id and couple_id = public.chat_couple(p_slug) and player = p_player;
  return found;
end $$;
revoke all on function public.chat_list(text, bigint, bigint, int) from public;
revoke all on function public.chat_send(text, text, text, text) from public;
revoke all on function public.chat_baca(text, text, bigint) from public;
revoke all on function public.chat_hapus(text, text, bigint) from public;
grant execute on function public.chat_list(text, bigint, bigint, int) to anon, authenticated;
grant execute on function public.chat_send(text, text, text, text) to anon, authenticated;
grant execute on function public.chat_baca(text, text, bigint) to anon, authenticated;
grant execute on function public.chat_hapus(text, text, bigint) to anon, authenticated;

-- 6. Statistik: nama hitungan baru
create or replace function public.track_event(p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_name not in ('landing_view', 'try_click', 'paket_open', 'bayar_view', 'bayar_submit', 'bayar_paid', 'game_open', 'upgrade_click',
    'gratis_jadi', 'naik_buka', 'iklan_tampil', 'iklan_klik') then return; end if;
  insert into public.event_counts (day, name, n) values ((now() at time zone 'Asia/Jakarta')::date, p_name, 1)
  on conflict (day, name) do update set n = public.event_counts.n + 1;
end $$;

-- 7. Daftar pesanan di /owner ikut nampilin barangnya
drop function if exists public.admin_list_orders();
create function public.admin_list_orders()
returns table (id text, plan text, amount integer, email text, names jsonb, status text, pay_status text,
               slug text, note text, claimed integer, created_at timestamptz, paid_at timestamptz, promo_code text, item text)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'bukan admin'; end if;
  return query
    select o.id, o.plan, o.amount, o.email, o.names, o.status, o.pay_status, o.slug, o.note, o.claimed, o.created_at, o.paid_at, o.promo_code, o.item
    from public.orders o order by o.created_at desc limit 200;
end $$;
revoke all on function public.admin_list_orders() from public;
grant execute on function public.admin_list_orders() to authenticated;
notify pgrst, 'reload schema';

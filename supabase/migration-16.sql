-- Love Quest — tahap 16: PIN buat buka game. Link yang bocor nggak bisa dibuka orang yang nggak tau PIN-nya.
-- Jalankan SEKALI di Supabase → SQL Editor (setelah migration-15.sql), SETELAH versi web v104 online. Aman kalau kejalanin dua kali.
-- Nggak ada edge function yang perlu di-deploy ulang.
--
-- Cara kerjanya:
--  • Tiap game punya 1 PIN 6 angka. Pembelinya lihat, ganti & kirim PIN-nya dari CMS.
--  • Pertama buka link → masukin PIN sekali → HP itu dapat kunci acak, habis itu nggak ditanya lagi. Yang disimpan di sini cuma sidiknya.
--  • Kuncinya dikirim lewat header x-lq-kunci. Semua fungsi game lewat active_couple_id(), jadi ikut kekunci semua.
--  • Game yang dibeli SETELAH migrasi ini otomatis punya PIN. Game lama tetap kebuka kayak biasa sampai pembelinya nyalain PIN di CMS.

create extension if not exists pgcrypto with schema extensions;

-- garam = rahasia buat nama ruang online (nggak pernah dikirim ke HP)
insert into public.site_settings (key, value) values ('kunci', jsonb_build_object('garam', encode(extensions.gen_random_bytes(24), 'hex')))
on conflict (key) do nothing;

create table if not exists public.kunci_game (
  couple_id  uuid primary key references public.couples (id) on delete cascade,
  pin        text not null check (pin ~ '^[0-9]{6}$'),  -- bisa dilihat pembelinya di CMS biar gampang dibagiin lagi
  salah      int not null default 0,
  salah_at   timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.hp_masuk (
  sidik      text primary key,                          -- sha256 dari kunci di HP-nya
  couple_id  uuid not null references public.couples (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists hp_masuk_idx on public.hp_masuk (couple_id, created_at desc);
-- Nama & foto muka yang diganti sendiri sama pasangannya dari dalam game (dipakai duluan dibanding isi CMS)
create table if not exists public.profil_pasangan (
  couple_id  uuid primary key references public.couples (id) on delete cascade,
  nama       text check (nama is null or char_length(nama) between 1 and 20),
  muka       text check (muka is null or char_length(muka) <= 200000),
  updated_at timestamptz not null default now()
);
alter table public.kunci_game enable row level security; -- tanpa policy: cuma lewat fungsi di bawah
alter table public.hp_masuk enable row level security;
alter table public.profil_pasangan enable row level security;
revoke all on public.kunci_game, public.hp_masuk, public.profil_pasangan from anon, authenticated;

-- ---------- Bagian dalam (nggak bisa dipanggil dari web) ----------
create or replace function public.pin_acak() returns text language sql volatile set search_path = public as $$
  select lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
$$;
-- Game baru langsung punya PIN
create or replace function public.couples_kasih_pin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.kunci_game (couple_id, pin) values (new.id, public.pin_acak()) on conflict do nothing;
  return new;
end $$;
drop trigger if exists couples_pin on public.couples;
create trigger couples_pin after insert on public.couples for each row execute function public.couples_kasih_pin();

create or replace function public.game_boleh(p_couple uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(current_setting('role', true), '') = 'service_role' -- edge function (checkout)
      or coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'service_role'
      or not exists (select 1 from public.kunci_game where couple_id = p_couple)
      or exists (select 1 from public.hp_masuk where couple_id = p_couple
           and sidik = encode(extensions.digest(coalesce(nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-lq-kunci', ''), 'sha256'), 'hex'));
$$;
-- Kunci baru buat satu HP. Paling banyak 20 HP per game, yang paling lama kegeser.
create or replace function public.hp_baru(p_couple uuid) returns text
language plpgsql security definer set search_path = public as $$
declare k text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  insert into public.hp_masuk (sidik, couple_id) values (encode(extensions.digest(k, 'sha256'), 'hex'), p_couple);
  delete from public.hp_masuk where sidik in (select sidik from public.hp_masuk where couple_id = p_couple order by created_at desc, sidik offset 20);
  return k;
end $$;
-- Isi CMS + nama & foto yang diganti sendiri sama pasangannya
create or replace function public.isi_lengkap(p_isi jsonb, p_nama text, p_muka text) returns jsonb
language sql immutable set search_path = public as $$
  select p_isi
    || case when p_nama is null then '{}'::jsonb else jsonb_build_object('names',
         case when jsonb_typeof(p_isi->'names') = 'object' then p_isi->'names' else '{}'::jsonb end || jsonb_build_object('pasangan', p_nama)) end
    || case when p_muka is null then '{}'::jsonb else jsonb_build_object('photos',
         case when jsonb_typeof(p_isi->'photos') = 'object' then p_isi->'photos' else '{}'::jsonb end
         || jsonb_build_object('faces', case when jsonb_typeof(p_isi#>'{photos,faces}') = 'object' then p_isi#>'{photos,faces}' else '{}'::jsonb end || jsonb_build_object('pasangan', p_muka))) end;
$$;
revoke all on function public.pin_acak() from public, anon, authenticated;
revoke all on function public.couples_kasih_pin() from public, anon, authenticated;
revoke all on function public.game_boleh(uuid) from public, anon, authenticated;
revoke all on function public.hp_baru(uuid) from public, anon, authenticated;
revoke all on function public.isi_lengkap(jsonb, text, text) from public, anon, authenticated;

-- ---------- Semua fungsi game (streak, pet, chat, toko, notifikasi) lewat sini ----------
create or replace function public.active_couple_id(p_slug text) returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.couples
   where slug = p_slug and active and (paid_until is null or paid_until >= public.today_wib()) and public.game_boleh(id)
   limit 1;
$$;
revoke all on function public.active_couple_id(text) from public, anon, authenticated; -- cuma dipakai fungsi lain & edge function
grant execute on function public.active_couple_id(text) to service_role;

-- Isi game. Belum masukin PIN → status 'pin', yang dikirim cuma nama & karakter buat halaman PIN-nya.
create or replace function public.get_couple(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
      'status', case when not c.active then 'inactive' when not c.hidup then 'expired' when not c.boleh then 'pin' else 'ok' end,
      'plan', c.plan,
      'content', case when c.hidup and c.boleh then
        case c.plan
          when 'custom' then c.isi
          when 'normal' then c.isi - 'talkCustom'
          when 'free' then (c.isi - 'talkCustom' - 'theme' - 'characters' - 'music' - 'letters' - 'finalLetter' - 'duoMessages') #- '{photos,icon}'
          else (c.isi - 'theme' - 'characters' - 'music') #- '{photos,faces}' end end)
    || case
      when c.hidup and not c.boleh then jsonb_build_object('depan', jsonb_build_object('names', c.isi->'names', 'siapa', c.isi->'siapa', 'rupa', c.isi->'rupa'))
      when c.hidup and c.berpin then jsonb_build_object('kunci', jsonb_build_object('ruang',
        left(encode(extensions.hmac(c.id::text, coalesce((select value->>'garam' from public.site_settings where key = 'kunci'), ''), 'sha256'), 'hex'), 20)))
      else '{}'::jsonb end
  from (select x.id, x.plan, x.active, x.active and (x.paid_until is null or x.paid_until >= public.today_wib()) as hidup, public.game_boleh(x.id) as boleh,
               exists (select 1 from public.kunci_game g where g.couple_id = x.id) as berpin, public.isi_lengkap(x.content, p.nama, p.muka) as isi
        from public.couples x left join public.profil_pasangan p on p.couple_id = x.id where x.slug = p_slug limit 1) c;
$$;
revoke all on function public.get_couple(text) from public;
grant execute on function public.get_couple(text) to anon, authenticated;

-- Masih boleh buka? (dicek pas game-nya dibuka lagi dari latar belakang)
create or replace function public.game_cek(p_slug text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select public.game_boleh(id) from public.couples where slug = p_slug), true);
$$;

-- ---------- Masuk ----------
-- PIN bener → kunci buat HP itu. 8x salah → tunggu 10 menit.
create or replace function public.game_masuk(p_slug text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g public.kunci_game;
begin
  select k.* into g from public.kunci_game k join public.couples c on c.id = k.couple_id where c.slug = p_slug for update of k;
  if not found then return jsonb_build_object('error', 'tanpa'); end if;
  if g.salah >= 8 and g.salah_at > now() - interval '10 minutes' then return jsonb_build_object('error', 'tunggu'); end if;
  if coalesce(p_pin, '') <> g.pin then
    update public.kunci_game set salah = case when salah_at > now() - interval '10 minutes' then salah + 1 else 1 end, salah_at = now() where couple_id = g.couple_id;
    return jsonb_build_object('error', 'salah');
  end if;
  update public.kunci_game set salah = 0, salah_at = null where couple_id = g.couple_id;
  return jsonb_build_object('kunci', public.hp_baru(g.couple_id));
end $$;
-- Pembeli yang lagi login di CMS nggak perlu PIN
create or replace function public.game_masuk_pembeli(p_slug text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  select id into cid from public.couples where slug = p_slug and owner = auth.uid();
  if cid is null then return jsonb_build_object('error', 'bukan'); end if;
  return jsonb_build_object('kunci', public.hp_baru(cid));
end $$;

-- ---------- Pasangan ganti nama & foto karakternya dari dalam game (cuma HP yang udah masukin PIN) ----------
create or replace function public.profil_ganti(p_slug text, p_nama text default null, p_muka text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare cid uuid := public.active_couple_id(p_slug); n text := nullif(btrim(regexp_replace(coalesce(p_nama, ''), '\s+', ' ', 'g')), '');
begin
  if cid is null or not exists (select 1 from public.kunci_game where couple_id = cid) then return false; end if;
  if n is null and p_muka is null then return false; end if;
  if n is not null and (char_length(n) > 20 or n ~ '[<>"&\\]') then return false; end if;
  if p_muka is not null and (char_length(p_muka) > 200000 or p_muka !~ '^data:image/(jpeg|webp);base64,[A-Za-z0-9+/]+=*$') then return false; end if;
  insert into public.profil_pasangan (couple_id, nama, muka) values (cid, n, p_muka)
  on conflict (couple_id) do update set nama = coalesce(excluded.nama, public.profil_pasangan.nama), muka = coalesce(excluded.muka, public.profil_pasangan.muka), updated_at = now();
  if n is not null then update public.couples set content = public.isi_lengkap(content, n, null) where id = cid; end if; -- notifikasi & CMS ngambil nama dari sini
  return true;
end $$;

-- ---------- CMS (pembeli yang lagi login) ----------
create or replace function public.pin_lihat() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pin', g.pin, 'nama', p.nama, 'muka', p.muka)
  from public.couples c left join public.kunci_game g on g.couple_id = c.id left join public.profil_pasangan p on p.couple_id = c.id where c.owner = auth.uid();
$$;
-- PIN baru (atau nyalain PIN di game lama): semua HP harus masukin PIN-nya. null = PIN dimatiin.
create or replace function public.pin_simpan(p_pin text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  select id into cid from public.couples where owner = auth.uid();
  if cid is null then return jsonb_build_object('error', 'bukan'); end if;
  if p_pin is not null and p_pin !~ '^[0-9]{6}$' then return jsonb_build_object('error', 'pin'); end if;
  if p_pin is null then delete from public.kunci_game where couple_id = cid;
  else
    insert into public.kunci_game (couple_id, pin) values (cid, p_pin)
    on conflict (couple_id) do update set pin = excluded.pin, salah = 0, salah_at = null, updated_at = now();
  end if;
  delete from public.hp_masuk where couple_id = cid;
  return public.pin_lihat();
end $$;
-- Pembeli ganti nama / foto pasangannya di CMS: yang dari dalam game nggak dipakai lagi
create or replace function public.profil_lepas(p_nama boolean, p_muka boolean) returns void
language sql security definer set search_path = public as $$
  update public.profil_pasangan set nama = case when p_nama then null else nama end, muka = case when p_muka then null else muka end, updated_at = now()
  where couple_id = (select id from public.couples where owner = auth.uid());
$$;

revoke all on function public.game_cek(text) from public;
revoke all on function public.game_masuk(text, text) from public;
revoke all on function public.profil_ganti(text, text, text) from public;
grant execute on function public.game_cek(text) to anon, authenticated;
grant execute on function public.game_masuk(text, text) to anon, authenticated;
grant execute on function public.profil_ganti(text, text, text) to anon, authenticated;
revoke all on function public.game_masuk_pembeli(text) from public, anon;
revoke all on function public.pin_lihat() from public, anon;
revoke all on function public.pin_simpan(text) from public, anon;
revoke all on function public.profil_lepas(boolean, boolean) from public, anon;
grant execute on function public.game_masuk_pembeli(text) to authenticated;
grant execute on function public.pin_lihat() to authenticated;
grant execute on function public.pin_simpan(text) to authenticated;
grant execute on function public.profil_lepas(boolean, boolean) to authenticated;
notify pgrst, 'reload schema';

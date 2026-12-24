-- Love Quest — tahap 14: data buat Meta Pixel / Conversions API di pesanan (cookie _fbp/_fbc, IP & browser pembeli).
-- Dipakai edge function "checkout" buat ngirim "Purchase" ke Meta pas lunas. Jalankan SEKALI di Supabase → SQL Editor.
alter table public.orders add column if not exists meta jsonb;

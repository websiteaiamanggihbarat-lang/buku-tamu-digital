-- ==============================================================================
-- Script SQL Opsional: Hapus Kolom nomor_whatsapp dari tabel public.buku_tamu
-- ==============================================================================
-- Jalankan script ini di Supabase Dashboard -> SQL Editor HANYA JIKA Anda
-- benar-benar ingin menghapus kolom nomor_whatsapp dari tabel database Supabase.
-- ==============================================================================

ALTER TABLE public.buku_tamu DROP COLUMN IF EXISTS nomor_whatsapp;

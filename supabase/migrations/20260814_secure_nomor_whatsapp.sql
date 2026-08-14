-- ==============================================================================
-- Migration: Amankan Kolom nomor_whatsapp dari Akses Publik (Anon)
-- ==============================================================================
-- Script ini mengatur Column-Level Privileges pada tabel public.buku_tamu
-- agar role 'anon' (tamu/public) HANYA dapat membaca kolom publik (id, nama, alamat, foto_path, created_at)
-- dan TIDAK dapat membaca kolom private 'nomor_whatsapp'.
-- Role 'authenticated' (Admin) tetap dapat membaca seluruh kolom.
-- ==============================================================================

-- 1. Revoke hak SELECT pada seluruh tabel dari role anon
REVOKE SELECT ON TABLE public.buku_tamu FROM anon;

-- 2. Berikan hak SELECT eksplisit hanya pada kolom publik untuk role anon
GRANT SELECT (
  id,
  nama,
  alamat,
  foto_path,
  created_at
) ON TABLE public.buku_tamu TO anon;

-- 3. Pastikan role authenticated (Admin) tetap memiliki akses SELECT ke seluruh kolom
GRANT SELECT ON TABLE public.buku_tamu TO authenticated;

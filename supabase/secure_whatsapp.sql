-- ==============================================================================
-- SQL Script: Amankan Kolom nomor_whatsapp dari Akses Publik (Anon)
-- ==============================================================================
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- ==============================================================================

REVOKE SELECT ON TABLE public.buku_tamu FROM anon;

GRANT SELECT (
  id,
  nama,
  alamat,
  foto_path,
  created_at
) ON TABLE public.buku_tamu TO anon;

GRANT SELECT ON TABLE public.buku_tamu TO authenticated;

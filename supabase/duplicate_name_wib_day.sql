-- ==============================================================================
-- SQL Migration & Diagnosis Script: Enforcement Nama Unik Per Hari WIB (Excluding Alamat)
-- ==============================================================================
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- PENTING: Alamat SAMA SEKALI TIDAK DIGUNAKAN dalam penentuan duplikat.
-- Kombinasi unik HANYA: normalize_guest_name(nama) + visit_date_wib.
-- ==============================================================================

-- 1. Hapus Index Lama yang Salah (Jika Pernah Dibuat dengan Alamat)
DROP INDEX IF EXISTS public.buku_tamu_unique_name_alamat_per_wib_day;
DROP INDEX IF EXISTS public.buku_tamu_nama_alamat_visit_date_idx;

-- 2. Tambahkan kolom internal visit_date_wib (jika belum ada)
ALTER TABLE public.buku_tamu
ADD COLUMN IF NOT EXISTS visit_date_wib DATE;

-- 3. Backfill data existing (konversi created_at UTC ke tanggal Asia/Jakarta)
UPDATE public.buku_tamu
SET visit_date_wib = (created_at AT TIME ZONE 'Asia/Jakarta')::date
WHERE visit_date_wib IS NULL;

-- 4. Buat Database Function Immutable untuk Normalisasi Nama Tamu
CREATE OR REPLACE FUNCTION public.normalize_guest_name(input_name text)
RETURNS text AS $$
BEGIN
  IF input_name IS NULL THEN
    RETURN '';
  END IF;
  RETURN lower(regexp_replace(btrim(input_name), '\s+', ' ', 'g'));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 5. Buat Function & Trigger BEFORE INSERT OR UPDATE untuk Mengisi visit_date_wib Otomatis
CREATE OR REPLACE FUNCTION public.set_buku_tamu_visit_date_wib()
RETURNS TRIGGER AS $$
BEGIN
  NEW.visit_date_wib := (COALESCE(NEW.created_at, now()) AT TIME ZONE 'Asia/Jakarta')::date;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_visit_date_wib ON public.buku_tamu;

CREATE TRIGGER trigger_set_visit_date_wib
BEFORE INSERT OR UPDATE OF created_at
ON public.buku_tamu
FOR EACH ROW
EXECUTE FUNCTION public.set_buku_tamu_visit_date_wib();

-- 6. RPC Pre-check Function untuk Frontend (HANYA MEMBANDINGKAN NAMA & TANGGAL WIB, ALAMAT ABAIKAN)
CREATE OR REPLACE FUNCTION public.guest_name_submitted_today(p_name text)
RETURNS boolean AS $$
DECLARE
  today_wib date;
  is_exists boolean;
BEGIN
  today_wib := (now() AT TIME ZONE 'Asia/Jakarta')::date;
  SELECT EXISTS (
    SELECT 1 FROM public.buku_tamu
    WHERE public.normalize_guest_name(nama) = public.normalize_guest_name(p_name)
      AND visit_date_wib = today_wib
  ) INTO is_exists;

  RETURN is_exists;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.guest_name_submitted_today(text) TO anon, authenticated;

-- ==============================================================================
-- QUERY DIAGNOSIS DUPLIKAT EXISTING (Jalankan query ini terlebih dahulu)
-- ==============================================================================
-- GROUP BY HANYA memuat normalize_guest_name(nama) dan visit_date_wib (TANPA ALAMAT)
-- ==============================================================================
SELECT
  public.normalize_guest_name(nama) AS normalized_name,
  visit_date_wib,
  COUNT(*) AS jumlah
FROM public.buku_tamu
GROUP BY
  public.normalize_guest_name(nama),
  visit_date_wib
HAVING COUNT(*) > 1
ORDER BY
  visit_date_wib DESC,
  normalized_name ASC;

-- 7. UNIQUE INDEX (Jalankan bagian ini setelah query diagnosis di atas dipastikan 0 rows / bersih)
CREATE UNIQUE INDEX IF NOT EXISTS buku_tamu_unique_name_per_wib_day
ON public.buku_tamu (
  public.normalize_guest_name(nama),
  visit_date_wib
);

-- ==============================================================================
-- QUERY VERIFIKASI INDEX DATABASE REMOTE
-- ==============================================================================
-- Jalankan query ini untuk memastikan index buku_tamu_unique_name_per_wib_day
-- benar-benar sudah ada dan TIDAK memuat kolom alamat:
-- ==============================================================================
-- SELECT indexname, indexdef FROM pg_indexes
-- WHERE schemaname = 'public' AND tablename = 'buku_tamu' ORDER BY indexname;

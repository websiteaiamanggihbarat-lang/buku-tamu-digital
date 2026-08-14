-- ==============================================================================
-- Migration: Duplicate Name Per WIB Day Enforcement (Excluding Alamat)
-- ==============================================================================

DROP INDEX IF EXISTS public.buku_tamu_unique_name_alamat_per_wib_day;
DROP INDEX IF EXISTS public.buku_tamu_nama_alamat_visit_date_idx;

ALTER TABLE public.buku_tamu
ADD COLUMN IF NOT EXISTS visit_date_wib DATE;

UPDATE public.buku_tamu
SET visit_date_wib = (created_at AT TIME ZONE 'Asia/Jakarta')::date
WHERE visit_date_wib IS NULL;

CREATE OR REPLACE FUNCTION public.normalize_guest_name(input_name text)
RETURNS text AS $$
BEGIN
  IF input_name IS NULL THEN
    RETURN '';
  END IF;
  RETURN lower(regexp_replace(btrim(input_name), '\s+', ' ', 'g'));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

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

CREATE UNIQUE INDEX IF NOT EXISTS buku_tamu_unique_name_per_wib_day
ON public.buku_tamu (
  public.normalize_guest_name(nama),
  visit_date_wib
);

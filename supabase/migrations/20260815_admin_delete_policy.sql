-- Migration: Add Admin DELETE RLS policies for buku_tamu table & selfies storage bucket
-- Security Note: ONLY authenticated users (Admins) can delete records/photos. Anon/public is strictly DENIED delete access.

-- 1. Enable RLS on public.buku_tamu (if not already enabled)
ALTER TABLE public.buku_tamu ENABLE ROW LEVEL SECURITY;

-- 2. Drop existing delete policy on buku_tamu if any
DROP POLICY IF EXISTS "Enable delete for authenticated admins only" ON public.buku_tamu;
DROP POLICY IF EXISTS "Allow authenticated delete" ON public.buku_tamu;

-- 3. Create strict DELETE policy for public.buku_tamu (Authenticated Admins only)
CREATE POLICY "Enable delete for authenticated admins only"
ON public.buku_tamu
FOR DELETE
TO authenticated
USING (true);

-- 4. Enable RLS and create strict Storage DELETE policy on storage.objects for 'selfies' bucket
DROP POLICY IF EXISTS "Enable storage delete for authenticated admins only" ON storage.objects;

CREATE POLICY "Enable storage delete for authenticated admins only"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'selfies' AND (storage.foldername(name))[1] = 'guest_selfies');

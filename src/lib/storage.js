import { supabase } from './supabase'

/**
 * Membentuk Public URL lengkap dari path relatif di bucket 'selfies'
 * @param {string} path - Path relatif file di Storage (misal: 'guest_selfies/abc.jpg')
 * @returns {string|null} Public URL gambar atau null jika path kosong
 */
export function getSelfiePublicUrl(path) {
  if (!path) return null

  const { data } = supabase.storage
    .from('selfies')
    .getPublicUrl(path)

  return data?.publicUrl ?? null
}

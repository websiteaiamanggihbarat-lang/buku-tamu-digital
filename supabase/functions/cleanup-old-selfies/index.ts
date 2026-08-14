// ==============================================================================
// Supabase Edge Function: cleanup-old-selfies
// ==============================================================================
// Dijalankan secara otomatis melalui Supabase Cron Job (sekali sehari)
// untuk menghapus objek foto selfie pada Storage bucket 'selfies' yang usianya
// sudah lebih dari 3 hari, lalu mengeset `foto_path = NULL` pada tabel public.buku_tamu.
//
// PENTING: Row data kunjungan (nama, alamat, nomor_whatsapp, created_at)
// TIDAK DIHAPUS dan TETAP DISIMPAN PERMANEN.
// ==============================================================================

import { createClient } from 'npm:@supabase/supabase-js@2'

Deno.serve(async (req: Request) => {
  // Hanya menerima HTTP Method POST
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({
        error: 'Method Not Allowed',
      }),
      {
        status: 405,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
  }

  try {
    // 1. Verifikasi Header Authentication Shared Cleanup Secret
    const cleanupSecretEnv = Deno.env.get('CLEANUP_WEBHOOK_SECRET')
    const incomingSecret = req.headers.get('x-cleanup-secret')

    if (!cleanupSecretEnv || incomingSecret !== cleanupSecretEnv) {
      console.warn('Unauthorized cleanup request: secret mismatch')
      return new Response(
        JSON.stringify({
          error: 'Unauthorized',
        }),
        {
          status: 401,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )
    }

    // 2. Inisialisasi Supabase Admin Client menggunakan SUPABASE_SECRET_KEYS
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const secretKeysRaw = Deno.env.get('SUPABASE_SECRET_KEYS')

    if (!supabaseUrl || !secretKeysRaw) {
      console.error('Supabase server configuration is unavailable')
      return new Response(
        JSON.stringify({
          error: 'Server configuration error',
        }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )
    }

    let secretKeys: any
    try {
      secretKeys = JSON.parse(secretKeysRaw)
    } catch {
      console.error('SUPABASE_SECRET_KEYS is invalid')
      return new Response(
        JSON.stringify({
          error: 'Server configuration error',
        }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )
    }

    const secretKey = secretKeys?.default
    if (!secretKey) {
      console.error('Default Supabase secret key is unavailable')
      return new Response(
        JSON.stringify({
          error: 'Server configuration error',
        }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )
    }

    const supabaseAdmin = createClient(supabaseUrl, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    // 3. Kalkulasi Cutoff Timestamp (3 Hari Lalu)
    const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000
    const cutoffISO = new Date(Date.now() - THREE_DAYS_MS).toISOString()

    console.log(`Starting selfie cleanup task for records created before: ${cutoffISO}`)

    // 4. Query record buku_tamu yang lebih dari 3 hari dan foto_path masih ada (Oldest first, limit 500)
    const { data: expiredRecords, error: queryError } = await supabaseAdmin
      .from('buku_tamu')
      .select('id, foto_path, created_at')
      .lt('created_at', cutoffISO)
      .not('foto_path', 'is', null)
      .order('created_at', { ascending: true })
      .limit(500)

    if (queryError) {
      console.error('Failed to query expired selfie records:', queryError)
      return new Response(
        JSON.stringify({
          error: 'Failed to query expired selfie records',
        }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )
    }

    const records = expiredRecords ?? []
    console.log(`Found ${records.length} expired selfie record(s) to cleanup.`)

    // Jika tidak ada record yang expired
    if (records.length === 0) {
      return new Response(
        JSON.stringify({
          ok: true,
          records_found: 0,
          storage_objects_deleted: 0,
          database_rows_updated: 0,
          failed_operations: 0,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )
    }

    let deletedStorageCount = 0
    let updatedDatabaseCount = 0
    let failedCount = 0

    // 5. Iterasi dan lakukan pembersihan (Storage Delete -> DB Update foto_path = NULL)
    for (const record of records) {
      if (!record.foto_path) continue

      try {
        // Step 5A: Hapus file dari Supabase Storage (bucket 'selfies')
        const { error: removeStorageError } = await supabaseAdmin.storage
          .from('selfies')
          .remove([record.foto_path])

        if (removeStorageError) {
          console.error(`Failed to remove storage object:`, removeStorageError)
          failedCount++
          continue
        }
        deletedStorageCount++

        // Step 5B: SET foto_path = NULL pada tabel buku_tamu (Row database TIDAK dihapus!)
        const { error: updateDbError } = await supabaseAdmin
          .from('buku_tamu')
          .update({ foto_path: null })
          .eq('id', record.id)

        if (updateDbError) {
          console.error(`Failed to set foto_path to NULL for row ID ${record.id}:`, updateDbError)
          failedCount++
        } else {
          updatedDatabaseCount++
        }
      } catch (err) {
        console.error(`Exception cleaning record ID ${record.id}:`, err)
        failedCount++
      }
    }

    const summary = {
      ok: failedCount === 0,
      cutoff_date: cutoffISO,
      records_found: records.length,
      storage_objects_deleted: deletedStorageCount,
      database_rows_updated: updatedDatabaseCount,
      failed_operations: failedCount,
    }

    const statusCode = failedCount === 0 ? 200 : 500

    if (failedCount === 0) {
      console.log('Selfie cleanup task completed successfully:', summary)
    } else {
      console.warn('Selfie cleanup task completed with failures:', summary)
    }

    return new Response(JSON.stringify(summary), {
      status: statusCode,
      headers: {
        'Content-Type': 'application/json',
      },
    })
  } catch (err: any) {
    console.error(
      'Unhandled cleanup error:',
      err instanceof Error ? err.message : 'Unknown error'
    )
    return new Response(
      JSON.stringify({
        error: 'Internal Server Error',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
  }
})

/**
 * Utility modul penanganan waktu zona WIB (Asia/Jakarta) & Normalisasi Nama Tamu
 */

/**
 * Mendapatkan tanggal hari ini dalam format YYYY-MM-DD berdasarkan zona waktu Asia/Jakarta.
 */
export function getTodayWIB() {
  const now = new Date()
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = formatter.formatToParts(now)
  const year = parts.find((p) => p.type === 'year').value
  const month = parts.find((p) => p.type === 'month').value
  const day = parts.find((p) => p.type === 'day').value
  return `${year}-${month}-${day}`
}

/**
 * Normalisasi nama tamu (trim, hapus multiple whitespace, case-insensitive).
 * @param {string} value
 */
export function normalizeGuestName(value) {
  if (!value) return ''
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

/**
 * Menghasilkan timestamp ISO UTC rentang awal (00:00:00) dan akhir hari (23:59:59.999) WIB.
 * @param {string} dateString - Tanggal dalam format YYYY-MM-DD
 */
export function getWIBDayRange(dateString) {
  if (!dateString) {
    dateString = getTodayWIB()
  }
  const start = new Date(`${dateString}T00:00:00.000+07:00`).toISOString()
  const end = new Date(`${dateString}T23:59:59.999+07:00`).toISOString()
  return { start, end }
}

/**
 * Memformat timestamp database menjadi string lokal DD/MM/YYYY HH:mm:ss WIB.
 * @param {string|Date} timestamp
 */
export function formatDateTimeWIB(timestamp) {
  if (!timestamp) return '-'
  const date = new Date(timestamp)
  const formatter = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  const formatted = formatter.format(date).replace(/\./g, ':')
  return `${formatted} WIB`
}

/**
 * Memformat objek Date menjadi jam realtime HH:mm:ss WIB.
 * @param {Date} [date=new Date()]
 */
export function formatTimeWIB(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  const formatted = formatter.format(date).replace(/\./g, ':')
  return `${formatted} WIB`
}

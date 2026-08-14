import { useState, useEffect, useRef } from 'react'
import Header from '../components/Header'
import LoginModal from '../components/LoginModal'
import AmbientBackground from '../components/AmbientBackground'
import { supabase } from '../lib/supabase'
import { getTodayWIB, getWIBDayRange, formatDateTimeWIB, formatTimeWIB } from '../lib/dateTime'
import { useAuth } from '../context/AuthContext'
import { Download, Calendar, Users, Clock, BarChart3, Trash2, LoaderCircle } from 'lucide-react'

// Helper untuk menghasilkan 7 hari terakhir dalam zona waktu WIB
const getLast7DaysWIB = () => {
  const result = []
  const todayWIBStr = getTodayWIB()
  const [year, month, day] = todayWIBStr.split('-').map(Number)
  const baseDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0))

  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

  for (let i = 6; i >= 0; i--) {
    const d = new Date(baseDate)
    d.setDate(d.getDate() - i)

    const y = d.getUTCFullYear()
    const m = String(d.getUTCMonth() + 1).padStart(2, '0')
    const dateNum = String(d.getUTCDate()).padStart(2, '0')
    const dateStr = `${y}-${m}-${dateNum}`

    result.push({
      dateStr,
      dayName: dayNames[d.getUTCDay()],
      dateLabel: `${dateNum}/${m}`,
      isToday: i === 0,
    })
  }
  return result
}

export default function DashboardPage() {
  const { isAdmin } = useAuth()

  const [loginOpen, setLoginOpen] = useState(false)
  const [filterTanggal, setFilterTanggal] = useState(getTodayWIB())
  const [timeWIB, setTimeWIB] = useState(formatTimeWIB())
  const [dataTamu, setDataTamu] = useState([])
  const [stats, setStats] = useState({
    totalHariIni: 0,
    totalSemua: 0,
  })
  const [chartData, setChartData] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  // State khusus Modal Konfirmasi Hapus Data Tamu (Khusus Admin)
  const [deletingGuest, setDeletingGuest] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // Direct DOM Pointer Movements Handler (Zero React Rerenders on PointerMove)
  const handleCardPointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const rotateX = ((y - centerY) / centerY) * -0.7
    const rotateY = ((x - centerX) / centerX) * 0.7

    e.currentTarget.style.setProperty('--mouse-x', `${x}px`)
    e.currentTarget.style.setProperty('--mouse-y', `${y}px`)
    e.currentTarget.style.setProperty('--tilt-x', `${rotateX}deg`)
    e.currentTarget.style.setProperty('--tilt-y', `${rotateY}deg`)
  }

  const handleCardPointerLeave = (e) => {
    e.currentTarget.style.setProperty('--tilt-x', '0deg')
    e.currentTarget.style.setProperty('--tilt-y', '0deg')
  }

  // Ref untuk menyimpan filterTanggal terbaru agar dibaca oleh callback Realtime
  const filterTanggalRef = useRef(filterTanggal)
  useEffect(() => {
    filterTanggalRef.current = filterTanggal
  }, [filterTanggal])

  // Timer jam live WIB di tengah konten
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeWIB(formatTimeWIB())
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  // Fetch data tabel berdasarkan tanggal yang difilter & status Admin
  const fetchFilteredData = async (dateStr) => {
    try {
      setErrorMessage('')
      const { start, end } = getWIBDayRange(dateStr)

      const selectCols = isAdmin
        ? 'id,nama,alamat,foto_path,created_at'
        : 'id,nama,alamat,created_at'

      const { data, error } = await supabase
        .from('buku_tamu')
        .select(selectCols)
        .gte('created_at', start)
        .lte('created_at', end)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Dashboard filtered query error:', error)
        setErrorMessage('Gagal memuat data buku tamu. Silakan coba kembali.')
        return
      }

      setDataTamu(data ?? [])
    } catch (err) {
      console.error('Dashboard fetch filtered data catch:', err)
      setErrorMessage('Gagal memuat data buku tamu. Silakan coba kembali.')
    }
  }

  // Fetch statistik total hari ini & total keseluruhan
  const fetchStats = async () => {
    try {
      const todayWIB = getTodayWIB()
      const { start, end } = getWIBDayRange(todayWIB)

      const [resHariIni, resSemua] = await Promise.all([
        supabase
          .from('buku_tamu')
          .select('id', { count: 'exact', head: true })
          .gte('created_at', start)
          .lte('created_at', end),
        supabase
          .from('buku_tamu')
          .select('id', { count: 'exact', head: true }),
      ])

      if (resHariIni.error) console.error('Stats totalHariIni error:', resHariIni.error)
      if (resSemua.error) console.error('Stats totalSemua error:', resSemua.error)

      setStats({
        totalHariIni: resHariIni.count ?? 0,
        totalSemua: resSemua.count ?? 0,
      })
    } catch (err) {
      console.error('Dashboard fetchStats catch:', err)
    }
  }

  // Fetch data diagram batang aktivitas harian (7 hari terakhir)
  const fetchChartData = async () => {
    try {
      const days = getLast7DaysWIB()
      const oldestDateStr = days[0].dateStr
      const { start } = getWIBDayRange(oldestDateStr)

      const { data, error } = await supabase
        .from('buku_tamu')
        .select('created_at')
        .gte('created_at', start)

      if (error) {
        console.error('Chart query error:', error)
        return
      }

      // Grouping count per dateStr dalam WIB
      const countsMap = {}
      ;(data ?? []).forEach((row) => {
        if (!row.created_at) return
        const d = new Date(row.created_at)
        const formatter = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Jakarta',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        })
        const parts = formatter.formatToParts(d)
        const y = parts.find((p) => p.type === 'year').value
        const m = parts.find((p) => p.type === 'month').value
        const dayVal = parts.find((p) => p.type === 'day').value
        const dateStr = `${y}-${m}-${dayVal}`

        countsMap[dateStr] = (countsMap[dateStr] || 0) + 1
      })

      const chartFormatted = days.map((d) => ({
        date: d.dateStr,
        dayName: d.dayName,
        dateLabel: d.dateLabel,
        isToday: d.isToday,
        count: countsMap[d.dateStr] || 0,
      }))

      setChartData(chartFormatted)
    } catch (err) {
      console.error('Dashboard fetchChartData catch error:', err)
    }
  }

  const handleReloadAll = async () => {
    setLoading(true)
    setErrorMessage('')
    await Promise.all([
      fetchFilteredData(filterTanggal),
      fetchStats(),
      fetchChartData(),
    ])
    setLoading(false)
  }

  // Initial load data
  useEffect(() => {
    async function initLoad() {
      setLoading(true)
      await Promise.all([
        fetchFilteredData(filterTanggal),
        fetchStats(),
        fetchChartData(),
      ])
      setLoading(false)
    }
    initLoad()
  }, [])

  // Refetch data saat filterTanggal atau status isAdmin berubah
  useEffect(() => {
    fetchFilteredData(filterTanggal)
  }, [filterTanggal, isAdmin])

  // Realtime Subscription listener untuk event INSERT & DELETE
  useEffect(() => {
    const channel = supabase
      .channel('dashboard-buku-tamu-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'buku_tamu',
        },
        () => {
          fetchStats()
          fetchChartData()
          fetchFilteredData(filterTanggalRef.current)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isAdmin])

  // Helper Export CSV untuk Admin (Native Browser Export)
  const exportToCSV = () => {
    if (!isAdmin || dataTamu.length === 0) return

    const escapeCsvCell = (val) => {
      let str = String(val ?? '')
      if (/^[=+\-@]/.test(str)) {
        str = "'" + str
      }
      return `"${str.replaceAll('"', '""')}"`
    }

    const headers = ['Waktu Masuk', 'Nama', 'Alamat']
    const headerRow = headers.map(escapeCsvCell).join(',')

    const rows = dataTamu.map((item) => {
      return [
        formatDateTimeWIB(item.created_at),
        item.nama,
        item.alamat,
      ].map(escapeCsvCell).join(',')
    })

    const csvContent = '\uFEFF' + [headerRow, ...rows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    a.download = `Buku_Tamu_${filterTanggal}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // Handler Hapus Data Tamu oleh Admin (Confirmation Modal Trigger)
  const handleDeleteClick = (item) => {
    if (!isAdmin) return
    setDeletingGuest(item)
    setDeleteError('')
  }

  // Function eksekusi konfirmasi hapus data dari Supabase Storage & Database
  const confirmDeleteGuest = async () => {
    if (!deletingGuest || !isAdmin) return
    setDeleteLoading(true)
    setDeleteError('')

    try {
      // 1. Jika foto_path ada, hapus foto dari Supabase Storage bucket 'selfies'
      if (deletingGuest.foto_path) {
        const { error: storageError } = await supabase
          .storage
          .from('selfies')
          .remove([deletingGuest.foto_path])

        if (storageError) {
          console.warn('Storage delete warning:', storageError)
        }
      }

      // 2. Hapus record dari tabel 'buku_tamu' berdasarkan ID
      const { error: dbError } = await supabase
        .from('buku_tamu')
        .delete()
        .eq('id', deletingGuest.id)

      if (dbError) {
        console.error('DB delete error:', dbError)
        setDeleteError('Gagal menghapus data dari database. Pastikan Anda memiliki hak akses Admin.')
        setDeleteLoading(false)
        return
      }

      // 3. Sukses! Refetch data Dashboard (tabel, stats, chart) & tutup modal
      setDeletingGuest(null)
      setDeleteLoading(false)

      await Promise.all([
        fetchFilteredData(filterTanggal),
        fetchStats(),
        fetchChartData(),
      ])
    } catch (err) {
      console.error('Delete catch error:', err)
      setDeleteError('Terjadi kesalahan saat menghapus data.')
      setDeleteLoading(false)
    }
  }

  const isTodayFilter = filterTanggal === getTodayWIB()

  // Kalkulasi max value untuk persentase tinggi bar chart
  const maxChartCount = Math.max(1, ...chartData.map((d) => d.count))
  const totalChart7Days = chartData.reduce((acc, curr) => acc + curr.count, 0)

  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col font-sans relative">
      <AmbientBackground variant="subtle" />

      <Header onOpenLogin={() => setLoginOpen(true)} />

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />

      {/* MODAL KONFIRMASI HAPUS DATA TAMU (KHUSUS ADMIN) */}
      {deletingGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E2A26]/50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-[#FFFDFC] border border-[#D8CFC2] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-scaleIn relative">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
              <Trash2 className="w-6 h-6 stroke-[2]" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-xl font-bold text-[#2E2A26]">Hapus Data Tamu?</h3>
              <p className="text-xs sm:text-sm text-[#6B625A]">
                Data atas nama <span className="font-bold text-[#2E2A26]">"{deletingGuest.nama}"</span> akan dihapus secara permanen.
              </p>
            </div>

            {deleteError && (
              <div className="bg-[#8A5A3C]/10 border border-[#8A5A3C] text-[#6F472F] p-3 rounded-xl text-xs font-semibold text-center">
                {deleteError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (!deleteLoading) {
                    setDeletingGuest(null)
                    setDeleteError('')
                  }
                }}
                disabled={deleteLoading}
                className="py-2.5 px-4 bg-[#FFFDFC] border border-[#D8CFC2] hover:bg-[#F6F2EA] text-[#2E2A26] font-semibold text-xs sm:text-sm rounded-xl transition-all duration-200 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={confirmDeleteGuest}
                disabled={deleteLoading}
                className="py-2.5 px-4 bg-red-600 hover:bg-red-700 text-[#FFFDFC] font-semibold text-xs sm:text-sm rounded-xl shadow-md transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1.5 active:scale-95"
              >
                {deleteLoading ? (
                  <>
                    <LoaderCircle className="w-4 h-4 animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <span>Hapus Data</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5 relative z-10">
        {/* JAM LIVE DIGITAL DI TENGAH KONTEN (Compact Surface Container #FFFDFC & Border #D8CFC2) */}
        <div className="bg-[#FFFDFC] border border-[#D8CFC2] hover:border-[#2F6F4F]/40 rounded-2xl p-3.5 sm:p-4 max-w-xs sm:max-w-sm mx-auto text-center shadow-xs hover:shadow-md transition-all duration-300 relative overflow-hidden space-y-1 cursor-default group">
          <div className="inline-flex items-center space-x-1.5 bg-[#2F6F4F]/10 border border-[#2F6F4F]/20 px-3 py-0.5 rounded-full text-xs font-bold text-[#2F6F4F] transition-transform duration-200 group-hover:scale-105">
            <Clock className="w-3.5 h-3.5 text-[#2F6F4F]" />
            <span>Waktu Sekarang</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[#2F6F4F] tabular-nums tracking-tight transition-transform duration-200 group-hover:scale-[1.02]">
            {timeWIB}
          </div>
        </div>

        {/* GRID RINGKASAN UTAMA: 2 KOLOM COMPACT DI DESKTOP */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          {/* KOLOM KIRI (lg:col-span-2): 1 Card Chart Compact Aktivitas 7 Hari Terakhir (SPOTLIGHT + TILT INTERACTIVE) */}
          <div
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
            style={{
              transform: 'perspective(1000px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))',
            }}
            className="group lg:col-span-2 bg-[#FFFDFC] rounded-2xl border border-[#D8CFC2] hover:border-[#2F6F4F]/40 p-4 sm:p-4.5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md flex flex-col justify-between space-y-3 h-full relative overflow-hidden cursor-default"
          >
            {/* Spotlight Radial Overlay (GPU Accelerated) */}
            <div
              className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background:
                  'radial-gradient(circle 260px at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(47, 111, 79, 0.06) 0%, transparent 80%)',
              }}
            />

            <div className="flex items-center justify-between relative z-10">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#2E2A26] group-hover:text-[#2F6F4F] transition-colors duration-200">
                  Aktivitas 7 Hari Terakhir
                </h3>
                <span className="text-[11px] text-[#6B625A] font-medium block mt-0.5">
                  Perbandingan kunjungan harian
                </span>
              </div>
              <div className="w-9 h-9 text-[#2F6F4F] bg-[#2F6F4F]/10 border border-[#D8CFC2] group-hover:border-[#2F6F4F]/30 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 group-hover:scale-106 group-hover:rotate-3 shadow-2xs">
                <BarChart3 className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
              </div>
            </div>

            {totalChart7Days === 0 ? (
              <div className="h-28 flex items-center justify-center text-xs text-[#6B625A] font-medium border border-dashed border-[#D8CFC2] rounded-xl relative z-10">
                Belum ada aktivitas kunjungan.
              </div>
            ) : (
              <div className="pt-1 flex-1 flex flex-col justify-end relative z-10">
                {/* VERTICAL BAR CHART COMPACT WITH INTERACTIVE BAR HOVER & SMOOTH TRANSITIONS */}
                <div className="flex items-end justify-between gap-2 sm:gap-3 h-28 pb-1 border-b border-[#D8CFC2]">
                  {chartData.map((d, i) => {
                    const barHeightPercent = Math.max(6, Math.round((d.count / maxChartCount) * 100))
                    return (
                      <div
                        key={d.date || i}
                        className="flex-1 flex flex-col items-center justify-end h-full group/bar cursor-pointer transition-opacity duration-200 hover:opacity-100"
                      >
                        {/* Angka Jumlah di Atas Batang */}
                        <span className="text-[11px] font-bold text-[#2E2A26] group-hover/bar:text-[#2F6F4F] mb-1 tabular-nums transition-colors duration-150 group-hover/bar:scale-110">
                          {d.count}
                        </span>

                        {/* Clean Bar Container */}
                        <div className="w-full max-w-[32px] flex items-end justify-center h-16">
                          <div
                            className={`w-full rounded-t-md transition-all duration-300 group-hover/bar:scale-y-[1.06] group-hover/bar:brightness-105 ${
                              d.isToday
                                ? 'bg-[#2F6F4F] shadow-xs group-hover/bar:bg-[#255A40]'
                                : 'bg-[#C89B3C]/80 hover:bg-[#2F6F4F]/90 group-hover/bar:bg-[#2F6F4F]'
                            }`}
                            style={{ height: `${barHeightPercent}%` }}
                          />
                        </div>

                        {/* Label Hari */}
                        <div className="mt-1 text-center">
                          {d.isToday ? (
                            <span className="text-[9px] font-bold text-[#2F6F4F] bg-[#2F6F4F]/10 px-1.5 py-0.5 rounded border border-[#2F6F4F]/20 whitespace-nowrap group-hover/bar:bg-[#2F6F4F] group-hover/bar:text-[#FFFDFC] transition-colors duration-200">
                              Hari Ini
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-[#6B625A] group-hover/bar:text-[#2F6F4F] group-hover/bar:font-bold transition-colors duration-150">
                              {d.dayName}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* KOLOM KANAN (lg:col-span-1): 2 STATISTIC CARD (SPOTLIGHT, TILT, ICON TOP-RIGHT, CONTENT CENTERED) */}
          <div className="lg:col-span-1 flex flex-col justify-between gap-3.5">
            {/* Card Kanan Atas: Total Tamu Hari Ini (INTERACTIVE SPOTLIGHT & TILT) */}
            <div
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
              style={{
                transform: 'perspective(1000px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))',
              }}
              className="group bg-[#FFFDFC] rounded-2xl border border-[#D8CFC2] hover:border-[#2F6F4F]/40 p-4 sm:p-4.5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md flex-1 flex flex-col items-center justify-center text-center space-y-1.5 relative overflow-hidden cursor-default"
            >
              {/* Spotlight Radial Overlay (GPU Accelerated) */}
              <div
                className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{
                  background:
                    'radial-gradient(circle 180px at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(47, 111, 79, 0.08) 0%, transparent 80%)',
                }}
              />

              {/* Icon Top-Right (Interactive Scale & Subtle Rotate on Group Hover) */}
              <div className="absolute top-3.5 right-3.5 w-9 h-9 text-[#2F6F4F] bg-[#2F6F4F]/10 border border-[#D8CFC2] group-hover:border-[#2F6F4F]/30 rounded-xl flex items-center justify-center shrink-0 pointer-events-none transition-all duration-300 group-hover:scale-106 group-hover:rotate-3 shadow-2xs">
                <Clock className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
              </div>

              <span className="text-xs sm:text-sm font-semibold text-[#6B625A] group-hover:text-[#2E2A26] text-center pt-0.5 transition-colors duration-200 relative z-10">
                Total Tamu Hari Ini
              </span>
              <div className="flex items-baseline justify-center space-x-1.5 text-center relative z-10">
                <span className="text-3xl sm:text-4xl font-bold text-[#2E2A26] group-hover:text-[#2F6F4F] tabular-nums transition-all duration-300 group-hover:scale-[1.03]">
                  {stats.totalHariIni}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#2F6F4F] transition-opacity duration-200 group-hover:opacity-90">
                  Orang
                </span>
              </div>
              <span className="text-[11px] text-[#6B625A] text-center block font-medium relative z-10">
                Berdasarkan zona waktu WIB hari ini
              </span>
            </div>

            {/* Card Kanan Bawah: Total Tamu Terdaftar (INTERACTIVE SPOTLIGHT & TILT) */}
            <div
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
              style={{
                transform: 'perspective(1000px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))',
              }}
              className="group bg-[#FFFDFC] rounded-2xl border border-[#D8CFC2] hover:border-[#8A5A3C]/40 p-4 sm:p-4.5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md flex-1 flex flex-col items-center justify-center text-center space-y-1.5 relative overflow-hidden cursor-default"
            >
              {/* Spotlight Radial Overlay (GPU Accelerated) */}
              <div
                className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{
                  background:
                    'radial-gradient(circle 180px at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(138, 90, 60, 0.08) 0%, transparent 80%)',
                }}
              />

              {/* Icon Top-Right (Interactive Scale & Subtle Rotate on Group Hover) */}
              <div className="absolute top-3.5 right-3.5 w-9 h-9 text-[#8A5A3C] bg-[#8A5A3C]/10 border border-[#D8CFC2] group-hover:border-[#8A5A3C]/30 rounded-xl flex items-center justify-center shrink-0 pointer-events-none transition-all duration-300 group-hover:scale-106 group-hover:rotate-3 shadow-2xs">
                <Users className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
              </div>

              <span className="text-xs sm:text-sm font-semibold text-[#6B625A] group-hover:text-[#2E2A26] text-center pt-0.5 transition-colors duration-200 relative z-10">
                Total Tamu Terdaftar
              </span>
              <div className="flex items-baseline justify-center space-x-1.5 text-center relative z-10">
                <span className="text-3xl sm:text-4xl font-bold text-[#2E2A26] group-hover:text-[#8A5A3C] tabular-nums transition-all duration-300 group-hover:scale-[1.03]">
                  {stats.totalSemua}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#8A5A3C] transition-opacity duration-200 group-hover:opacity-90">
                  Keseluruhan
                </span>
              </div>
              <span className="text-[11px] text-[#6B625A] text-center block font-medium relative z-10">
                Akumulasi seluruh riwayat kunjungan
              </span>
            </div>
          </div>
        </div>

        {/* Filter Tanggal Toolbar & Action Buttons */}
        <div className="bg-[#FFFDFC] rounded-2xl border border-[#D8CFC2] hover:border-[#2F6F4F]/30 p-4 sm:p-4.5 shadow-xs transition-colors duration-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-[#2F6F4F]" />
                <label htmlFor="filterTanggal" className="text-xs sm:text-sm font-semibold text-[#2E2A26] whitespace-nowrap">
                  Filter Tanggal:
                </label>
              </div>
              <input
                id="filterTanggal"
                type="date"
                value={filterTanggal}
                onChange={(e) => setFilterTanggal(e.target.value)}
                className="px-3 py-1.5 bg-[#FFFDFC] border border-[#D8CFC2] rounded-xl text-xs sm:text-sm text-[#2E2A26] focus:ring-4 focus:ring-[#2F6F4F]/12 focus:border-[#2F6F4F] outline-none transition-all duration-200 shadow-2xs font-medium hover:border-[#2F6F4F]/50"
              />
              {!isTodayFilter && (
                <button
                  type="button"
                  onClick={() => setFilterTanggal(getTodayWIB())}
                  className="px-3 py-1.5 bg-[#8A5A3C]/10 hover:bg-[#8A5A3C]/20 text-[#8A5A3C] text-xs font-semibold rounded-xl transition-all duration-200 border border-[#D8CFC2] cursor-pointer active:scale-95 hover:scale-102"
                >
                  Hari Ini
                </button>
              )}
            </div>

            {/* Tombol Export CSV (Khusus Admin - Primary Hijau #2F6F4F) */}
            <div className="flex items-center justify-end gap-3">
              {isAdmin && (
                <button
                  type="button"
                  onClick={exportToCSV}
                  disabled={loading || dataTamu.length === 0}
                  title={dataTamu.length === 0 ? 'Tidak ada data pada tanggal me-refer' : 'Download data kunjungan format CSV'}
                  className="inline-flex items-center space-x-2 px-3.5 py-1.5 bg-[#2F6F4F] hover:bg-[#255A40] disabled:opacity-50 text-[#FFFDFC] text-xs sm:text-sm font-semibold rounded-xl shadow-xs hover:shadow-md shadow-[#2F6F4F]/16 transition-all duration-200 cursor-pointer disabled:cursor-not-allowed active:scale-95 hover:scale-[1.02] hover:-translate-y-0.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Download CSV</span>
                </button>
              )}
            </div>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="bg-[#8A5A3C]/10 border border-[#8A5A3C] text-[#6F472F] p-3.5 rounded-xl text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shadow-2xs">
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={handleReloadAll}
                className="px-3 py-1 bg-[#8A5A3C] hover:bg-[#6F472F] text-[#FFFDFC] font-semibold text-xs rounded-lg shadow transition-all duration-200 self-start sm:self-auto cursor-pointer active:scale-95"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* Table / List Container */}
          {loading ? (
            /* Skeleton Loading State */
            <div className="py-12 text-center text-[#6B625A] space-y-3">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#2F6F4F] border-t-transparent"></div>
              <p className="text-sm font-medium">Memuat data buku tamu...</p>
            </div>
          ) : dataTamu.length === 0 ? (
            /* Empty State Elegant */
            <div className="py-12 text-center border-2 border-dashed border-[#D8CFC2] rounded-2xl bg-[#F6F2EA]/50 space-y-2">
              <div className="w-12 h-12 bg-[#2F6F4F]/10 text-[#2F6F4F] rounded-full flex items-center justify-center mx-auto">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-[#2E2A26]">Belum ada kunjungan</h3>
              <p className="text-xs sm:text-sm text-[#6B625A]">
                Data tamu yang masuk pada tanggal ini akan ditampilkan secara realtime di sini.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table View (COMPACT ROW HEIGHT, CENTERED CELLS, ELEGANT HOVER HIGHLIGHT WITH INSET LEFT ACCENT & ADMIN AKSI DELETE COLUMN) */}
              <div className="hidden md:block overflow-x-auto border border-[#D8CFC2] rounded-2xl bg-[#FFFDFC] shadow-2xs">
                <table className="min-w-full divide-y divide-[#D8CFC2]">
                  <thead className="bg-[#F6F2EA]">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 text-center text-xs font-bold text-[#6B625A] uppercase tracking-wider w-14">
                        No.
                      </th>
                      <th scope="col" className="px-6 py-2.5 text-center text-xs font-bold text-[#6B625A] uppercase tracking-wider w-44 sm:w-48">
                        Waktu Masuk
                      </th>
                      <th scope="col" className="px-6 py-2.5 text-center text-xs font-bold text-[#6B625A] uppercase tracking-wider w-52 sm:w-60">
                        Nama Lengkap
                      </th>
                      <th scope="col" className="px-6 py-2.5 text-center text-xs font-bold text-[#6B625A] uppercase tracking-wider w-[40%] min-w-[240px]">
                        Alamat
                      </th>
                      {isAdmin && (
                        <th scope="col" className="px-4 py-2.5 text-center text-xs font-bold text-[#6B625A] uppercase tracking-wider w-20">
                          AKSI
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="bg-[#FFFDFC] divide-y divide-[#D8CFC2]/60">
                    {dataTamu.map((item, index) => {
                      return (
                        <tr
                          key={item.id || index}
                          className="hover:bg-[#2F6F4F]/[0.08] [box-shadow:inset_3px_0_0_transparent] hover:[box-shadow:inset_3px_0_0_#2F6F4F] transition-all duration-200 ease-in-out animate-newRow group/row cursor-default"
                        >
                          <td className="px-4 py-2.5 text-center whitespace-nowrap text-xs font-bold text-[#6B625A] group-hover/row:text-[#2E2A26] transition-colors duration-150">
                            {index + 1}
                          </td>
                          <td className="px-6 py-2.5 text-center whitespace-nowrap text-xs font-semibold text-[#2F6F4F] tabular-nums">
                            {formatDateTimeWIB(item.created_at)}
                          </td>
                          <td className="px-6 py-2.5 text-center whitespace-nowrap text-xs sm:text-sm font-semibold text-[#2E2A26] group-hover/row:text-[#2F6F4F] transition-colors duration-200">
                            {item.nama}
                          </td>
                          <td className="px-6 py-2.5 text-center text-xs text-[#6B625A] group-hover/row:text-[#2E2A26] font-medium break-words transition-colors duration-150">
                            {item.alamat}
                          </td>
                          {isAdmin && (
                            <td className="px-4 py-2.5 text-center whitespace-nowrap text-xs font-medium">
                              <button
                                type="button"
                                onClick={() => handleDeleteClick(item)}
                                title={`Hapus data ${item.nama}`}
                                className="p-1.5 text-[#6B625A] hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200 cursor-pointer active:scale-95 hover:scale-105 inline-flex items-center justify-center"
                              >
                                <Trash2 className="w-4 h-4 stroke-[2]" />
                              </button>
                            </td>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List View (COMPACT & INTERACTIVE HOVER WITH ADMIN DELETE BUTTON) */}
              <div className="md:hidden space-y-2.5">
                {dataTamu.map((item, index) => {
                  return (
                    <div
                      key={item.id || index}
                      className="bg-[#FFFDFC] border border-[#D8CFC2] hover:border-[#2F6F4F]/40 hover:bg-[#2F6F4F]/[0.04] rounded-xl p-3.5 space-y-2 shadow-2xs hover:shadow-xs transition-all duration-200 animate-newRow active:scale-98 relative"
                    >
                      <div className="flex items-center justify-between border-b border-[#D8CFC2]/60 pb-1.5">
                        <span className="text-xs font-bold text-[#2F6F4F] bg-[#2F6F4F]/10 px-2 py-0.5 rounded-md border border-[#D8CFC2]">
                          #{index + 1}
                        </span>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-[#6B625A] font-semibold tabular-nums">
                            {formatDateTimeWIB(item.created_at)}
                          </span>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(item)}
                              title={`Hapus data ${item.nama}`}
                              className="p-1 text-[#6B625A] hover:text-red-600 hover:bg-red-50 rounded-md transition-all duration-200 cursor-pointer active:scale-95"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1 text-center">
                        <h4 className="text-sm font-bold text-[#2E2A26]">{item.nama}</h4>
                        <p className="text-xs text-[#6B625A] leading-relaxed break-words font-medium">
                          <span className="font-semibold text-[#2E2A26]">Alamat:</span> {item.alamat}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

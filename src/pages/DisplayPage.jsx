import { useState, useEffect, useRef } from 'react'
import Header from '../components/Header'
import WelcomeDisplay from '../components/WelcomeDisplay'
import AmbientBackground from '../components/AmbientBackground'
import { supabase } from '../lib/supabase'
import { getTodayWIB, getWIBDayRange } from '../lib/dateTime'
import { getSelfiePublicUrl } from '../lib/storage'
import { RefreshCw } from 'lucide-react'

export default function DisplayPage() {
  const [todayGuests, setTodayGuests] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [currentWIBDate, setCurrentWIBDate] = useState(getTodayWIB())

  // Ref untuk mengakses todayGuests terbaru di handler tanpa stale closure
  const todayGuestsRef = useRef(todayGuests)
  useEffect(() => {
    todayGuestsRef.current = todayGuests
  }, [todayGuests])

  // Function fetch semua tamu HARI INI (WIB) urut berdasarkan waktu absen (ascending)
  const fetchTodayGuests = async (autoFocusLatest = false) => {
    try {
      setErrorMessage('')
      const todayStr = getTodayWIB()
      setCurrentWIBDate(todayStr)
      const { start, end } = getWIBDayRange(todayStr)

      const { data, error } = await supabase
        .from('buku_tamu')
        .select('id,nama,foto_path,created_at')
        .gte('created_at', start)
        .lte('created_at', end)
        .order('created_at', { ascending: true })

      if (error) {
        console.error('Display today guests query error:', error)
        setErrorMessage('Gagal memuat data tamu hari ini.')
        return
      }

      const list = data ?? []
      setTodayGuests(list)

      if (autoFocusLatest && list.length > 0) {
        // Langsung lompat ke tamu terbaru yang baru saja mendaftar
        setCurrentIndex(list.length - 1)
      } else {
        // Jaga agar index aman berada dalam jangkauan 0 s.d. list.length - 1
        setCurrentIndex((prev) => {
          if (list.length === 0) return 0
          return prev >= list.length ? 0 : prev
        })
      }
    } catch (err) {
      console.error('Display fetch today guests catch:', err)
      setErrorMessage('Gagal memuat data tamu hari ini.')
    }
  }

  // Initial load data saat halaman pertama kali dibuka
  useEffect(() => {
    async function initLoad() {
      setLoading(true)
      await fetchTodayGuests(false)
      setLoading(false)
    }
    initLoad()
  }, [])

  // AUTO SLIDESHOW TIMER: Rotasi slide setiap 7000ms (7 detik) jika tamu > 1
  useEffect(() => {
    if (todayGuests.length <= 1) return

    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % todayGuests.length)
    }, 7000)

    return () => clearInterval(timer)
  }, [todayGuests.length])

  // PRELOAD FOTO SLIDE BERIKUTNYA (Mencegah blank/flicker saat perpindahan slide)
  useEffect(() => {
    if (todayGuests.length <= 1) return
    const nextIndex = (currentIndex + 1) % todayGuests.length
    const nextGuest = todayGuests[nextIndex]

    if (nextGuest?.foto_path) {
      const url = getSelfiePublicUrl(nextGuest.foto_path)
      if (url) {
        const img = new Image()
        img.src = url
      }
    }
  }, [currentIndex, todayGuests])

  // MIDNIGHT WIB CHECKER: Cek pergantian hari WIB setiap 60 detik
  useEffect(() => {
    const checker = setInterval(() => {
      const nowWIB = getTodayWIB()
      if (nowWIB !== currentWIBDate) {
        fetchTodayGuests(false)
      }
    }, 60000)

    return () => clearInterval(checker)
  }, [currentWIBDate])

  // REALTIME SUBSCRIPTION: Listener untuk event INSERT & DELETE pada tabel buku_tamu
  useEffect(() => {
    const channel = supabase
      .channel('welcome-display-slideshow-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'buku_tamu',
        },
        () => {
          // Refetch data hari ini dan otomatis fokus ke tamu baru yang baru submit
          fetchTodayGuests(true)
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'buku_tamu',
        },
        () => {
          // Refetch data hari ini saat ada data tamu yang dihapus oleh Admin
          fetchTodayGuests(false)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const handleRetry = async () => {
    setLoading(true)
    await fetchTodayGuests(false)
    setLoading(false)
  }

  const safeIndex = todayGuests.length > 0 ? (currentIndex >= todayGuests.length ? 0 : currentIndex) : 0
  const currentGuest = todayGuests.length > 0 ? todayGuests[safeIndex] : null

  return (
    <div className="h-screen h-[100dvh] bg-[#F6F2EA] flex flex-col justify-between overflow-hidden font-sans relative select-none">
      {/* Subtle Ambient Background Blobs */}
      <AmbientBackground variant="subtle" />

      {/* Shared Header Reused (Same component as Dashboard/Admin) */}
      <Header />

      {/* Main Container 100dvh Fit Slideshow Display */}
      <main className="flex-1 min-h-0 py-2 sm:py-4 px-4 sm:px-6 flex flex-col items-center justify-center relative z-10 overflow-hidden">
        {loading ? (
          /* Loading State */
          <div className="my-auto py-16 text-center text-[#6B625A] space-y-4">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[#2F6F4F] border-t-transparent"></div>
            <p className="text-base font-semibold text-[#2E2A26]">
              Memuat data slideshow tamu hari ini...
            </p>
          </div>
        ) : errorMessage ? (
          /* Error State */
          <div className="my-auto max-w-md mx-auto w-full bg-[#8A5A3C]/10 border border-[#8A5A3C] p-8 rounded-3xl text-center space-y-4 shadow-sm">
            <p className="text-[#6F472F] font-semibold text-base">{errorMessage}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center space-x-2 px-5 py-2.5 bg-[#2F6F4F] hover:bg-[#255A40] text-[#FFFDFC] font-semibold text-sm rounded-xl shadow transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : (
          /* Display Utama Auto-Slideshow Tamu Hari Ini (7s Interval & Safe Delete Handling) */
          <WelcomeDisplay
            tamuTerbaru={currentGuest}
            totalGuests={todayGuests.length}
            currentIndex={safeIndex}
          />
        )}
      </main>
    </div>
  )
}

import { useState, useEffect, useRef } from 'react'
import { User, Clock } from 'lucide-react'
import { getSelfiePublicUrl } from '../lib/storage'

export default function WelcomeDisplay({ tamuTerbaru, totalGuests = 0, currentIndex = 0 }) {
  // Active photo guest (currently displayed or incoming)
  const [activeGuest, setActiveGuest] = useState(tamuTerbaru)
  // Outgoing photo guest (sliding out to the left)
  const [outgoingGuest, setOutgoingGuest] = useState(null)
  const [isPhotoTransitioning, setIsPhotoTransitioning] = useState(false)

  // Name state & fade state for in-place name crossfade
  const [displayName, setDisplayName] = useState(tamuTerbaru?.nama ?? '')
  const [nameFadeClass, setNameFadeClass] = useState('')

  const [currentTime, setCurrentTime] = useState(new Date())

  // Timer Realtime Jam Digital WIB (UPDATE SETIAP 1 DETIK - 24-HOUR WIB FORMAT - INDEPENDENT)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => {
      clearInterval(timer)
    }
  }, [])

  // Refs untuk mengelola timer transisi foto & fade nama
  const photoTimerRef = useRef(null)
  const nameTimerRef = useRef(null)

  // Transition Orchestrator: Slide foto (1600ms) + In-place Name Crossfade
  useEffect(() => {
    if (!tamuTerbaru) {
      setActiveGuest(null)
      setOutgoingGuest(null)
      setIsPhotoTransitioning(false)
      setDisplayName('')
      setNameFadeClass('')
      return
    }

    if (!activeGuest) {
      setActiveGuest(tamuTerbaru)
      setDisplayName(tamuTerbaru.nama)
      return
    }

    // Jika guest baru berbeda dari activeGuest saat ini
    if (tamuTerbaru.id !== activeGuest.id) {
      if (photoTimerRef.current) clearTimeout(photoTimerRef.current)
      if (nameTimerRef.current) clearTimeout(nameTimerRef.current)

      // 1. PHOTO SLIDE TRANSITION (1600ms)
      setOutgoingGuest(activeGuest)
      setActiveGuest(tamuTerbaru)
      setIsPhotoTransitioning(true)

      photoTimerRef.current = setTimeout(() => {
        setOutgoingGuest(null)
        setIsPhotoTransitioning(false)
      }, 1600)

      // 2. IN-PLACE GUEST NAME CROSSFADE TIMING
      // Momen 0ms: Mulai fade-out nama lama (500ms)
      setNameFadeClass('animate-nameFadeOut')

      nameTimerRef.current = setTimeout(() => {
        // Momen ~500ms: Ganti nama dan jalankan fade-in nama baru (650ms)
        setDisplayName(tamuTerbaru.nama)
        setNameFadeClass('animate-nameFadeIn')
      }, 500)
    }

    return () => {
      if (photoTimerRef.current) clearTimeout(photoTimerRef.current)
      if (nameTimerRef.current) clearTimeout(nameTimerRef.current)
    }
  }, [tamuTerbaru?.id])

  // Format Jam Realtime 24-Jam WIB (misal: 17:26:34 WIB)
  const timeStringWIB = currentTime.toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  // Empty state jika hari ini belum ada tamu sama sekali
  if (!activeGuest && !tamuTerbaru) {
    return (
      <div className="w-full sm:w-[85vw] max-w-[1400px] min-h-[600px] h-[640px] sm:h-[720px] lg:h-[800px] xl:h-[840px] max-h-[88vh] bg-[#FFFDFC] rounded-3xl border border-[#D8CFC2] shadow-md p-6 sm:p-8 lg:p-10 flex flex-col items-center justify-center text-center space-y-4 relative overflow-hidden my-auto font-sans">
        <div className="absolute top-0 inset-x-0 h-1.5 bg-[#C89B3C] rounded-t-3xl" />
        <div className="w-16 h-16 bg-[#2F6F4F]/10 text-[#2F6F4F] border border-[#D8CFC2] rounded-2xl flex items-center justify-center shadow-2xs">
          <User className="w-8 h-8 text-[#2F6F4F]" />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#2E2A26]">
          MENUNGGU KEDATANGAN TAMU
        </h2>
        <div className="w-16 h-1 bg-[#C89B3C] rounded-full mx-auto" />
        <p className="text-xs sm:text-sm text-[#6B625A] max-w-md font-medium">
          Belum ada data kunjungan yang tercatat hari ini. Tamu baru yang mengisi form akan langsung muncul secara otomatis di layar ini.
        </p>
      </div>
    )
  }

  // Render Image Layer untuk foto (Portrait 3:4 Fit Natural)
  const renderPhotoLayer = (guest, isOutgoing = false) => {
    if (!guest) return null
    const photoUrl = guest.foto_path ? getSelfiePublicUrl(guest.foto_path) : null

    return (
      <div
        className={`w-full h-full ${
          isOutgoing
            ? 'absolute inset-0 z-10 animate-photoSlideOutLeft pointer-events-none'
            : isPhotoTransitioning
            ? 'absolute inset-0 z-20 animate-photoSlideInRight'
            : 'relative z-20 w-full h-full'
        }`}
      >
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={`Foto ${guest.nama}`}
            className="w-full h-full object-cover object-center bg-[#FFFDFC]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-[#6B625A] space-y-2 bg-[#FFFDFC]">
            <User className="w-24 h-24 stroke-1 text-[#D8CFC2]" />
            <span className="text-xs sm:text-sm font-medium text-[#6B625A]">
              Foto tidak tersedia
            </span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="w-full sm:w-[85vw] max-w-[1400px] min-h-[600px] h-[640px] sm:h-[720px] lg:h-[800px] xl:h-[840px] max-h-[88vh] bg-[#FFFDFC] rounded-3xl border border-[#D8CFC2] shadow-md p-6 sm:p-8 lg:p-10 flex flex-col justify-between overflow-hidden relative font-sans my-auto">
      {/* Subtle Top Gold Accent Line (#C89B3C - STATIC) */}
      <div className="absolute top-0 inset-x-0 h-1.5 bg-[#C89B3C] rounded-t-3xl pointer-events-none" />

      {/* INDIKATOR SLIDE COMPACT SUBTLE (TAMPIL HANYA JIKA TAMU > 1 - STATIC) */}
      {totalGuests > 1 && (
        <div className="absolute top-4 right-5 sm:right-7 bg-[#2F6F4F]/10 border border-[#2F6F4F]/20 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-[#2F6F4F] tabular-nums z-30 pointer-events-none">
          {currentIndex + 1} / {totalGuests}
        </div>
      )}

      {/* 1. GREETING & NAMA INLINE (GREETING PREFIX "Selamat Datang," & GOLD LINE ARE 100% STATIC, ONLY THE NAME FADES IN-PLACE) */}
      <div className="text-center space-y-1.5 flex-none pt-1 relative z-30">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold leading-snug tracking-tight font-sans">
          {/* STATIC PREFIX - NEVER SLIDES OR FADES */}
          <span className="text-[#2E2A26]">Selamat Datang, </span>
          {/* DYNAMIC GUEST NAME SPAN - ONLY FADES IN-PLACE */}
          <span className={`text-[#2F6F4F] inline-block ${nameFadeClass}`}>
            {displayName}
          </span>
        </h1>
        {/* Garis Emas Aksentual dengan Spacing Legah (100% STATIC) */}
        <div className="w-16 sm:w-20 h-[2.5px] bg-[#C89B3C] rounded-full mx-auto mt-2.5 mb-4 sm:mb-6" />
      </div>

      {/* 2. FOTO TAMU HERO VIEWPORT (PROPORTIONAL 3:4 PORTRAIT RATIO - FOTO SLIDE PERLAHAN; CLOCK BADGE IS A STATIC OVERLAY ON TOP) */}
      <div className="w-full max-w-xs sm:max-w-sm md:max-w-md aspect-[3/4] max-h-[58vh] sm:max-h-[62vh] relative rounded-[22px] overflow-hidden border border-[#D8CFC2] bg-[#FFFDFC] shadow-inner mx-auto flex items-center justify-center flex-1 my-auto">
        {/* Outgoing Image Layer (Sliding Out Left - 1600ms) */}
        {isPhotoTransitioning && outgoingGuest && renderPhotoLayer(outgoingGuest, true)}

        {/* Active / Incoming Image Layer (Sliding In Right - 1600ms) */}
        {activeGuest && renderPhotoLayer(activeGuest, false)}

        {/* ENLARGED REALTIME CURRENT CLOCK FLOATING BADGE (STATIC OVERLAY AT Z-30 - DOES NOT SLIDE WITH PHOTO) */}
        <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="bg-[#FFFDFC]/92 border border-[#D8CFC2] px-4 py-1.5 sm:px-6 sm:py-2 rounded-2xl shadow-md backdrop-blur-xs flex items-center space-x-2">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-[#2F6F4F] shrink-0" />
            <span className="text-sm sm:text-lg lg:text-xl font-bold text-[#2F6F4F] tabular-nums tracking-wide">
              {timeStringWIB} WIB
            </span>
          </div>
        </div>
      </div>

      {/* 3. CARD FOOTER: TERIMA KASIH TELAH BERKUNJUNG (BOTTOM CENTER INSIDE CARD - 100% STATIC) */}
      <div className="w-full flex-none pt-3 mt-3 border-t border-[#D8CFC2]/70 text-center relative z-30">
        <p className="text-sm sm:text-base font-semibold text-[#6B625A] tracking-wide">
          Terima kasih telah berkunjung
        </p>
      </div>
    </div>
  )
}

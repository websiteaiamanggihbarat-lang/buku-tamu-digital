import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Camera,
  RefreshCw,
  X,
  Send,
  LoaderCircle,
  AlertCircle,
  Check,
  RotateCcw,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { formatDateTimeWIB } from '../lib/dateTime'
import logoKKN from '../assets/logo-kkn.png'
import logoNagari from '../assets/logo-nagari.png'

export default function FormTamu() {
  const [nama, setNama] = useState('')
  const [alamat, setAlamat] = useState('')
  const [fileSelfie, setFileSelfie] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  // State khusus untuk ringkasan data sukses setelah submit berhasil
  const [submittedData, setSubmittedData] = useState(null)

  // State khusus Kamera In-Page & Shutter Flash
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [shutterFlashing, setShutterFlashing] = useState(false)

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const capturingRef = useRef(false)
  const alamatRef = useRef(null)
  const errorAlertRef = useRef(null)

  // Auto-grow textarea height handler untuk Alamat (Tinggi awal sama dengan Nama Lengkap = 52px)
  const adjustAlamatHeight = () => {
    if (alamatRef.current) {
      alamatRef.current.style.height = '52px'
      alamatRef.current.style.height = `${Math.max(52, alamatRef.current.scrollHeight)}px`
    }
  }

  const handleAlamatChange = (e) => {
    setAlamat(e.target.value)
    adjustAlamatHeight()
  }

  // Function reusable untuk menghentikan seluruh track kamera
  const stopCamera = () => {
    capturingRef.current = false
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraOpen(false)
  }

  // Cleanup component: hentikan kamera dan revoke previewUrl saat unmount
  useEffect(() => {
    return () => {
      stopCamera()
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  // Menghubungkan MediaStream ke elemen <video> saat cameraOpen berubah
  useEffect(() => {
    if (cameraOpen && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [cameraOpen])

  // Function untuk memulai kamera realtime (kamera depan preferred)
  const startCamera = async () => {
    setCameraError('')
    setErrorMessage('')
    capturingRef.current = false

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Kamera tidak didukung pada browser ini.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      })

      streamRef.current = stream
      setCameraOpen(true)
    } catch (err) {
      console.error('Camera error:', err)
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError('Izin kamera ditolak. Izinkan akses kamera pada browser lalu coba kembali.')
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('Kamera tidak ditemukan pada perangkat ini.')
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setCameraError('Kamera tidak dapat dibuka. Silakan coba kembali.')
      } else {
        setCameraError('Kamera tidak dapat dibuka. Silakan coba kembali.')
      }
    }
  }

  // Function untuk menangkap frame dari video dan mengonversinya menjadi File JPEG
  const capturePhoto = useCallback(() => {
    if (capturingRef.current) return
    capturingRef.current = true

    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) {
      capturingRef.current = false
      return
    }

    if (video.videoWidth === 0 || video.videoHeight === 0) {
      setErrorMessage('Kamera belum siap. Silakan coba beberapa saat lagi.')
      capturingRef.current = false
      return
    }

    // Efek shutter flash visual ringan (180ms)
    setShutterFlashing(true)

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      capturingRef.current = false
      setShutterFlashing(false)
      return
    }

    // Transformasi cermin horizontal (mirror) agar foto sesuai tampilan preview selfie
    ctx.save()
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    ctx.restore()

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setErrorMessage('Gagal mengambil foto. Silakan coba kembali.')
          capturingRef.current = false
          setShutterFlashing(false)
          return
        }

        const fileName = `selfie-${Date.now()}.jpg`
        const file = new File([blob], fileName, { type: 'image/jpeg' })

        if (previewUrl) {
          URL.revokeObjectURL(previewUrl)
        }
        const newPreviewUrl = URL.createObjectURL(file)

        setFileSelfie(file)
        setPreviewUrl(newPreviewUrl)
        stopCamera()
        capturingRef.current = false
        setTimeout(() => setShutterFlashing(false), 200)
      },
      'image/jpeg',
      0.9
    )
  }, [previewUrl])

  // Handler klik / ketukan touchpad pada area live camera preview
  const handleCameraAreaClick = () => {
    if (!cameraOpen) return
    if (capturingRef.current) return
    capturePhoto()
  }

  // Keyboard shortcut listener (Space key shutter)
  useEffect(() => {
    if (!cameraOpen) return

    const handleKeyDown = (event) => {
      if (event.repeat) return
      if (event.code !== 'Space') return

      const target = event.target
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable

      if (isTyping) return

      event.preventDefault()
      capturePhoto()
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [cameraOpen, capturePhoto])

  // Function untuk membuang foto lama dan membuka kamera kembali
  const retakePhoto = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(null)
    setFileSelfie(null)
    setCameraError('')
    startCamera()
  }

  // Handler untuk mereset Success Card dan membuka kembali Form kosong bagi tamu berikutnya
  const handleResetForNextGuest = () => {
    setSubmittedData(null)
    setErrorMessage('')
    setNama('')
    setAlamat('')
    setFileSelfie(null)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
    if (alamatRef.current) {
      alamatRef.current.style.height = '52px'
    }
    stopCamera()
  }

  // Calculate dynamic progress step
  const identitasValid = Boolean(nama.trim() && alamat.trim())
  const selfieValid = Boolean(fileSelfie)

  let progressPercentage = 0
  if (submittedData) {
    progressPercentage = 100
  } else if (selfieValid) {
    progressPercentage = 75
  } else if (identitasValid) {
    progressPercentage = 40
  }

  // Scroll into view smooth for error alert
  useEffect(() => {
    if (errorMessage && errorAlertRef.current) {
      errorAlertRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [errorMessage])

  // Form submit handler
  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMessage('')

    // 1. Validasi JavaScript Nama
    if (!nama.trim()) {
      setErrorMessage('Nama lengkap wajib diisi.')
      return
    }

    // 2. Validasi JavaScript Alamat
    if (!alamat.trim()) {
      setErrorMessage('Alamat wajib diisi.')
      return
    }

    // 3. Validasi Foto Selfie (Harus SEBELUM upload foto)
    if (!fileSelfie) {
      setErrorMessage('Silakan ambil foto selfie terlebih dahulu.')
      return
    }

    // 4. Validasi ukuran file (max 5 MB)
    if (fileSelfie.size > 5 * 1024 * 1024) {
      setErrorMessage('Ukuran foto maksimal 5 MB.')
      return
    }

    setLoading(true)

    try {
      // 5. PRE-CHECK DUPLIKAT NAMA HARI INI VIA RPC (SEBELUM UPLOAD STORAGE)
      try {
        const { data: isDuplicate, error: rpcError } = await supabase
          .rpc('guest_name_submitted_today', { p_name: nama.trim() })

        if (!rpcError && isDuplicate === true) {
          setErrorMessage('Nama ini sudah mengisi Buku Tamu hari ini.')
          setLoading(false)
          return
        }
      } catch (rpcErr) {
        console.warn('RPC precheck error/unavailable, fallback to DB unique index guard:', rpcErr)
      }

      // 6. UPLOAD FOTO SELFIE KE STORAGE (Bucket 'selfies')
      const fileName = `${Date.now()}-${crypto.randomUUID()}.jpg`
      const filePath = `guest_selfies/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('selfies')
        .upload(filePath, fileSelfie, {
          contentType: fileSelfie.type,
          upsert: false,
        })

      if (uploadError) {
        console.error('Storage upload error:', uploadError)
        setErrorMessage('Foto gagal diunggah. Silakan coba lagi.')
        return
      }

      // 7. INSERT DATA KE TABEL 'buku_tamu'
      const { data: insertedData, error: dbError } = await supabase
        .from('buku_tamu')
        .insert({
          nama: nama.trim(),
          alamat: alamat.trim(),
          foto_path: filePath,
        })
        .select('nama, alamat, created_at')
        .single()

      if (dbError) {
        console.error('Database insert error:', { filePath, error: dbError })

        // Penanganan khusus jika terjadi PostgreSQL Unique Violation (Code 23505)
        if (
          dbError.code === '23505' ||
          dbError.message?.includes('23505') ||
          dbError.message?.includes('buku_tamu_unique_name_per_wib_day') ||
          dbError.details?.includes('23505')
        ) {
          setErrorMessage('Nama ini sudah mengisi Buku Tamu hari ini.')
        } else {
          setErrorMessage('Data gagal disimpan. Silakan coba kembali atau hubungi petugas.')
        }
        return
      }

      // 8. Buat objek data sukses untuk tampilan Success Card
      const successObj = {
        nama: insertedData?.nama || nama.trim(),
        alamat: insertedData?.alamat || alamat.trim(),
        created_at: insertedData?.created_at || new Date().toISOString(),
      }

      setSubmittedData(successObj)

      // 9. Matikan kamera & bersihkan input state form
      stopCamera()
      setNama('')
      setAlamat('')
      setFileSelfie(null)
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
        setPreviewUrl(null)
      }
      if (alamatRef.current) {
        alamatRef.current.style.height = '52px'
      }
    } catch (err) {
      console.error('Submit error:', err)
      setErrorMessage(err.message || 'Terjadi kesalahan. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  // TAMPILAN IN-PAGE SUCCESS CARD JIKA SUBMIT BERHASIL (HIJAU STATUS #2F6F4F, EMAS #C89B3C, CHARCOAL #2E2A26, BORDER #D8CFC2)
  if (submittedData) {
    return (
      <div className="space-y-6 font-sans animate-successCardEnter relative">
        {/* LIGHTWEIGHT CONFETTI PARTICLES BURST (Hijau Status #2F6F4F & Emas #C89B3C) */}
        <div aria-hidden="true" className="absolute top-2 inset-x-0 flex justify-center gap-6 pointer-events-none z-20">
          <span className="w-2 h-2 rounded-full bg-[#2F6F4F] animate-confettiBurst [animation-delay:50ms]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#C89B3C] animate-confettiBurst [animation-delay:150ms]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#2F6F4F] animate-confettiBurst [animation-delay:100ms]" />
          <span className="w-2 h-2 rounded-full bg-[#D8CFC2] animate-confettiBurst [animation-delay:200ms]" />
          <span className="w-2 h-2 rounded-full bg-[#C89B3C] animate-confettiBurst [animation-delay:250ms]" />
        </div>

        {/* AREA LOGO (Logo KKN + Logo Nagari Transparan - WARNA ASLI UNTOUCHED) */}
        <div className="flex items-center justify-center gap-3 sm:gap-4 mb-4 sm:mb-5">
          <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center animate-logoLeftEnter">
            <img
              src={logoKKN}
              alt="Logo KKN"
              className="max-w-full max-h-full object-contain animate-logoFloat"
            />
          </div>
          <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center animate-logoRightEnter [animation-delay:100ms]">
            <img
              src={logoNagari}
              alt="Logo Nagari"
              className="max-w-full max-h-full object-contain animate-logoFloat [animation-delay:500ms]"
            />
          </div>
        </div>

        {/* SUCCESS CARD CONTAINER UTAMA WITH SURFACE PUTIH GADING #FFFDFC & BORDER #D8CFC2 */}
        <div className="bg-[#FFFDFC] border border-[#D8CFC2] rounded-3xl p-6 sm:p-10 shadow-lg text-center space-y-6 max-w-lg mx-auto">
          {/* Icon Checkmark Success (Hijau Status #2F6F4F) */}
          <div className="w-16 h-16 bg-[#2F6F4F]/10 text-[#2F6F4F] border border-[#2F6F4F]/25 rounded-full flex items-center justify-center mx-auto shadow-2xs animate-checkPop animate-ringPulseOnce">
            <Check className="w-8 h-8 stroke-[2.5]" />
          </div>

          {/* Judul & Subjudul Success */}
          <div className="space-y-1 animate-fadeUp [animation-delay:100ms]">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2E2A26] tracking-tight">
              Data Berhasil Dikirim
            </h2>
            <p className="text-sm sm:text-base text-[#2F6F4F] font-semibold">
              Terima kasih telah berkunjung.
            </p>
            <div className="w-16 h-1 bg-[#C89B3C] rounded-full mx-auto pt-0.5 mt-2 shadow-2xs animate-dividerExpand origin-center" />
          </div>

          {/* Ringkasan Data Kunjungan (Surface #FFFDFC & Text #2E2A26) */}
          <div className="bg-[#FFFDFC] border border-[#D8CFC2] rounded-2xl p-5 text-left space-y-4 shadow-2xs animate-fadeUp [animation-delay:260ms]">
            <div>
              <span className="text-xs font-semibold text-[#6B625A] uppercase tracking-wider block">
                Nama Lengkap
              </span>
              <p className="text-base sm:text-lg font-bold text-[#2E2A26] mt-0.5 break-words">
                {submittedData.nama}
              </p>
            </div>

            <div className="border-t border-[#D8CFC2] pt-3">
              <span className="text-xs font-semibold text-[#6B625A] uppercase tracking-wider block">
                Alamat
              </span>
              <p className="text-sm sm:text-base font-medium text-[#2E2A26] mt-0.5 break-words">
                {submittedData.alamat}
              </p>
            </div>

            <div className="border-t border-[#D8CFC2] pt-3">
              <span className="text-xs font-semibold text-[#6B625A] uppercase tracking-wider block">
                Waktu Berkunjung
              </span>
              <p className="text-xs sm:text-sm font-bold text-[#2F6F4F] mt-0.5 tabular-nums">
                {formatDateTimeWIB(submittedData.created_at)}
              </p>
            </div>
          </div>

          {/* Tombol Aksi: Isi Tamu Berikutnya (Primary Hijau #2F6F4F & Hover #255A40) */}
          <div className="pt-2 animate-fadeUp [animation-delay:340ms]">
            <button
              type="button"
              onClick={handleResetForNextGuest}
              className="w-full py-3.5 px-5 bg-[#2F6F4F] hover:bg-[#255A40] active:bg-[#255A40] hover:-translate-y-0.5 active:scale-[0.985] text-[#FFFDFC] font-semibold rounded-xl shadow-md hover:shadow-lg shadow-[#2F6F4F]/18 transition-all duration-200 text-base flex items-center justify-center space-x-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Isi Tamu Berikutnya</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // TAMPILAN FORM UTAMA BUKU TAMU
  return (
    <div className="space-y-6 font-sans">
      {/* Element Canvas tersembunyi untuk proses capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* AREA LOGO (Logo KKN + Logo Nagari Transparan - WARNA ASLI UNTOUCHED) */}
      <div className="flex items-center justify-center gap-3 sm:gap-4 mb-3 sm:mb-4">
        <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center animate-logoLeftEnter">
          <img
            src={logoKKN}
            alt="Logo KKN"
            className="max-w-full max-h-full object-contain animate-logoFloat"
          />
        </div>
        <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center animate-logoRightEnter [animation-delay:100ms]">
          <img
            src={logoNagari}
            alt="Logo Nagari"
            className="max-w-full max-h-full object-contain animate-logoFloat [animation-delay:500ms]"
          />
        </div>
      </div>

      {/* HEADER: JUDUL "BUKU TAMU DIGITAL" (Charcoal #2E2A26 & Emas Aksen #C89B3C) */}
      <div className="text-center">
        <div className="overflow-hidden">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2E2A26] tracking-tight animate-textReveal">
            Buku Tamu Digital
          </h1>
        </div>
        <div className="w-16 h-1 bg-[#C89B3C] rounded-full mx-auto my-1.5 shadow-2xs animate-dividerExpand origin-center [animation-delay:250ms]" />
        <p className="text-xs sm:text-sm text-[#6B625A] font-normal mb-3 animate-fadeUp [animation-delay:350ms]">
          Silakan isi data kunjungan Anda.
        </p>
      </div>

      {/* PROGRESS STATUS INDICATOR (Active: Hijau #2F6F4F, Completed: Emas/Hijau #347A57, Inactive: Abu #D8CFC2) */}
      <div className="py-1 px-1 mb-2 animate-fadeUp [animation-delay:400ms]">
        <div className="relative flex items-center justify-between max-w-sm mx-auto">
          {/* Progress Connecting Line Track */}
          <div className="absolute top-1/2 left-4 right-4 -translate-y-1/2 h-1 bg-[#D8CFC2] rounded-full z-0 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ease-out rounded-full ${
                selfieValid || submittedData ? 'bg-[#347A57]' : 'bg-[#2F6F4F]'
              }`}
              style={{ width: `${progressPercentage}%` }}
            />
          </div>

          {/* Step 1: Identitas */}
          <div className="relative z-10 flex flex-col items-center group cursor-default">
            <div
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                identitasValid
                  ? 'bg-[#347A57] text-[#FFFDFC] shadow-2xs'
                  : 'bg-[#2F6F4F] text-[#FFFDFC] ring-4 ring-[#2F6F4F]/15 scale-105'
              }`}
            >
              {identitasValid ? <Check className="w-4 h-4 stroke-[3]" /> : '1'}
            </div>
            <span className="text-[10px] sm:text-xs font-semibold mt-1 text-[#2E2A26]">
              Identitas
            </span>
          </div>

          {/* Step 2: Selfie */}
          <div className="relative z-10 flex flex-col items-center group cursor-default">
            <div
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                selfieValid
                  ? 'bg-[#347A57] text-[#FFFDFC] shadow-2xs'
                  : identitasValid
                  ? 'bg-[#FFFDFC] text-[#2F6F4F] border-2 border-[#2F6F4F] ring-4 ring-[#2F6F4F]/15 scale-105'
                  : 'bg-[#F6F2EA] text-[#6B625A] border border-[#D8CFC2]'
              }`}
            >
              {selfieValid ? <Check className="w-4 h-4 stroke-[3]" /> : '2'}
            </div>
            <span
              className={`text-[10px] sm:text-xs font-semibold mt-1 ${
                identitasValid ? 'text-[#2E2A26]' : 'text-[#6B625A]'
              }`}
            >
              Selfie
            </span>
          </div>

          {/* Step 3: Selesai */}
          <div className="relative z-10 flex flex-col items-center group cursor-default">
            <div
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                submittedData
                  ? 'bg-[#347A57] text-[#FFFDFC] shadow-2xs'
                  : 'bg-[#F6F2EA] text-[#6B625A] border border-[#D8CFC2]'
              }`}
            >
              3
            </div>
            <span className="text-[10px] sm:text-xs font-semibold mt-1 text-[#6B625A]">
              Selesai
            </span>
          </div>
        </div>
      </div>

      {/* FORM UTAMA: CLEAN & MINIMAL FORM FIELDS */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Alert Error dengan Coklat Strong #6F472F & Soft Shake Animation */}
        {errorMessage && (
          <div
            ref={errorAlertRef}
            className="bg-[#8A5A3C]/10 border border-[#8A5A3C] text-[#6F472F] p-4 rounded-xl text-sm font-medium flex items-start space-x-2.5 shadow-2xs animate-errorShake animate-fadeIn"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#8A5A3C]" />
            <div className="flex-1">
              <p className="text-sm text-[#6F472F] font-semibold">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* INPUT NAMA LENGKAP & ALAMAT (SURFACE #FFFDFC, TEXT #2E2A26, PLACEHOLDER #6B625A, FOCUS #2F6F4F, BORDER #D8CFC2) */}
        <div className="space-y-4 animate-fieldEnter [animation-delay:200ms]">
          {/* Input Nama Lengkap */}
          <div className="group relative">
            <label
              htmlFor="nama"
              className="block text-sm sm:text-base font-semibold text-[#2E2A26] group-focus-within:text-[#2F6F4F] transition-colors duration-200 mb-1.5"
            >
              Nama Lengkap <span className="text-[#8A5A3C]">*</span>
            </label>
            <div className="relative">
              <input
                id="nama"
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                maxLength={255}
                required
                disabled={loading}
                placeholder="Masukkan nama lengkap"
                className={`w-full h-13 sm:h-14 rounded-xl border bg-[#FFFDFC] px-4 pr-10 text-base text-[#2E2A26] placeholder:text-[#6B625A] focus:border-[#2F6F4F] focus:ring-4 focus:ring-[#2F6F4F]/12 outline-none transition-all duration-200 shadow-2xs hover:border-[#C89B3C] disabled:bg-[#F6F2EA] disabled:cursor-not-allowed ${
                  errorMessage?.includes('Nama')
                    ? 'border-[#8A5A3C] focus:border-[#8A5A3C] focus:ring-[#8A5A3C]/12 animate-errorShake'
                    : 'border-[#D8CFC2]'
                }`}
              />
              {nama.trim() && (
                <Check className="w-4 h-4 text-[#347A57] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none animate-scaleIn stroke-[2.5]" />
              )}
            </div>
          </div>

          {/* Input Alamat */}
          <div className="group relative">
            <label
              htmlFor="alamat"
              className="block text-sm sm:text-base font-semibold text-[#2E2A26] group-focus-within:text-[#2F6F4F] transition-colors duration-200 mb-1.5"
            >
              Alamat <span className="text-[#8A5A3C]">*</span>
            </label>
            <div className="relative">
              <textarea
                id="alamat"
                ref={alamatRef}
                value={alamat}
                onChange={handleAlamatChange}
                required
                rows={1}
                disabled={loading}
                placeholder="Masukkan alamat asal"
                className="w-full min-h-[52px] h-[52px] rounded-xl border border-[#D8CFC2] bg-[#FFFDFC] px-4 py-3.5 pr-10 text-base text-[#2E2A26] placeholder:text-[#6B625A] focus:border-[#2F6F4F] focus:ring-4 focus:ring-[#2F6F4F]/12 outline-none transition-all duration-200 resize-none overflow-hidden shadow-2xs hover:border-[#C89B3C] disabled:bg-[#F6F2EA] disabled:cursor-not-allowed"
              />
              {alamat.trim() && (
                <Check className="w-4 h-4 text-[#347A57] absolute right-3.5 top-4 pointer-events-none animate-scaleIn stroke-[2.5]" />
              )}
            </div>
          </div>
        </div>

        {/* FOTO SELFIE AREA (ACTION: SECONDARY COKLAT #8A5A3C / HOVER #6F472F, FRAMING: GOLD #C89B3C, LIVE: HIJAU #347A57) */}
        <div className="space-y-2 pt-1 animate-fieldEnter [animation-delay:320ms]">
          <div className="flex items-center justify-between">
            <label className="block text-sm sm:text-base font-semibold text-[#2E2A26]">
              Foto Selfie <span className="text-[#8A5A3C]">*</span>
            </label>
            {selfieValid && (
              <span className="text-xs font-semibold text-[#347A57] bg-[#347A57]/10 px-2.5 py-0.5 rounded-full inline-flex items-center space-x-1 animate-fadeIn">
                <Check className="w-3 h-3 stroke-[2.5]" />
                <span>Foto Siap</span>
              </span>
            )}
          </div>
          <span className="text-xs sm:text-sm text-[#6B625A] block">
            Ambil foto langsung menggunakan kamera perangkat.
          </span>

          {/* Error khusus Kamera */}
          {cameraError && (
            <div className="bg-[#8A5A3C]/10 border border-[#8A5A3C] text-[#6F472F] p-3.5 rounded-xl text-xs sm:text-sm font-medium flex items-start space-x-2.5 shadow-2xs animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#8A5A3C]" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* STATE 1: Kamera Belum Dibuka & Belum Ada Foto (Tombol Sekunder Coklat #8A5A3C / Hover #6F472F) */}
          {!cameraOpen && !fileSelfie && (
            <button
              type="button"
              onClick={startCamera}
              disabled={loading}
              className="w-full py-3.5 px-4 bg-[#FFFDFC] hover:bg-[#F6F2EA] hover:-translate-y-0.5 active:scale-[0.985] text-[#8A5A3C] border border-[#D8CFC2] hover:border-[#8A5A3C] font-semibold rounded-xl transition-all duration-200 text-base flex items-center justify-center space-x-2 cursor-pointer shadow-2xs hover:shadow-xs disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              <Camera className="w-5 h-5 text-[#8A5A3C]" />
              <span>Ambil Foto Selfie</span>
            </button>
          )}

          {/* STATE 2: Kamera Terbuka (Live Preview Realtime PORTRAIT 3:4 dengan Framing Corners Emas #C89B3C & Status Live Hijau #347A57) */}
          {cameraOpen && (
            <div className="space-y-3 animate-cameraEnter pt-1">
              {/* Wrapper area preview kamera portrait 3:4 yang dapat diklik/diketuk */}
              <div
                onClick={handleCameraAreaClick}
                role="button"
                tabIndex={0}
                aria-label="Preview kamera. Klik atau ketuk untuk mengambil foto."
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleCameraAreaClick()
                  }
                }}
                className="relative w-full max-w-xs sm:max-w-sm mx-auto aspect-[3/4] rounded-2xl overflow-hidden bg-slate-950 border-2 border-[#2F6F4F] shadow-md flex items-center justify-center cursor-pointer select-none group"
              >
                {/* Framing Corner Brackets Accent Emas #C89B3C (┌ ┐ └ ┘) */}
                <div aria-hidden="true" className="absolute inset-3 border border-white/20 rounded-xl pointer-events-none z-10">
                  <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-[#C89B3C]" />
                  <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-[#C89B3C]" />
                  <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-[#C89B3C]" />
                  <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-[#C89B3C]" />
                </div>

                {/* Visual Shutter Flash Overlay */}
                {shutterFlashing && (
                  <div className="absolute inset-0 bg-white z-20 pointer-events-none animate-shutterFlash" />
                )}

                {/* Badge Overlay Live Indicator (Hijau Status #347A57) */}
                <div className="absolute top-3 left-3 z-10 bg-slate-950/80 text-[#FFFDFC] border border-[#347A57]/40 px-2.5 py-1 rounded-full text-xs font-bold tracking-wider inline-flex items-center space-x-1.5 backdrop-blur-xs">
                  <span className="w-2 h-2 rounded-full bg-[#347A57] animate-ping" />
                  <span>Kamera Aktif</span>
                </div>

                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  aria-label="Preview kamera selfie"
                  className="w-full h-full object-cover object-center -scale-x-100"
                />

                {/* Overlay petunjuk visual gradient bottom */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent p-3 text-center pointer-events-none z-10">
                  <p className="text-xs sm:text-sm text-white/95 font-semibold drop-shadow-sm flex items-center justify-center space-x-1.5">
                    <Camera className="w-4 h-4 text-[#C89B3C]" />
                    <span>Ketuk area ini untuk mengambil foto</span>
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#6B625A] text-center font-medium">
                Tekan <kbd className="px-2 py-0.5 bg-[#F6F2EA] border border-[#D8CFC2] text-[#8A5A3C] rounded font-mono text-xs font-bold shadow-2xs">SPACE</kbd> atau ketuk kamera untuk mengambil foto.
              </p>

              <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    capturePhoto()
                  }}
                  disabled={loading}
                  className="py-3 px-4 bg-[#8A5A3C] hover:bg-[#6F472F] active:bg-[#6F472F] hover:-translate-y-0.5 active:scale-[0.985] disabled:opacity-60 text-[#FFFDFC] font-semibold rounded-xl shadow-md shadow-[#8A5A3C]/16 transition-all duration-200 text-base flex items-center justify-center space-x-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Camera className="w-4 h-4" />
                  <span>Ambil Foto</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    stopCamera()
                  }}
                  disabled={loading}
                  className="py-3 px-4 bg-[#FFFDFC] border border-[#D8CFC2] text-[#2E2A26] hover:border-[#8A5A3C] hover:-translate-y-0.5 active:scale-[0.985] font-semibold rounded-xl transition-all duration-200 text-base flex items-center justify-center space-x-1.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <X className="w-4 h-4" />
                  <span>Batal</span>
                </button>
              </div>
            </div>
          )}

          {/* STATE 3: Foto Berhasil Di-capture (Preview Result Portrait 3:4) */}
          {fileSelfie && previewUrl && !cameraOpen && (
            <div className="space-y-3 text-center animate-previewEnter pt-1">
              <div className="relative w-full max-w-xs sm:max-w-sm aspect-[3/4] mx-auto rounded-2xl overflow-hidden border border-[#D8CFC2] shadow-xs">
                <img
                  src={previewUrl}
                  alt="Hasil foto selfie"
                  className="w-full h-full object-cover object-center"
                />
              </div>

              <p className="text-sm font-semibold text-[#2E2A26] flex items-center justify-center space-x-1.5">
                <Check className="w-4 h-4 text-[#347A57]" />
                <span>Foto siap digunakan</span>
              </p>

              <div>
                <button
                  type="button"
                  onClick={retakePhoto}
                  disabled={loading}
                  className="inline-flex items-center space-x-2 py-2.5 px-5 bg-[#FFFDFC] hover:bg-[#F6F2EA] hover:-translate-y-0.5 active:scale-[0.985] text-[#8A5A3C] border border-[#D8CFC2] hover:border-[#8A5A3C] font-semibold rounded-xl text-sm transition-all duration-200 cursor-pointer disabled:opacity-50 shadow-2xs"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Foto Ulang</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* KONFIRMASI & SUBMIT CTA CARD (PRIMARY BRAND: HIJAU #2F6F4F & HOVER HIJAU GELAP #255A40) */}
        <div className="pt-2 space-y-3 animate-fieldEnter [animation-delay:420ms]">
          <div className="flex items-center justify-between text-xs text-[#6B625A] px-1 font-medium">
            <span className="flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C89B3C]" />
              <span>Konfirmasi</span>
            </span>
            <span>Pastikan data sudah benar</span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 sm:py-4 px-5 text-[#FFFDFC] font-semibold rounded-xl transition-all duration-200 text-base sm:text-lg flex items-center justify-center space-x-2 cursor-pointer disabled:cursor-not-allowed group relative overflow-hidden ${
              identitasValid && selfieValid
                ? 'bg-[#2F6F4F] hover:bg-[#255A40] active:bg-[#255A40] hover:-translate-y-0.5 active:scale-[0.985] shadow-lg shadow-[#2F6F4F]/25'
                : 'bg-[#2F6F4F]/90 hover:bg-[#255A40] active:bg-[#255A40] hover:-translate-y-0.5 active:scale-[0.985] shadow-md shadow-[#2F6F4F]/16'
            }`}
          >
            {/* Desktop Light Sheen Sweep Pseudo-element on Hover */}
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none"
            />

            {loading ? (
              <>
                <LoaderCircle className="w-5 h-5 animate-spin" />
                <span>Mengirim data...</span>
              </>
            ) : (
              <>
                <Send className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-0.5 text-[#FFFDFC]" />
                <span>Kirim Data Buku Tamu</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

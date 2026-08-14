import { useState, useEffect } from 'react'
import { Link, useNavigate, Navigate } from 'react-router'
import { Eye, EyeOff, Lock, ArrowLeft } from 'lucide-react'
import AmbientBackground from '../components/AmbientBackground'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const { isAdmin, authLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    setErrorMessage('')
    setLoading(false)
  }, [])

  // Jika auth masih memuat sesi dari Supabase
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F6F2EA] flex items-center justify-center font-sans">
        <div className="bg-[#FFFDFC] border border-[#D8CFC2] p-6 rounded-2xl shadow-xs text-center space-y-3">
          <div className="w-8 h-8 border-4 border-[#2F6F4F] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-[#6B625A]">Memverifikasi sesi Admin...</p>
        </div>
      </div>
    )
  }

  // Jika Admin sudah login/authenticated, redirect otomatis ke /dashboard
  if (isAdmin) {
    return <Navigate to="/dashboard" replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMessage('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setErrorMessage('Email dan password wajib diisi.')
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      })

      if (error) {
        console.error('Admin signInWithPassword error:', {
          name: error.name,
          message: error.message,
          status: error.status,
        })
        setErrorMessage('Email atau password Admin tidak valid.')
        return
      }

      console.info('Admin login berhasil')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      console.error('Admin login catch error:', err)
      setErrorMessage('Email atau password Admin tidak valid.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col justify-center items-center p-4 font-sans relative">
      <AmbientBackground />

      <div className="bg-[#FFFDFC] w-full max-w-md rounded-3xl shadow-xl border border-[#D8CFC2] p-6 sm:p-8 relative space-y-6 animate-scaleIn z-10">
        {/* Header Login Admin */}
        <div className="text-center space-y-2">
          <div className="w-13 h-13 bg-[#2F6F4F]/10 text-[#2F6F4F] border border-[#D8CFC2] rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#2E2A26]">Login Admin</h1>
          <div className="w-12 h-0.5 bg-[#C89B3C] rounded-full mx-auto" />
          <p className="text-xs sm:text-sm text-[#6B625A]">
            Masukkan email dan password Admin untuk mengelola data.
          </p>
        </div>

        {/* Form Login */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {errorMessage && (
            <div className="bg-[#8A5A3C]/10 border border-[#8A5A3C] text-[#6F472F] p-3.5 rounded-xl text-xs sm:text-sm font-semibold">
              {errorMessage}
            </div>
          )}

          {/* Email Input */}
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-[#2E2A26] mb-1.5">
              Email Admin <span className="text-[#8A5A3C]">*</span>
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@nagari.id"
              className="w-full h-12 px-4 bg-[#FFFDFC] border border-[#D8CFC2] rounded-xl text-[#2E2A26] text-sm focus:border-[#2F6F4F] focus:ring-4 focus:ring-[#2F6F4F]/12 outline-none transition shadow-2xs"
            />
          </div>

          {/* Password Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="admin-password" className="block text-xs font-semibold text-[#2E2A26]">
                Password <span className="text-[#8A5A3C]">*</span>
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-[#8A5A3C] hover:text-[#6F472F] font-semibold hover:underline"
              >
                Lupa password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-12 px-4 pr-11 bg-[#FFFDFC] border border-[#D8CFC2] rounded-xl text-[#2E2A26] text-sm focus:border-[#2F6F4F] focus:ring-4 focus:ring-[#2F6F4F]/12 outline-none transition shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#6B625A] hover:text-[#2E2A26] cursor-pointer"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 bg-[#2F6F4F] hover:bg-[#255A40] disabled:opacity-60 text-[#FFFDFC] font-semibold rounded-xl shadow-md shadow-[#2F6F4F]/16 transition text-sm sm:text-base cursor-pointer disabled:cursor-not-allowed active:scale-98"
          >
            {loading ? 'Memproses...' : 'Masuk Sebagai Admin'}
          </button>
        </form>

        {/* Back Link ke Guest Form */}
        <div className="text-center pt-2 border-t border-[#D8CFC2]">
          <Link
            to="/"
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#2F6F4F] hover:text-[#255A40] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Form Buku Tamu</span>
          </Link>
        </div>
      </div>
    </div>
  )
}

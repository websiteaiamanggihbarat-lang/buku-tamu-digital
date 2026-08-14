import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { Lock, Save, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react'
import AmbientBackground from '../components/AmbientBackground'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

export default function SetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const { session, authLoading } = useAuth()
  const navigate = useNavigate()

  // Bersihkan hash token dari URL jika ada untuk keamanan
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (!password || password.length < 8) {
      setErrorMessage('Password minimal 8 karakter.')
      return
    }

    if (password !== confirmPassword) {
      setErrorMessage('Konfirmasi password tidak sama.')
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      })

      if (error) {
        console.error('Update password error:', error)
        setErrorMessage(error.message || 'Gagal menyimpan password baru.')
        return
      }

      setSuccessMessage('Password Admin berhasil disimpan.')
      setPassword('')
      setConfirmPassword('')

      // Navigasi ke Dashboard setelah delay singkat
      setTimeout(() => {
        navigate('/dashboard', { replace: true })
      }, 1500)
    } catch (err) {
      console.error('Update password catch error:', err)
      setErrorMessage('Gagal menyimpan password baru.')
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F6F2EA] flex flex-col justify-center items-center p-4 font-sans relative">
        <AmbientBackground />
        <div className="bg-[#FFFDFC] rounded-3xl p-8 border border-[#D8CFC2] shadow-sm text-center space-y-3 relative z-10">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#2F6F4F] border-t-transparent"></div>
          <p className="text-sm font-semibold text-[#2E2A26]">Memverifikasi link...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#F6F2EA] flex flex-col justify-center items-center p-4 font-sans relative">
        <AmbientBackground />
        <div className="bg-[#FFFDFC] rounded-3xl p-8 sm:p-10 border border-[#D8CFC2] shadow-xl text-center max-w-md w-full space-y-4 relative z-10">
          <div className="w-14 h-14 bg-[#8A5A3C]/10 text-[#6F472F] border border-[#8A5A3C] rounded-2xl flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-[#2E2A26]">Link Tidak Valid</h2>
          <p className="text-xs sm:text-sm text-[#6B625A]">
            Link reset password tidak valid atau sudah kedaluwarsa. Silakan minta link baru.
          </p>
          <Link
            to="/forgot-password"
            className="inline-block px-5 py-2.5 bg-[#2F6F4F] hover:bg-[#255A40] text-[#FFFDFC] font-semibold text-xs sm:text-sm rounded-xl shadow transition"
          >
            Kirim Ulang Link Reset Password
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col justify-center items-center p-4 font-sans relative">
      <AmbientBackground />

      <div className="bg-[#FFFDFC] rounded-3xl shadow-xl border border-[#D8CFC2] p-6 sm:p-10 max-w-md w-full space-y-6 relative z-10">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-[#2F6F4F]/10 text-[#2F6F4F] border border-[#D8CFC2] rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#2E2A26]">Atur Password Admin</h1>
          <div className="w-12 h-0.5 bg-[#C89B3C] rounded-full mx-auto" />
          <p className="text-xs sm:text-sm text-[#6B625A]">
            Silakan masukkan password baru untuk akun Admin Anda.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMessage && (
            <div className="bg-[#8A5A3C]/10 border border-[#8A5A3C] text-[#6F472F] p-3.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#8A5A3C]" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="bg-[#2F6F4F]/10 border border-[#2F6F4F]/20 text-[#2F6F4F] p-3.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <div>
            <label htmlFor="new-password" className="block text-xs font-semibold text-[#2E2A26] mb-1.5">
              Password Baru <span className="text-[#8A5A3C]">*</span>
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="w-full h-12 px-4 bg-[#FFFDFC] border border-[#D8CFC2] rounded-xl text-[#2E2A26] text-sm focus:border-[#2F6F4F] focus:ring-4 focus:ring-[#2F6F4F]/12 outline-none transition shadow-2xs"
            />
          </div>

          <div>
            <label htmlFor="confirm-password" className="block text-xs font-semibold text-[#2E2A26] mb-1.5">
              Konfirmasi Password <span className="text-[#8A5A3C]">*</span>
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password baru"
              className="w-full h-12 px-4 bg-[#FFFDFC] border border-[#D8CFC2] rounded-xl text-[#2E2A26] text-sm focus:border-[#2F6F4F] focus:ring-4 focus:ring-[#2F6F4F]/12 outline-none transition shadow-2xs"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 bg-[#2F6F4F] hover:bg-[#255A40] disabled:opacity-60 text-[#FFFDFC] font-semibold rounded-xl shadow-md shadow-[#2F6F4F]/16 transition text-sm flex items-center justify-center space-x-2 cursor-pointer disabled:cursor-not-allowed active:scale-98"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'Menyimpan...' : 'Simpan Password'}</span>
          </button>
        </form>
      </div>
    </div>
  )
}

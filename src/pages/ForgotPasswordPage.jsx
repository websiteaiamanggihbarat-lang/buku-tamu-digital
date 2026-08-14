import { useState } from 'react'
import { Link } from 'react-router'
import { Lock, ArrowLeft, Send, CheckCircle2, AlertCircle } from 'lucide-react'
import AmbientBackground from '../components/AmbientBackground'
import { supabase } from '../lib/supabase'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')

    if (!email.trim()) {
      setError('Email Admin wajib diisi.')
      return
    }

    setLoading(true)

    try {
      const redirectTo = `${window.location.origin}/set-password`
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo,
        }
      )

      if (resetError) {
        console.error('Reset password error:', resetError)
      }

      setSuccessMessage('Jika email tersebut terdaftar, link reset password telah dikirim ke email Anda.')
      setEmail('')
    } catch (err) {
      console.error('Reset password catch error:', err)
      setSuccessMessage('Jika email tersebut terdaftar, link reset password telah dikirim ke email Anda.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F2EA] flex flex-col justify-center items-center p-4 font-sans relative">
      <AmbientBackground />

      <div className="bg-[#FFFDFC] rounded-3xl shadow-xl border border-[#D8CFC2] p-6 sm:p-10 max-w-md w-full space-y-6 relative z-10">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-[#2F6F4F]/10 text-[#2F6F4F] border border-[#D8CFC2] rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#2E2A26]">Reset Password Admin</h1>
          <div className="w-12 h-0.5 bg-[#C89B3C] rounded-full mx-auto" />
          <p className="text-xs sm:text-sm text-[#6B625A]">
            Masukkan email Admin terdaftar untuk menerima link pemulihan password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-[#8A5A3C]/10 border border-[#8A5A3C] text-[#6F472F] p-3.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#8A5A3C]" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="bg-[#2F6F4F]/10 border border-[#2F6F4F]/20 text-[#2F6F4F] p-3.5 rounded-xl text-xs sm:text-sm font-semibold flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-[#2E2A26] mb-1.5">
              Email Admin <span className="text-[#8A5A3C]">*</span>
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@nagari.id"
              className="w-full h-12 px-4 bg-[#FFFDFC] border border-[#D8CFC2] rounded-xl text-[#2E2A26] text-sm focus:border-[#2F6F4F] focus:ring-4 focus:ring-[#2F6F4F]/12 outline-none transition shadow-2xs"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 bg-[#2F6F4F] hover:bg-[#255A40] disabled:opacity-60 text-[#FFFDFC] font-semibold rounded-xl shadow-md shadow-[#2F6F4F]/16 transition text-sm flex items-center justify-center space-x-2 cursor-pointer disabled:cursor-not-allowed active:scale-98"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'Mengirim Link...' : 'Kirim Link Reset Password'}</span>
          </button>
        </form>

        <div className="text-center pt-2 border-t border-[#D8CFC2]">
          <Link
            to="/dashboard"
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#2F6F4F] hover:text-[#255A40] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  )
}

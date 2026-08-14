import { Link, Navigate } from 'react-router'
import { Lock } from 'lucide-react'
import FormTamu from '../components/FormTamu'
import AmbientBackground from '../components/AmbientBackground'
import { useAuth } from '../context/AuthContext'

export default function FormPage() {
  const { isAdmin, authLoading } = useAuth()

  // Jika authenticated Admin membuka Form (/), redirect otomatis ke /dashboard setelah authLoading resolved
  if (!authLoading && isAdmin) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="guest-form-page-bg min-h-screen flex flex-col justify-between p-4 sm:p-6 md:p-8 overflow-hidden font-sans relative bg-[#F6F2EA]">
      {/* 4-Layer Animated Ambient Background Blobs */}
      <AmbientBackground />

      {/* Main Container Form Card (Putih Gading #FFFDFC Surface Card terpisah di tengah) */}
      <div className="max-w-xl w-full mx-auto my-auto relative z-10 py-4 sm:py-6">
        <div className="bg-[#FFFDFC] rounded-3xl border border-[#D8CFC2] shadow-xl shadow-[#2E2A26]/6 p-6 sm:p-8 md:p-10 space-y-6 overflow-hidden animate-formCardEnter">
          {/* Form Utama (Memuat Slot Logo, Progress Indicator, & Fields) */}
          <FormTamu />
        </div>
      </div>

      {/* Footer Navigasi Admin (Ganti [Dev] Links dengan Tombol Sekunder Login Admin) */}
      {!isAdmin && (
        <footer className="mt-6 mb-2 text-center relative z-10">
          <Link
            to="/admin/login"
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#6B625A] hover:text-[#2F6F4F] border border-[#D8CFC2] hover:border-[#2F6F4F] rounded-xl transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] bg-[#FFFDFC]/80 shadow-2xs cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 stroke-[2]" />
            <span>Login Admin</span>
          </Link>
        </footer>
      )}
    </div>
  )
}

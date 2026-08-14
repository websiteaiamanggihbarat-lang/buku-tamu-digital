import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { LogIn, LogOut, ShieldCheck, LayoutDashboard, MonitorPlay } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import logoNagari from '../assets/logo-nagari.png'

export default function Header({ onOpenLogin }) {
  const { user, isAdmin, authLoading } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      setLoggingOut(true)
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) {
        console.error('Logout error:', error)
      } else {
        console.info('Admin logout berhasil')
      }
      // Redirect ke Public Form setelah logout
      navigate('/', { replace: true })
    } catch (err) {
      console.error('Logout catch error:', err)
      navigate('/', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <header className="bg-[#FFFDFC] border-b border-[#D8CFC2] shadow-xs sticky top-0 z-30 font-sans relative">
      {/* Top Primary Green Accent Line (#2F6F4F) */}
      <div className="h-[3px] bg-[#2F6F4F] w-full absolute top-0 inset-x-0" />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-3.5 pt-3.5 relative">
        <div className="flex items-center justify-between gap-4">
          {/* IDENTITAS NAGARI (KIRI - LOGO NAGARI ASLI + BUKU TAMU DIGITAL NAGARI) */}
          <div className="flex items-center space-x-3.5 shrink-0 group">
            {/* Logo Nagari Asli Compact (Height 36px-44px Desktop - Interactive Hover Scale) */}
            <div className="h-9 sm:h-10 lg:h-11 w-auto flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-[1.03] group-hover:-translate-y-0.5">
              <img
                src={logoNagari}
                alt="Logo Nagari Aia Manggih Barat"
                className="max-h-full w-auto object-contain"
              />
            </div>

            <div>
              <h1 className="text-lg sm:text-xl font-bold text-[#2E2A26] group-hover:text-[#2F6F4F] tracking-tight leading-tight transition-colors duration-200">
                Buku Tamu Digital
              </h1>
              <p className="text-xs text-[#6B625A] font-medium leading-tight mt-0.5">
                Nagari Aia Manggih Barat | KKN UNAND Regional II
              </p>
            </div>
          </div>

          {/* Area Navigasi Khusus Admin & Auth Status (KANAN) */}
          <div className="flex items-center space-x-2 shrink-0">
            {/* Navigasi Link Khusus Admin (Hanya Dashboard & Display - Interactive Micro-Scale & Soft Tint) */}
            {isAdmin && (
              <nav className="flex items-center space-x-1.5" aria-label="Navigasi Admin">
                <Link
                  to="/dashboard"
                  title="Dashboard"
                  aria-label="Dashboard"
                  className={`p-2.5 rounded-xl transition-all duration-200 cursor-pointer active:scale-95 hover:scale-[1.04] ${
                    location.pathname === '/dashboard'
                      ? 'bg-[#2F6F4F] text-[#FFFDFC] shadow-2xs font-semibold'
                      : 'text-[#2E2A26] hover:text-[#2F6F4F] hover:bg-[#F6F2EA]'
                  }`}
                >
                  <LayoutDashboard className="w-5 h-5" />
                </Link>
                <Link
                  to="/display"
                  title="Welcome Display"
                  aria-label="Welcome Display"
                  className={`p-2.5 rounded-xl transition-all duration-200 cursor-pointer active:scale-95 hover:scale-[1.04] ${
                    location.pathname === '/display'
                      ? 'bg-[#2F6F4F] text-[#FFFDFC] shadow-2xs font-semibold'
                      : 'text-[#2E2A26] hover:text-[#2F6F4F] hover:bg-[#F6F2EA]'
                  }`}
                >
                  <MonitorPlay className="w-5 h-5" />
                </Link>
              </nav>
            )}

            {/* Area Auth Admin (Badge Status & Tombol Logout) */}
            <div className="border-l border-[#D8CFC2] pl-2 ml-1 flex items-center">
              {authLoading ? (
                <span className="w-9 h-9 flex items-center justify-center text-xs text-[#6B625A] font-medium animate-pulse">
                  ...
                </span>
              ) : isAdmin ? (
                <div className="flex items-center space-x-1">
                  <div className="hidden md:flex items-center space-x-1 px-2 text-xs font-bold text-[#2F6F4F]">
                    <ShieldCheck className="w-4 h-4 text-[#2F6F4F]" />
                    <span className="max-w-[100px] truncate text-[11px] font-semibold text-[#6B625A]">
                      {user?.email ? user.email.split('@')[0] : 'Admin'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    title="Logout Admin"
                    aria-label="Logout Admin"
                    className="p-2.5 bg-[#8A5A3C]/10 hover:bg-[#8A5A3C]/20 text-[#6F472F] border border-[#8A5A3C]/30 rounded-xl transition-all duration-200 cursor-pointer disabled:opacity-50 active:scale-95 hover:scale-[1.03] hover:shadow-xs"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/admin/login')}
                  title="Login Admin"
                  aria-label="Login Admin"
                  className="p-2.5 bg-[#2F6F4F] hover:bg-[#255A40] text-[#FFFDFC] rounded-xl transition-all duration-200 shadow-2xs cursor-pointer active:scale-95 hover:scale-[1.03] hover:shadow-xs"
                >
                  <LogIn className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

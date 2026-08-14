import { Navigate } from 'react-router'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { isAdmin, authLoading } = useAuth()

  // Tunggu hingga Supabase AuthContext selesai mengonfirmasi sesi (mencegah redirect salah saat refresh F5)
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

  // Jika belum login sebagai Admin, blokir dan arahkan ke /admin/login
  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />
  }

  return children
}

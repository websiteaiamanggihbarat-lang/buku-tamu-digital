import { Routes, Route, Navigate } from 'react-router'
import FormPage from './pages/FormPage'
import AdminLoginPage from './pages/AdminLoginPage'
import DashboardPage from './pages/DashboardPage'
import DisplayPage from './pages/DisplayPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import SetPasswordPage from './pages/SetPasswordPage'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <Routes>
      {/* Route PUBLIC untuk Pengunjung / Guest */}
      <Route path="/" element={<FormPage />} />

      {/* Route Login Admin Terdedikasi */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Route PROTECTED Khusus Admin Only */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/display"
        element={
          <ProtectedRoute>
            <DisplayPage />
          </ProtectedRoute>
        }
      />

      {/* Route Pemulihan Password Admin */}
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/set-password" element={<SetPasswordPage />} />

      {/* Catch-all fallback ke Public Form */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App

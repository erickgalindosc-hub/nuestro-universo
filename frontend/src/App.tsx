import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Heart, LockKeyhole, Sparkles } from 'lucide-react'

import InvitationPage from './pages/InvitationPage'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = sessionStorage.getItem('access_token')

  if (!token) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <main className="shell">
              <nav>
                <strong>
                  <Heart size={18} fill="currentColor" />
                  Nuestro Universo
                </strong>

                <span>
                  <LockKeyhole size={14} />
                  Espacio privado
                </span>
              </nav>

              <section className="hero">
                <small>
                  <Sparkles size={14} />
                  NUESTRO RINCÓN FAVORITO
                </small>

                <h1>
                  Todos nuestros
                  <br />
                  <em>momentos</em> viven aquí.
                </h1>

                <p>
                  Un universo pequeñito para guardar las fotos,
                  las historias y los instantes que son nuestros.
                </p>

                <div className="note">
                  Construyendo nuestra historia, un recuerdo a la vez ♡
                </div>
              </section>

              <footer>Hecho con cariño para dos · 💜</footer>
            </main>
          }
        />

        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/invitacion/:token"
          element={<InvitationPage />}
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
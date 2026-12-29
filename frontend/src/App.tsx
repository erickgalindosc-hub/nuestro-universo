import { Heart, LockKeyhole, Sparkles } from 'lucide-react'
import InvitationPage from './pages/InvitationPage'
import LoginPage from './pages/LoginPage'

export default function App() {
  const currentPath = window.location.pathname

  if (currentPath === '/login') {
    return <LoginPage />
  }

  if (currentPath.startsWith('/invitacion/')) {
    return <InvitationPage />
  }

  // El resto de tu página principal continúa igual.

  return (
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
  )
}
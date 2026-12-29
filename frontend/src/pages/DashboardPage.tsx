
import { useEffect, useState } from 'react'
import {
  Heart,
  Home,
  Images,
  BookHeart,
  UserRound,
  LogOut,
  Sparkles,
  LoaderCircle,
  LockKeyhole,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { apiGet } from '../services/api'

interface SpaceMember {
  id: string
  name: string
  email: string
  role: string
}

interface SpaceResponse {
  id: string
  name: string
  created_at: string
  my_role: string
  members: SpaceMember[]
}

interface UserResponse {
  id: string
  name: string
  email: string
  is_active: boolean
}

export default function DashboardPage() {
  const navigate = useNavigate()

  const [space, setSpace] = useState<SpaceResponse | null>(null)
  const [user, setUser] = useState<UserResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadDashboard(showLoading = false) {
      const token = sessionStorage.getItem('access_token')

      if (!token) {
        navigate('/login', { replace: true })
        return
      }

      if (showLoading) {
        setLoading(true)
      }

      try {
        const [spaceData, userData] = await Promise.all([
          apiGet<SpaceResponse>('/spaces/me', token),
          apiGet<UserResponse>('/auth/me', token),
        ])

        if (active) {
          setSpace(spaceData)
          setUser(userData)
          setError('')
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'No pudimos cargar tu universo.'
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    function refreshDashboard() {
      void loadDashboard()
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        refreshDashboard()
      }
    }

    void loadDashboard(true)

    const refreshInterval = window.setInterval(
      refreshDashboard,
      15_000
    )

    window.addEventListener('focus', refreshDashboard)
    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    )

    return () => {
      active = false
      window.clearInterval(refreshInterval)
      window.removeEventListener('focus', refreshDashboard)
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      )
    }
  }, [navigate])

  function handleLogout() {
    sessionStorage.removeItem('access_token')
    navigate('/login')
  }

  if (loading) {
    return (
      <main className="dashboard-loading">
        <LoaderCircle className="dashboard-spinner" size={35} />
        <p>Preparando nuestro universo...</p>
      </main>
    )
  }

  if (error || !space || !user) {
    return (
      <main className="dashboard-loading">
        <Heart size={35} />
        <h2>No pudimos abrir tu universo</h2>
        <p>{error || 'Inténtalo nuevamente.'}</p>
        <button onClick={handleLogout}>Volver al inicio de sesión</button>
      </main>
    )
  }

  return (
    <main className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="dashboard-brand">
          <Heart size={23} fill="currentColor" />
          <span>Nuestro Universo</span>
        </div>

        <div className="dashboard-menu-label">MENÚ PRINCIPAL</div>

        <nav className="dashboard-navigation">
          <a className="dashboard-nav-active" href="#inicio">
            <Home size={19} />
            Inicio
          </a>

          <button
  className="dashboard-nav-active"
  onClick={() => navigate('/recuerdos')}
>
  <Images size={19} />
  Recuerdos
</button>

          <div className="dashboard-nav-disabled">
            <BookHeart size={19} />
            Álbumes
            <span>Pronto</span>
          </div>

          <div className="dashboard-nav-disabled">
            <UserRound size={19} />
            Nuestro perfil
            <span>Pronto</span>
          </div>
        </nav>

        <div className="dashboard-sidebar-bottom">
          <div className="dashboard-private">
            <LockKeyhole size={17} />
            <span>Espacio privado</span>
          </div>

          <button
            className="dashboard-logout"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <section className="dashboard-main" id="inicio">
        <header className="dashboard-topbar">
          <span>Mi espacio / Inicio</span>
          <div className="dashboard-user">
            <span>{user.name.charAt(0).toUpperCase()}</span>
            {user.name}
          </div>
        </header>

        <div className="dashboard-content">
          <div className="dashboard-welcome">
            <div>
              <span className="dashboard-eyebrow">
                <Sparkles size={15} />
                UN UNIVERSO HECHO PARA DOS
              </span>

              <h1>
                Hola, {user.name.split(' ')[0]}.
                <br />
                <em>Qué bonito tenerte aquí.</em>
              </h1>

              <p>
                Este es su pequeño rincón del universo.
                Aquí comienza la historia de todos los momentos
                que quieren conservar juntos.
              </p>
            </div>

            <div className="dashboard-welcome-heart">
              <Heart size={75} fill="currentColor" />
            </div>
          </div>

          <section className="dashboard-section">
            <div className="dashboard-section-heading">
              <div>
                <span className="dashboard-eyebrow">
                  <Heart size={14} />
                  NUESTRO ESPACIO
                </span>
                <h2>{space.name}</h2>
              </div>

              <span className="dashboard-member-count">
                {space.members.length} integrantes
              </span>
            </div>

            <div className="dashboard-members">
              {space.members.map((member) => (
                <article
                  className="dashboard-member-card"
                  key={member.id}
                >
                  <div className="dashboard-member-avatar">
                    {member.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="dashboard-member-info">
                    <strong>{member.name}</strong>
                    <span>{member.email}</span>
                    <small>
                      {member.role === 'owner'
                        ? 'Propietario'
                        : 'Integrante'}
                    </small>
                  </div>

                  {member.id === user.id && (
                    <span className="dashboard-you">TÚ</span>
                  )}
                </article>
              ))}
            </div>
          </section>

          <section className="dashboard-empty">
            <div className="dashboard-empty-icon">
              <Images size={32} />
            </div>

            <h2>Su historia comienza aquí</h2>

            <p>
              Pronto podrán guardar fotografías, crear recuerdos,
              escribir historias y organizar sus momentos favoritos.
            </p>

            <span>
              <Heart size={14} fill="currentColor" />
              Cada momento merece un lugar especial.
            </span>
          </section>
        </div>
      </section>
    </main>
  )
}

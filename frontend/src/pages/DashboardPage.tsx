
import {
  useEffect,
  useState,
  type FormEvent,
} from 'react'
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
  UserPlus,
  Copy,
  MessageCircle,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { apiGet, apiPost } from '../services/api'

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

interface InvitationCreated {
  invited_email: string
  token: string
  expires_at: string
}

export default function DashboardPage() {
  const navigate = useNavigate()

  const [space, setSpace] = useState<SpaceResponse | null>(null)
  const [user, setUser] = useState<UserResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [inviteError, setInviteError] = useState('')
  const [inviteUrl, setInviteUrl] = useState('')
  const [copyStatus, setCopyStatus] = useState('')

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

  function closeInviteModal() {
    setShowInvite(false)
    setInviteEmail('')
    setInviteError('')
    setInviteUrl('')
    setCopyStatus('')
  }

  async function handleCreateInvitation(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    const token = sessionStorage.getItem('access_token')

    if (!token) {
      navigate('/login', { replace: true })
      return
    }

    setInviteLoading(true)
    setInviteError('')
    setInviteUrl('')
    setCopyStatus('')

    try {
      const result = await apiPost<InvitationCreated>(
        '/invitations',
        { email: inviteEmail.trim().toLowerCase() },
        token
      )

      const url = `${window.location.origin}/invitacion/${encodeURIComponent(result.token)}`
      setInviteUrl(url)
    } catch (err) {
      setInviteError(
        err instanceof Error
          ? err.message
          : 'No pudimos crear la invitación.'
      )
    } finally {
      setInviteLoading(false)
    }
  }

  async function handleCopyInvitation() {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopyStatus('Enlace copiado.')
    } catch {
      setCopyStatus('No pudimos copiar el enlace.')
    }
  }

  function handleWhatsAppInvitation() {
    const text = `Hola, te invito a Nuestro Universo:\n${inviteUrl}`
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    )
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

          {space.my_role === 'owner' && (
            <button
              className="dashboard-invite-button"
              onClick={() => setShowInvite(true)}
            >
              <UserPlus size={18} />
              Invitar a alguien
            </button>
          )}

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
      {showInvite && (
        <div className="memory-modal-overlay">
          <section className="memory-modal dashboard-invite-modal">
            <button
              className="memory-modal-close"
              onClick={closeInviteModal}
              aria-label="Cerrar invitación"
            >
              X
            </button>

            <span className="dashboard-eyebrow">
              <Heart size={14} />
              INVITACIÓN PRIVADA
            </span>

            <h2>Invitar a alguien</h2>
            <p>
              Genera un enlace privado para que la persona pueda
              crear su cuenta y unirse a tu espacio.
            </p>

            {!inviteUrl ? (
              <form
                className="dashboard-invite-form"
                onSubmit={handleCreateInvitation}
              >
                <label htmlFor="invite-email">
                  Correo electrónico
                </label>
                <input
                  id="invite-email"
                  type="email"
                  value={inviteEmail}
                  onChange={(event) =>
                    setInviteEmail(event.target.value)
                  }
                  placeholder="correo@ejemplo.com"
                  required
                />

                {inviteError && (
                  <div className="dashboard-invite-error">
                    {inviteError}
                  </div>
                )}

                <button
                  className="dashboard-invite-submit"
                  type="submit"
                  disabled={inviteLoading}
                >
                  {inviteLoading ? (
                    <>
                      <LoaderCircle
                        className="dashboard-spinner"
                        size={18}
                      />
                      Generando enlace...
                    </>
                  ) : (
                    <>
                      <UserPlus size={18} />
                      Generar invitación
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="dashboard-invite-result">
                <p>La invitación fue creada correctamente.</p>

                <input
                  className="dashboard-invite-link"
                  value={inviteUrl}
                  readOnly
                  onFocus={(event) =>
                    event.currentTarget.select()
                  }
                />

                <div className="dashboard-invite-actions">
                  <button
                    type="button"
                    onClick={handleCopyInvitation}
                  >
                    <Copy size={18} />
                    Copiar enlace
                  </button>

                  <button
                    className="dashboard-whatsapp-button"
                    type="button"
                    onClick={handleWhatsAppInvitation}
                  >
                    <MessageCircle size={18} />
                    Enviar por WhatsApp
                  </button>
                </div>

                {copyStatus && (
                  <div className="dashboard-invite-status">
                    {copyStatus}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  )
}

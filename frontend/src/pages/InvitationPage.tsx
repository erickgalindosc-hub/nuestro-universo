
import { useState, type FormEvent } from 'react'
import {
  Heart,
  LockKeyhole,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  Eye,
  EyeOff,
} from 'lucide-react'
import { apiPost } from '../services/api'

interface InvitationAccepted {
  id: string
  name: string
  email: string
  message: string
}

export default function InvitationPage() {
  const pathSegments = window.location.pathname.split('/').filter(Boolean)
  const token = decodeURIComponent(
    pathSegments[pathSegments.length - 1] ?? ''
  )

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<InvitationAccepted | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!token || token.length < 32) {
      setError('El enlace de invitación no es válido.')
      return
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    setLoading(true)

    try {
      const result = await apiPost<InvitationAccepted>(
        '/invitations/accept',
        {
          token,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }
      )

      setSuccess(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos aceptar la invitación. Inténtalo nuevamente.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="invitation-page">
      <div className="invitation-stars" aria-hidden="true" />

      <header className="invitation-header">
        <a className="invitation-brand" href="/">
          <Heart size={19} fill="currentColor" />
          <span>Nuestro Universo</span>
        </a>

        <span className="invitation-private">
          <LockKeyhole size={13} />
          Espacio privado
        </span>
      </header>

      <section className="invitation-content">
        <div className="invitation-card">
          <div className="invitation-icon">
            {success ? (
              <CheckCircle2 size={30} />
            ) : (
              <Heart size={30} fill="currentColor" />
            )}
          </div>

          <span className="invitation-eyebrow">
            <Sparkles size={14} />
            UNA INVITACIÓN ESPECIAL
          </span>

          {success ? (
            <div className="invitation-success">
              <h1>
                ¡Bienvenida a
                <em> nuestro universo!</em>
              </h1>

              <p>
                {success.name}, tu cuenta está lista.
                Ahora formas parte de este pequeño universo
                que construirán juntos.
              </p>

              <div className="invitation-success-message">
                <CheckCircle2 size={18} />
                {success.message}
              </div>

              <p className="invitation-hint">
                Ya puedes iniciar sesión desde la aplicación.
              </p>

              <a
                href="/login"
                className="invitation-submit"
                style={{
                  textDecoration: 'none',
                  marginTop: '22px',
                }}
              >
                Iniciar sesión
                <ArrowRight size={18} />
              </a>
            </div>
          ) : (
            <>
              <h1>
                Hay un lugar
                <em> para ti.</em>
              </h1>

              <p className="invitation-description">
                Alguien quiere compartir contigo sus recuerdos,
                sus momentos y una pequeña parte de su universo.
              </p>

              <div className="invitation-divider">
                <span />
                <Heart size={13} fill="currentColor" />
                <span />
              </div>

              <form
                className="invitation-form"
                onSubmit={handleSubmit}
              >
                <label htmlFor="invitation-name">
                  ¿Cómo te llamas?
                </label>

                <input
                  id="invitation-name"
                  type="text"
                  placeholder="Tu nombre"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  required
                />

                <label htmlFor="invitation-email">
                  Tu correo electrónico
                </label>

                <input
                  id="invitation-email"
                  type="email"
                  placeholder="tucorreo@ejemplo.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                />

                <label htmlFor="invitation-password">
                  Crea tu contraseña
                </label>

                <div className="password-field">
                  <input
                    id="invitation-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Mínimo 8 caracteres"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword
                        ? 'Ocultar contraseña'
                        : 'Mostrar contraseña'
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>

                <label htmlFor="invitation-confirm">
                  Confirma tu contraseña
                </label>

                <div className="password-field">
                  <input
                    id="invitation-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Escribe tu contraseña otra vez"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword
                        ? 'Ocultar confirmación'
                        : 'Mostrar confirmación'
                    }
                    aria-pressed={showConfirmPassword}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>

                {error && (
                  <div className="invitation-error" role="alert">
                    {error}
                  </div>
                )}

                <button
                  className="invitation-submit"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <LoaderCircle
                        className="invitation-spinner"
                        size={18}
                      />
                      Preparando tu espacio...
                    </>
                  ) : (
                    <>
                      Unirme a nuestro universo
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              <p className="invitation-hint">
                Tu invitación es privada y solo puede utilizarse una vez.
              </p>
            </>
          )}
        </div>
      </section>

      <footer className="invitation-footer">
        Hecho con cariño para dos
        <Heart size={12} fill="currentColor" />
      </footer>
    </main>
  )
}

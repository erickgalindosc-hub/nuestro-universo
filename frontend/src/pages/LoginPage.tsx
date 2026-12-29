
import { useState, type FormEvent } from 'react'
import {
  Heart,
  LockKeyhole,
  Sparkles,
  ArrowRight,
  LoaderCircle,
  Eye,
  EyeOff,
} from 'lucide-react'
import { apiGet, apiPost } from '../services/api'
import { useNavigate } from 'react-router-dom'


interface TokenResponse {
  access_token: string
  token_type: string
}

interface UserResponse {
  id: string
  name: string
  email: string
  is_active: boolean
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [user, setUser] = useState<UserResponse | null>(null)
  const navigate = useNavigate()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await apiPost<TokenResponse>(
        '/auth/login',
        {
          email: email.trim().toLowerCase(),
          password,
        }
      )

      sessionStorage.setItem('access_token', result.access_token)

      const currentUser = await apiGet<UserResponse>(
        '/auth/me',
        result.access_token
      )

     setUser(currentUser)
navigate('/dashboard')
    } catch (err) {
      sessionStorage.removeItem('access_token')

      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos iniciar sesión. Inténtalo nuevamente.'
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
            {user ? (
              <Heart size={30} fill="currentColor" />
            ) : (
              <LockKeyhole size={30} />
            )}
          </div>

          <span className="invitation-eyebrow">
            <Sparkles size={14} />
            NUESTRO PEQUEÑO UNIVERSO
          </span>

          {user ? (
            <>
              <h1>
                ¡Hola,
                <em>{user.name}!</em>
              </h1>

              <p className="invitation-description">
                Has iniciado sesión correctamente.
                Tu espacio está listo para seguir guardando
                momentos especiales.
              </p>

              <div className="invitation-success-message">
                <Heart size={18} fill="currentColor" />
                Bienvenido a Nuestro Universo.
              </div>
            </>
          ) : (
            <>
              <h1>
                Qué bonito
                <em>tenerte aquí.</em>
              </h1>

              <p className="invitation-description">
                Ingresa a tu cuenta y vuelve a ese
                pequeño universo que construyen juntos.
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
                <label htmlFor="login-email">
                  Correo electrónico
                </label>

                <input
                  id="login-email"
                  type="email"
                  placeholder="tucorreo@ejemplo.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                />

                <label htmlFor="login-password">
                  Contraseña
                </label>

                <div className="password-field">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Tu contraseña"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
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
                      Entrando...
                    </>
                  ) : (
                    <>
                      Entrar a nuestro universo
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              <p className="invitation-hint">
                Este espacio es únicamente para ustedes dos.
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

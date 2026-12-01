import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'

let googleIdentityScriptPromise

function loadGoogleIdentity() {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id)
  }

  if (!googleIdentityScriptPromise) {
    googleIdentityScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      script.onload = () => {
        if (window.google?.accounts?.id) {
          resolve(window.google.accounts.id)
        } else {
          reject(new Error('Google Sign-In loaded without its identity API.'))
        }
      }
      script.onerror = () => reject(new Error('Could not load Google Sign-In. Check your connection and try again.'))
      document.head.appendChild(script)
    })
  }

  return googleIdentityScriptPromise
}

function decodeGoogleCredential(credential, clientId) {
  const encodedPayload = credential.split('.')[1]
  if (!encodedPayload) {
    throw new Error('Google returned an invalid sign-in response. Please try again.')
  }

  const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/')
  const binaryPayload = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
  const bytes = Uint8Array.from(binaryPayload, (character) => character.charCodeAt(0))
  const claims = JSON.parse(new TextDecoder().decode(bytes))
  const validIssuer = claims.iss === 'accounts.google.com' || claims.iss === 'https://accounts.google.com'

  if (
    !validIssuer ||
    claims.aud !== clientId ||
    !Number.isFinite(claims.exp) ||
    claims.exp * 1000 <= Date.now() ||
    claims.email_verified !== true ||
    typeof claims.name !== 'string' ||
    !claims.name.trim() ||
    typeof claims.email !== 'string' ||
    !claims.email.trim()
  ) {
    throw new Error('Google returned incomplete or unexpected account details. Please try again.')
  }

  return {
    name: claims.name.trim(),
    email: claims.email.trim(),
    picture: typeof claims.picture === 'string' && claims.picture.startsWith('https://')
      ? claims.picture
      : '',
  }
}

function LoginPage({ onLogin }) {
  const [message, setMessage] = useState(
    import.meta.env.VITE_GOOGLE_CLIENT_ID
      ? 'Loading Google sign-in…'
      : 'Google sign-in needs a client ID. Add VITE_GOOGLE_CLIENT_ID to your local environment.',
  )
  const googleButtonRef = useRef(null)

  useEffect(() => {
    let active = true
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

    if (!clientId) {
      return () => {
        active = false
      }
    }

    loadGoogleIdentity()
      .then((googleIdentity) => {
        if (!active || !googleButtonRef.current) return

        googleIdentity.initialize({
          client_id: clientId,
          callback: (response) => {
            if (!response.credential) {
              setMessage('Google did not return an ID token. Please try again.')
              return
            }

            try {
              onLogin(decodeGoogleCredential(response.credential, clientId))
            } catch (error) {
              setMessage(error instanceof Error ? error.message : 'Could not read the Google account details.')
            }
          },
        })
        googleIdentity.renderButton(googleButtonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          logo_alignment: 'left',
          locale: 'en',
          width: String(Math.min(388, googleButtonRef.current.clientWidth)),
        })
        setMessage('')
      })
      .catch((error) => {
        if (active) setMessage(error.message)
      })

    return () => {
      active = false
    }
  }, [onLogin])

  return (
    <main className="page-shell">
      <section className="login-card" aria-label="Sign in to Blush">
        <div className="form-panel">
          <a className="brand" href="/" aria-label="Blush home">
            <span className="brand-symbol" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none">
                <path d="M16 27s-11-6.5-11-14.2C5 8.6 7.6 6 11 6c2.2 0 4 1.2 5 3 1-1.8 2.8-3 5-3 3.4 0 6 2.6 6 6.8C27 20.5 16 27 16 27Z" fill="currentColor" />
                <path d="m23.7 2 .8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1Z" fill="currentColor" />
              </svg>
            </span>
            <span>blush</span>
          </a>

          <div className="form-content">
            <p className="eyebrow">A BETTER KIND OF DATING</p>
            <h1>Meet someone<br />worth blushing for.</h1>
            <p className="intro">Thoughtful profiles, real conversations, and that little spark you’ve been hoping for.</p>

            <div className="google-button" ref={googleButtonRef} />
            <p aria-live="polite" className="form-message" role="status">{message}</p>
          </div>

          <p className="legal-note">By continuing, you agree to our Terms and Privacy Policy.</p>
        </div>

        <aside className="story-panel" aria-label="About Blush">
          <div className="story-topline">
            <span className="availability-dot" />
            GOOD CONNECTIONS START HERE
          </div>

          <div className="story-copy">
            <p className="story-kicker">LESS SWIPE. MORE</p>
            <h2>“Oh, you<br />too?”</h2>
            <p>Meet people who feel like a good conversation from the very first hello.</p>
          </div>

          <div className="profile-stage" aria-label="Example Blush profile">
            <div className="match-note">
              <span className="match-note-icon">♫</span>
              <span><strong>Already a shared favorite</strong><small>Live music, late-night tacos</small></span>
              <span className="match-note-heart">♥</span>
            </div>
            <article className="profile-card">
              <div className="profile-art" aria-hidden="true">
                <div className="profile-sun" />
                <svg className="profile-portrait" viewBox="0 0 260 210" fill="none">
                  <path d="M25 210c8-48 38-73 91-73s83 25 91 73H25Z" fill="#8063A5" />
                  <path d="M92 137c3 17 10 26 24 26s22-9 25-26l-4-16H96l-4 16Z" fill="#D98672" />
                  <path d="M79 81c0-36 17-57 43-57 29 0 48 20 48 57v27c0 31-20 53-48 53-27 0-43-22-43-53V81Z" fill="#F2B69D" />
                  <path d="M78 93c-10-37 1-77 43-82 36-4 58 22 53 73l-11-17-10-27c-12 15-35 25-68 25l-4 28-3 0Z" fill="#493448" />
                  <path d="M83 91c-10-5-16 0-14 11 2 9 8 15 15 14m80-25c10-5 16 0 14 11-2 9-8 15-15 14" fill="#F2B69D" />
                  <path d="M98 103h1m42 0h1" stroke="#573B43" strokeWidth="5" strokeLinecap="round" />
                  <path d="M112 125c7 7 17 7 24 0" stroke="#B96867" strokeWidth="3" strokeLinecap="round" />
                  <path d="M94 111c5 3 10 3 15 0m22 0c5 3 10 3 15 0" stroke="#E49388" strokeWidth="2" strokeLinecap="round" />
                  <path d="m104 143 12 16 12-16" fill="#FFF2E8" />
                  <path d="M107 151h18l-9 13-9-13Z" fill="#D97E91" />
                </svg>
                <span className="profile-photo-label">ALEX, 28 <i>✦</i></span>
              </div>
              <div className="profile-details">
                <div className="profile-title"><strong>Alex</strong><span>28</span><span className="profile-online" /></div>
                <p>Good coffee, bad puns, very good playlists.</p>
                <div className="profile-tags"><span>☕ Coffee walks</span><span>♪ Live music</span></div>
              </div>
            </article>
            <span className="floating-heart heart-one" aria-hidden="true">♥</span>
            <span className="floating-heart heart-two" aria-hidden="true">✦</span>
          </div>

          <div className="story-footer">
            <div className="connection-mark" aria-hidden="true">
              <span>♥</span><span>♥</span><span>♥</span>
            </div>
            <p>Here’s to the butterflies<br />and the “text me when you’re home.”</p>
          </div>
        </aside>
      </section>

      <footer className="page-footer">
        <span>© {new Date().getFullYear()} Blush Dating</span>
        <span className="footer-status"><i /> Made for meaningful connections</span>
      </footer>
    </main>
  )
}

function Dashboard({ user, onLogout }) {
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <a className="brand" href="/" aria-label="Blush home">
          <span className="brand-symbol" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M16 27s-11-6.5-11-14.2C5 8.6 7.6 6 11 6c2.2 0 4 1.2 5 3 1-1.8 2.8-3 5-3 3.4 0 6 2.6 6 6.8C27 20.5 16 27 16 27Z" fill="currentColor" />
              <path d="m23.7 2 .8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1Z" fill="currentColor" />
            </svg>
          </span>
          <span>blush</span>
        </a>
        <button className="logout-button" onClick={onLogout} type="button">Log out</button>
      </header>

      <section className="dashboard-content" aria-labelledby="dashboard-title">
        <div className="dashboard-confetti" aria-hidden="true"><span>♥</span><span>✦</span><span>♥</span></div>
        <p className="eyebrow">YOU’RE RIGHT WHERE YOU BELONG</p>
        <h1 id="dashboard-title">Well, hello there.</h1>
        <p className="dashboard-intro">Your next great story starts with a little hello.</p>

        <article className="account-card">
          <div className="account-avatar">
            {user.picture
              ? <img alt="" referrerPolicy="no-referrer" src={user.picture} />
              : <span>{initials}</span>}
          </div>
          <div className="account-details">
            <span className="account-label">SIGNED IN AS</span>
            <h2>{user.name}</h2>
            <p>{user.email}</p>
          </div>
          <span className="account-check" aria-label="Google account connected">✓</span>
        </article>

        <p className="dashboard-footnote">Signed in securely with Google. Happy meeting. <span aria-hidden="true">♥</span></p>
      </section>

      <footer className="dashboard-footer">© {new Date().getFullYear()} Blush Dating</footer>
    </main>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const handleLogin = useCallback((profile) => setUser(profile), [])
  const handleLogout = useCallback(() => {
    window.google?.accounts?.id.disableAutoSelect()
    setUser(null)
  }, [])

  return user
    ? <Dashboard user={user} onLogout={handleLogout} />
    : <LoginPage onLogin={handleLogin} />
}

export default App

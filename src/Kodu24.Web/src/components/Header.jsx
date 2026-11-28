import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { roleLabels, Roles } from '../auth/roles.js'
import { useAuth } from '../auth/useAuth.js'
import { useInquirySocket } from '../realtime/useInquirySocket.js'

/**
 * Päis. Kitsal ekraanil (vt index.css, alla 960 px) on lingid peidus ja avanevad ☰ nupust.
 * Menüü on avatud ainult selle lehe jaoks, kus see avati (openFor = aadress), nii et
 * lingile vajutades sulgub see ise, ilma eraldi efektita.
 */
export default function Header() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { newCount } = useInquirySocket()
  const [openFor, setOpenFor] = useState(null)
  const menuOpen = openFor === pathname

  function handleLogout() {
    setOpenFor(null)
    logout()
    navigate('/')
  }

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="header__logo">
          {/* Logo pildis on juba tekst "Kodu24"; alt annab lingile nime ekraanilugeja jaoks. */}
          <img src="/logo.svg" alt="Kodu24" />
        </Link>

        <button
          type="button"
          className="header__toggle"
          aria-expanded={menuOpen}
          aria-controls="main-menu"
          onClick={() => setOpenFor(menuOpen ? null : pathname)}
        >
          <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
          <span className="visually-hidden">{menuOpen ? 'Sulge menüü' : 'Ava menüü'}</span>
          {!menuOpen && newCount > 0 && <span className="header__toggle-dot" aria-hidden="true" />}
        </button>

        {/* Klõps lingil sulgeb menüü ka siis, kui link viib samale lehele. */}
        <div
          id="main-menu"
          className={menuOpen ? 'header__menu header__menu--open' : 'header__menu'}
          onClick={(event) => event.target.closest('a') && setOpenFor(null)}
        >
          <nav className="header__nav" aria-label="Peamenüü">
            <NavLink to="/listings" end>
              Kuulutused
            </NavLink>
            <NavLink to="/map">Kaart</NavLink>
            <NavLink to="/stats">Statistika</NavLink>
            {(user?.role === Roles.Landlord || user?.role === Roles.Admin) && (
              <>
                <NavLink to="/my-listings">Minu kuulutused</NavLink>
                <NavLink to="/inquiries">
                  Päringud
                  {newCount > 0 && (
                    <span className="badge header__badge" aria-label={`${newCount} uut päringut`}>
                      {newCount}
                    </span>
                  )}
                </NavLink>
              </>
            )}
            {user?.role === Roles.Admin && <NavLink to="/admin">Haldus</NavLink>}
            {user?.role === Roles.Seeker && (
              <>
                <NavLink to="/favorites">Lemmikud</NavLink>
                <NavLink to="/saved-searches">Minu otsingud</NavLink>
              </>
            )}
          </nav>

          {!loading && (
            <div className="header__user">
              {user ? (
                <>
                  <span className="header__name">
                    {user.fullName} ({roleLabels[user.role] ?? user.role})
                  </span>
                  <button type="button" className="button button--secondary" onClick={handleLogout}>
                    Logi välja
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login">Logi sisse</Link>
                  <Link to="/register" className="button">
                    Registreeri
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

import { Link, useLocation } from 'react-router-dom'
import { IOS_LABEL, IOS_URL, PLAY_STORE_URL } from '../lib/links'
import './Layout.css'

interface LayoutProps {
  children: React.ReactNode
  pwa?: boolean
}

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/morning', label: 'Morning' },
  { to: '/evening', label: 'Evening' },
  { to: '/privacy', label: 'Privacy' },
]

const PWA_NAV_ITEMS = [
  { to: '/morning', label: 'Morning' },
  { to: '/evening', label: 'Evening' },
]

export default function Layout({ children, pwa = false }: LayoutProps) {
  const { pathname } = useLocation()
  // These pages open with a sky, which the bar sits on top of.
  const overSky = pathname === '/morning' || pathname === '/evening' || pathname === '/download' || (pathname === '/' && !pwa)
  const navItems = pwa ? PWA_NAV_ITEMS : NAV_ITEMS

  return (
    <div className="layout">
      <nav className={overSky ? 'nav nav-over-sky' : 'nav'}>
        <div className="nav-container">
          <Link to="/" className="logo">
            <img src="/icon-192.png" alt="" className="logo-image" />
            <span className="logo-text">Adkar Champ</span>
          </Link>
          <div className="nav-links">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={pathname === item.to ? 'active' : ''}
                aria-current={pathname === item.to ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>
      <main className="main">{children}</main>
      {!pwa && (
        <footer className="footer">
          <div className="footer-container">
            <div className="footer-links">
              <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">Google Play</a>
              <a href={IOS_URL} target="_blank" rel="noopener noreferrer">{IOS_LABEL}</a>
              <a href="https://github.com/zameel7/adkar-streak" target="_blank" rel="noopener noreferrer">GitHub</a>
              <a href="https://www.buymeacoffee.com/zameel7" target="_blank" rel="noopener noreferrer">
                Support the project
              </a>
              <Link to="/privacy">Privacy</Link>
              <Link to="/delete-account">Delete account</Link>
            </div>
            <p>© {new Date().getFullYear()} Adkar Champ. Built for the Ummah.</p>
          </div>
        </footer>
      )}
    </div>
  )
}

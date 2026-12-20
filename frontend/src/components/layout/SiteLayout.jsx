import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { FaBars, FaInstagram, FaMapMarkerAlt, FaPhone, FaShoppingBag, FaTimes, FaWhatsapp } from 'react-icons/fa'
import { useStore } from '../../context/useStore'
import { CONTACT_ADDRESS, CONTACT_EMAIL, CONTACT_PHONE, OPENING_HOURS, RESTAURANT_NAME, createWhatsAppOrderUrl } from '../../data/restaurant'
import { getErrorMessage } from '../../services/api'

export default function SiteLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [authError, setAuthError] = useState('')
  const { itemCount, user, logout } = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const closeMenu = () => setMenuOpen(false)
  const accountPath = user?.role === 'admin' ? '/admin' : '/account'
  const accountLabel = user?.role === 'admin' ? 'Admin dashboard' : 'My account'
  const navClass = ({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`
  const signOut = async () => {
    setAuthError('')
    try {
      await logout()
    } catch (requestError) {
      setAuthError(getErrorMessage(requestError))
    }
    navigate('/login', { replace: true })
  }
  const dealsActive = location.pathname === '/menu'
    && new URLSearchParams(location.search).get('category') === 'Deals'
  const menuNavClass = ({ isActive }) => `nav-link${isActive && !dealsActive ? ' is-active' : ''}`

  return (
    <>
      <div className="announcement"><span>Big flavours, made for sharing.</span><span className="announcement__desktop">Demo menu · Prices shown in PKR</span></div>
      <header className="site-header">
        <div className="site-header__inner">
          <Link to="/" className="brand" onClick={closeMenu} aria-label={`${RESTAURANT_NAME} home`}>
            <span className="brand__mark">PF</span><span className="brand__name">Peshawar <b>Food House</b><small>BIG FLAVOURS · GOOD COMPANY</small></span>
          </Link>
          <button className="mobile-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>{menuOpen ? <FaTimes /> : <FaBars />}</button>
          <nav className={`site-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
            <NavLink to="/" end className={navClass} onClick={closeMenu}>Home</NavLink>
            <NavLink to="/menu" className={menuNavClass} onClick={closeMenu}>Menu</NavLink>
            <Link to="/menu?category=Deals" className={`nav-link${dealsActive ? ' is-active' : ''}`} onClick={closeMenu}>Deals</Link>
            <NavLink to="/about" className={navClass} onClick={closeMenu}>About Us</NavLink>
            <NavLink to="/contact" className={navClass} onClick={closeMenu}>Contact</NavLink>
            <div className="site-nav__mobile-actions">
              <Link to={user ? accountPath : '/login'} className="button button--outline" onClick={closeMenu}>{user ? accountLabel : 'Sign in'}</Link>
              {user && <button className="button button--text" onClick={() => { closeMenu(); signOut() }}>Sign out</button>}
              <Link to="/cart" className="button button--primary" onClick={closeMenu}>Your bag · {itemCount}</Link>
              <Link to="/menu" className="button button--cream" onClick={closeMenu}>Order now</Link>
            </div>
          </nav>
          <div className="site-header__actions">
            <Link to={user ? accountPath : '/login'} className="account-link">{user ? accountLabel : 'Sign in'}</Link>
            {user && <button className="account-link site-header__sign-out" onClick={signOut}>Sign out</button>}
            <Link to="/cart" className="bag-link" aria-label={`Shopping bag, ${itemCount} items`}><FaShoppingBag /><span>Your cart</span><b>{itemCount}</b></Link>
            <Link to="/menu" className="button button--primary header-order-button">Order now</Link>
          </div>
        </div>
      </header>
      {authError && <p className="form-error" role="alert">{authError}</p>}
      <main><Outlet key={location.pathname} /></main>
      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand">
            <Link to="/" className="brand brand--footer"><span className="brand__mark">PF</span><span className="brand__name">Peshawar <b>Food House</b><small>BIG FLAVOURS · GOOD COMPANY</small></span></Link>
            <p>Big pizzas, crispy burgers and good food made for sharing. Welcome to Peshawar Food House.</p>
            <a className="social-link" href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"><FaInstagram /></a>
          </div>
          <div className="footer-column"><h3>Explore</h3><Link to="/menu">Menu</Link><Link to="/menu?category=Deals">Deals</Link><Link to="/about">About us</Link><Link to="/contact">Contact us</Link></div>
          <div className="footer-column"><h3>Good to know</h3><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms & conditions</Link><Link to="/orders">Track an order</Link></div>
          <div className="footer-column footer-contact"><h3>Come by</h3><p><FaMapMarkerAlt /> {CONTACT_ADDRESS}</p><p><FaPhone /> {CONTACT_PHONE}</p><p>{CONTACT_EMAIL}</p><p>{OPENING_HOURS}</p><a className="footer-whatsapp" href={createWhatsAppOrderUrl()} target="_blank" rel="noreferrer"><FaWhatsapp /> Chat on WhatsApp</a><button className="footer-admin-link" onClick={() => navigate('/admin')}>Staff portal</button></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} {RESTAURANT_NAME}. Made for sharing.</span><span>Demo menu prices · Contact details are placeholders.</span></div>
      </footer>
    </>
  )
}

import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import SiteLayout from './components/layout/SiteLayout'
import { useStore } from './context/useStore'
import About from './pages/About/About'
import { Account, Checkout, LegalPage, NotFound, OrderDetails, OrderSuccess, Orders } from './pages/AccountPages'
import Cart from './pages/Cart/Cart'
import Contact from './pages/Contact/Contact'
import Home from './pages/Home/Home'
import Login from './pages/Login/Login'
import Menu from './pages/Menu/Menu'
import Admin from './pages/Admin/Admin'
import Register from './pages/Register/Register'

function ProtectedRoute({ children, admin = false }) {
  const { user, authLoading } = useStore()
  const location = useLocation()
  if (authLoading) return null
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (admin && user.role !== 'admin') return <Navigate to="/account" replace />
  if (admin !== (user.role === 'admin')) return <Navigate to={user.role === 'admin' ? '/admin' : '/account'} replace />
  if (!['admin', 'customer', 'user'].includes(user.role)) return <Navigate to="/login" replace />
  return children
}

function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="menu" element={<Menu />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
        <Route path="my-account" element={<Navigate to="/account" replace />} />
        <Route path="orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
        <Route path="my-orders" element={<Navigate to="/orders" replace />} />
        <Route path="orders/:id" element={<ProtectedRoute><OrderDetails /></ProtectedRoute>} />
        <Route path="order-success" element={<OrderSuccess />} />
        <Route path="privacy" element={<LegalPage />} />
        <Route path="privacy-policy" element={<Navigate to="/privacy" replace />} />
        <Route path="terms" element={<LegalPage terms />} />
        <Route path="terms-and-conditions" element={<Navigate to="/terms" replace />} />
        <Route path="admin" element={<ProtectedRoute admin><Admin /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
